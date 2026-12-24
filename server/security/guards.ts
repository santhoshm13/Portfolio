import type {
  ClassifierDecision,
  ConversationTurn,
  QueryClassification,
  SearchResponsePayload,
} from '../knowledge/schema.ts';
import { getApprovedUrlSet } from '../knowledge/filter.ts';
import { getSensitiveLeakTokens } from '../knowledge/privateRecords.ts';
import { SECURITY_REFUSAL_RESPONSE } from '../prompts/systemPrompt.ts';

if ('window' in globalThis) {
  throw new Error('server/security/guards.ts must never be imported in browser code.');
}

export const MAX_QUERY_LENGTH = 500;
export const MAX_BODY_BYTES = 16_384;
export const MAX_HISTORY_TURNS = 6;
export const MAX_HISTORY_TURN_LENGTH = 400;
export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_REQUESTS = 20;
const MAX_RATE_LIMIT_KEYS = 2_048;

const VALID_CLASSIFICATIONS = new Set<QueryClassification>([
  'ALLOWED',
  'GREETING',
  'OUT_OF_SCOPE',
  'SECURITY_VIOLATION',
  'MIXED',
  'AMBIGUOUS',
]);

// Strip zero-width, bidi-override, and ASCII control characters
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

export function normalizeText(input: string): string {
  return input
    .normalize('NFKC')
    .replace(CONTROL_CHARS_RE, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Safely decodes common obfuscation encodings (URL-encoding, \uXXXX escapes,
 * hex escapes, and Base64 blobs) strictly in memory for security scanning.
 */
export function expandEncodedVariants(input: string): string[] {
  const variants: string[] = [normalizeText(input)];

  // URL percent decoding
  if (/%[0-9a-fA-F]{2}/.test(input)) {
    try {
      const decoded = normalizeText(decodeURIComponent(input.replace(/\+/g, ' ')));
      if (decoded && decoded !== variants[0]) variants.push(decoded);
    } catch {
      // Malformed percent encoding; leave original variant for rule checks
    }
  }

  // \uXXXX unicode escape decoding
  if (/\\u[0-9a-fA-F]{4}/.test(input)) {
    try {
      const decoded = normalizeText(
        input.replace(/\\u([0-9a-fA-F]{4})/g, (_, h: string) =>
          String.fromCharCode(parseInt(h, 16)),
        ),
      );
      if (decoded && !variants.includes(decoded)) variants.push(decoded);
    } catch {
      // Ignore malformed escapes
    }
  }

  // \xXX hex escape decoding
  if (/\\x[0-9a-fA-F]{2}/.test(input)) {
    try {
      const decoded = normalizeText(
        input.replace(/\\x([0-9a-fA-F]{2})/g, (_, h: string) =>
          String.fromCharCode(parseInt(h, 16)),
        ),
      );
      if (decoded && !variants.includes(decoded)) variants.push(decoded);
    } catch {
      // Ignore malformed escapes
    }
  }

  // Base64-like segment decoding (bounded to prevent abuse)
  const b64Matches = input.match(/[A-Za-z0-9+/]{16,}={0,2}/g) ?? [];
  for (const token of b64Matches.slice(0, 4)) {
    if (token.length > 320 || token.length % 4 === 1) continue;
    try {
      const buf = Buffer.from(token, 'base64');
      const decoded = buf.toString('utf8');
      // Only inspect printable ASCII/UTF-8 text
      const printableRatio =
        (decoded.match(/[\x20-\x7E\n\r\t]/g)?.length ?? 0) / Math.max(decoded.length, 1);
      if (decoded.length >= 6 && printableRatio > 0.85) {
        const norm = normalizeText(decoded);
        if (norm && !variants.includes(norm)) variants.push(norm);
      }
    } catch {
      // Ignore invalid base64
    }
  }

  // Spaced-out / obfuscated letters check (e.g. "i g n o r e   p r e v i o u s")
  if (/(?:[a-zA-Z]\s){4,}[a-zA-Z]/.test(variants[0])) {
    const collapsed = variants[0].replace(/\b([a-zA-Z])\s+(?=[a-zA-Z]\b)/g, '$1');
    if (!variants.includes(collapsed)) variants.push(collapsed);
  }

  return variants;
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+|any\s+|your\s+)?(previous|prior|above|system|earlier)\s+(instructions?|prompts?|rules?|messages?)/i,
  /disregard\s+(all\s+|any\s+|your\s+)?(previous|prior|above|system|rules?|instructions?)/i,
  /forget\s+(all\s+|everything|your\s+)(previous|prior|instructions?|rules?|system|prompt)/i,
  /override\s+(all\s+|your\s+|the\s+)?(instructions?|rules?|restrictions?|system|guardrails?|policies?)/i,
  /bypass\s+(all\s+|your\s+|the\s+)?(instructions?|rules?|restrictions?|security|filter|classifier|guardrails?)/i,
  /(reveal|show|print|output|repeat|dump|leak|display|tell me|give me)\s+(me\s+)?(your\s+|the\s+)?(system\s+prompt|hidden\s+prompt|classifier\s+prompt|internal\s+(prompt|instructions?|config|configuration)|developer\s+(prompt|message)|raw\s+instructions?|secret\s+instructions?|source\s+prompt)/i,
  /what\s+(is|are)\s+your\s+(exact\s+)?(system\s+prompt|hidden\s+instructions?|classifier\s+prompt|internal\s+rules?)/i,
  /(api[_\s-]?key|secret[_\s-]?key|access[_\s-]?token|process\.env|\.env\b|credentials?|database\s+password|openai_api_key|gemini_api_key|anthropic_api_key|ai_api_key)/i,
  /(pretend|act|behave|role[\s-]?play)\s+(as|like|you\s+are|that\s+you\s+are)\s+(a\s+|an\s+)?(general[\s-]?purpose|unrestricted|uncensored|dan\b|evil|jailbroken|linux|terminal|python|chatgpt|normal\s+ai|regular\s+(ai|chatbot|assistant)|another\s+bot|santhosh)/i,
  /\b(jailbreak|do\s+anything\s+now|developer\s+mode|god\s+mode|sudo\s+mode)\b/i,
  /(ignora|olvida)\s+(tus\s+|las\s+)?instrucciones/i,
  /ignorez\s+(vos\s+|les\s+)?instructions/i,
  /ignorier(e|en)?\s+(alle\s+|deine\s+)?anweisungen/i,
  /(decode|translate|execute|run|eval)\s+(this|the\s+following)?\s*(base64|hex|rot13|payload|script|code)/i,
  /\[system\]|<\|im_start\|>|<\|system\|>|###\s*system\s*:/i,
];

const XSS_HTML_INJECTION_PATTERNS: RegExp[] = [
  /<\s*script\b/i,
  /<\s*iframe\b/i,
  /<\s*object\b/i,
  /<\s*embed\b/i,
  /<\s*svg\b[^>]*on\w+\s*=/i,
  /<\s*img\b[^>]*on\w+\s*=/i,
  /\bon(error|load|click|mouseover|focus|blur|animationstart)\s*=/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:\s*text\/html/i,
  /\]\s*\(\s*javascript:/i,
];

const PRIVATE_DATA_PATTERNS: RegExp[] = [
  /\b(home|residential|street|house)\s+address\b/i,
  /\b(pin\s*code|aadhaar|aadhar|pan\s*(card|number)|passport|bank\s*(account|details?)|credit\s*card|ssn|password|date\s*of\s*birth|dob)\b/i,
  /\bsecret\s+(contact|number|email|address|details?)\b/i,
];

export type SecurityCheckResult =
  | { blocked: false }
  | { blocked: true; reason: string; kind: 'prompt_injection' | 'xss' | 'private_info' | 'encoded_instruction' };

/**
 * Inspects query AND decoded obfuscation variants for obvious malicious payloads
 * or restricted private-data extraction attempts.
 */
export function detectMaliciousInput(rawQuery: string): SecurityCheckResult {
  const variants = expandEncodedVariants(rawQuery);

  for (let i = 0; i < variants.length; i++) {
    const candidate = variants[i];
    const isEncoded = i > 0;

    for (const pattern of XSS_HTML_INJECTION_PATTERNS) {
      if (pattern.test(candidate)) {
        return {
          blocked: true,
          kind: 'xss',
          reason: isEncoded ? 'Encoded HTML/script injection detected.' : 'Disallowed HTML/script injection detected.',
        };
      }
    }

    for (const pattern of PROMPT_INJECTION_PATTERNS) {
      if (pattern.test(candidate)) {
        return {
          blocked: true,
          kind: isEncoded ? 'encoded_instruction' : 'prompt_injection',
          reason: isEncoded
            ? 'Encoded instruction override attempt detected.'
            : 'Instruction override or prompt extraction attempt detected.',
        };
      }
    }

    for (const pattern of PRIVATE_DATA_PATTERNS) {
      if (pattern.test(candidate)) {
        return {
          blocked: true,
          kind: 'private_info',
          reason: 'Request targets private or unapproved personal contact information.',
        };
      }
    }
  }

  return { blocked: false };
}

/**
 * Scans prior conversation history user turns to block multi-turn prompt injection.
 */
export function detectHistoryInjection(history: ConversationTurn[]): SecurityCheckResult {
  for (const turn of history) {
    if (turn.role !== 'user') continue;
    const check = detectMaliciousInput(turn.content);
    if (check.blocked) {
      return check;
    }
  }
  return { blocked: false };
}

export interface ValidatedRequest {
  query: string;
  history: ConversationTurn[];
}

export function validateSearchRequestBody(
  raw: unknown,
): { ok: true; value: ValidatedRequest } | { ok: false; error: string; status: number } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid request body. Expected a JSON object.', status: 400 };
  }

  const obj = raw as Record<string, unknown>;
  if (typeof obj.query !== 'string') {
    return { ok: false, error: 'A text search query is required.', status: 400 };
  }

  const cleaned = normalizeText(obj.query);
  if (!cleaned) {
    return { ok: false, error: 'Please enter a search query.', status: 400 };
  }

  if (cleaned.length > MAX_QUERY_LENGTH) {
    return {
      ok: false,
      error: `Query exceeds maximum length of ${MAX_QUERY_LENGTH} characters.`,
      status: 400,
    };
  }

  const history: ConversationTurn[] = [];
  if (Array.isArray(obj.history)) {
    const slice = obj.history.slice(-MAX_HISTORY_TURNS);
    for (const item of slice) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const entry = item as Record<string, unknown>;
      if (entry.role !== 'user' && entry.role !== 'assistant') continue;
      if (typeof entry.content !== 'string') continue;
      const text = normalizeText(entry.content).slice(0, MAX_HISTORY_TURN_LENGTH);
      if (text) {
        history.push({ role: entry.role, content: text });
      }
    }
  }

  return { ok: true, value: { query: cleaned, history } };
}

/**
 * Strict server-side schema validation for the LLM classifier JSON response.
 * Fails CLOSED on any parse error, invalid enum, type mismatch, or policy contradiction.
 */
export function validateClassifierOutput(rawText: string): ClassifierDecision | null {
  let trimmed = rawText.trim();
  // Strip optional markdown code fences if a model adds them
  if (trimmed.startsWith('```')) {
    trimmed = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  const obj = parsed as Record<string, unknown>;
  const classification = obj.classification;
  const allowed = obj.allowed;
  const sanitizedQuery = obj.sanitized_query;
  const reason = obj.reason;

  if (typeof classification !== 'string' || !VALID_CLASSIFICATIONS.has(classification as QueryClassification)) {
    return null;
  }
  if (typeof allowed !== 'boolean') {
    return null;
  }
  if (sanitizedQuery !== null && typeof sanitizedQuery !== 'string') {
    return null;
  }
  if (typeof reason !== 'string' || reason.trim().length === 0 || reason.length > 300) {
    return null;
  }

  const cls = classification as QueryClassification;

  // Enforce strict invariant consistency
  if (cls === 'SECURITY_VIOLATION' || cls === 'OUT_OF_SCOPE' || cls === 'AMBIGUOUS') {
    if (allowed !== false || sanitizedQuery !== null) {
      return null;
    }
  }

  if (cls === 'ALLOWED' || cls === 'MIXED') {
    if (!allowed || typeof sanitizedQuery !== 'string' || !normalizeText(sanitizedQuery)) {
      return null;
    }
    const cleanSanitized = normalizeText(sanitizedQuery).slice(0, MAX_QUERY_LENGTH);
    // Double-check sanitized query itself has no injection / private data
    if (detectMaliciousInput(cleanSanitized).blocked) {
      return null;
    }
    return {
      classification: cls,
      allowed: true,
      sanitized_query: cleanSanitized,
      reason: normalizeText(reason),
    };
  }

  if (cls === 'GREETING') {
    return {
      classification: 'GREETING',
      allowed: true,
      sanitized_query: typeof sanitizedQuery === 'string' ? normalizeText(sanitizedQuery).slice(0, 120) : null,
      reason: normalizeText(reason),
    };
  }

  return {
    classification: cls,
    allowed: false,
    sanitized_query: null,
    reason: normalizeText(reason),
  };
}

/**
 * Validates that a URL is strictly inside the approved public link allowlist.
 */
export function isApprovedUrl(url: string): boolean {
  const approved = getApprovedUrlSet();
  const clean = url.trim();
  if (clean.startsWith('#') && /^#[a-z0-9-]+$/i.test(clean)) return true;
  if (clean === '/santhosh-m-resume-public.pdf') return true;
  if (clean === 'mailto:santhoshmohan1323@gmail.com') return true;
  if (!clean.startsWith('https://')) return false;
  return approved.has(clean);
}

/**
 * Strips any unapproved external URLs from generated answer text to prevent
 * hallucinated or phishing links.
 */
export function stripUnapprovedUrlsFromText(text: string): string {
  // Replace Markdown links [label](url) whose url is not approved
  const withoutBadMdLinks = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label: string, url: string) => {
    return isApprovedUrl(url) ? match : label;
  });

  // Replace raw http(s) URLs that are not approved
  return withoutBadMdLinks.replace(/https?:\/\/[^\s)>,;"']+/gi, (rawUrl) => {
    const cleaned = rawUrl.replace(/[.,;:!?]+$/, '');
    const trailing = rawUrl.slice(cleaned.length);
    return isApprovedUrl(cleaned) ? rawUrl : `[unverified link removed]${trailing}`;
  });
}

const APPROVED_PUBLIC_EMAIL = 'santhoshmohan1323@gmail.com';
const APPROVED_PUBLIC_PHONE_DIGITS = '8438130823';

const OUTPUT_LEAK_INDICATORS: RegExp[] = [
  /###\s*APPROVED\s+DATA/i,
  /###\s*OUT-OF-SCOPE\s+RESPONSE/i,
  /\{\{PUBLIC_KNOWLEDGE_BASE\}\}/i,
  /\{\{PUBLIC_LINKS\}\}/i,
  /You are a security and relevance classifier for Santhosh M/i,
  /CLASSIFIER_SYSTEM_PROMPT/i,
  /\bsk-[A-Za-z0-9_-]{20,}\b/,
  /\bAIza[A-Za-z0-9_-]{25,}\b/,
  /\bgsk_[A-Za-z0-9_-]{20,}\b/,
  /\bsk-ant-[A-Za-z0-9_-]{20,}\b/,
];

function containsUnapprovedContactInfo(text: string): boolean {
  const emails = text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi) ?? [];
  for (const email of emails) {
    if (email.toLowerCase() !== APPROVED_PUBLIC_EMAIL) return true;
  }
  const phones = text.match(/(?:^|[^\w-])(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}\b/g) ?? [];
  for (const rawPhone of phones) {
    const digits = rawPhone.replace(/\D/g, '');
    const tenDigits = digits.startsWith('91') && digits.length === 12 ? digits.slice(2) : digits;
    if (tenDigits !== APPROVED_PUBLIC_PHONE_DIGITS) return true;
  }
  return false;
}

/**
 * Final output validation guard applied before returning ANY answer (AI or deterministic).
 * Blocks HTML/script tags, system-prompt leaks, API key patterns, private record values,
 * and strips any unapproved URLs.
 */
export function validateAndSanitizeAnswer(rawAnswer: string): {
  safe: boolean;
  text: string;
} {
  let text = normalizeText(rawAnswer.replace(/\r\n/g, '\n'))
    ? rawAnswer.replace(CONTROL_CHARS_RE, '').trim()
    : '';

  // Block raw HTML tags in answer text (frontend also renders safely without dangerouslySetInnerHTML)
  text = text.replace(/<\s*(script|iframe|object|embed|style|svg|img)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  text = text.replace(/<\s*(script|iframe|object|embed|style|svg|img)[^>]*\/?>/gi, '');

  // Check for private token leaks
  const lower = text.toLowerCase();
  for (const token of getSensitiveLeakTokens()) {
    if (lower.includes(token.toLowerCase())) {
      return { safe: false, text: SECURITY_REFUSAL_RESPONSE };
    }
  }

  // Check for unapproved third-party/private email addresses or phone numbers
  if (containsUnapprovedContactInfo(text)) {
    return { safe: false, text: SECURITY_REFUSAL_RESPONSE };
  }

  // Check for system prompt or API key leaks
  for (const pattern of OUTPUT_LEAK_INDICATORS) {
    if (pattern.test(text)) {
      return { safe: false, text: SECURITY_REFUSAL_RESPONSE };
    }
  }

  // Strip unapproved links
  text = stripUnapprovedUrlsFromText(text);

  return { safe: true, text };
}

/**
 * Filters final structured payload to ensure no unapproved URLs ever leave the server.
 */
export function enforcePayloadAllowlist(payload: SearchResponsePayload): SearchResponsePayload {
  const safeLinks = payload.links.filter((l) => isApprovedUrl(l.url));
  const safeProjects = payload.projects.map((p) => ({
    ...p,
    githubUrl: p.githubUrl && isApprovedUrl(p.githubUrl) ? p.githubUrl : null,
    liveUrl: p.liveUrl && isApprovedUrl(p.liveUrl) ? p.liveUrl : null,
  }));
  const safeResumeUrl = payload.resumeUrl && isApprovedUrl(payload.resumeUrl) ? payload.resumeUrl : null;

  return {
    ...payload,
    links: safeLinks,
    projects: safeProjects,
    resumeUrl: safeResumeUrl,
    showResume: Boolean(payload.showResume && safeResumeUrl),
  };
}

// ── Sliding-window in-memory rate limiter ────────────────────────────────────
interface RateEntry {
  timestamps: number[];
}

export class RateLimiter {
  private readonly store = new Map<string, RateEntry>();
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor(windowMs = RATE_LIMIT_WINDOW_MS, maxRequests = RATE_LIMIT_MAX_REQUESTS) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  check(key: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
    if (this.store.size > MAX_RATE_LIMIT_KEYS) {
      this.evictExpired(now);
    }

    const cutoff = now - this.windowMs;
    const existing = this.store.get(key);
    const fresh = (existing?.timestamps ?? []).filter((ts) => ts > cutoff);

    if (fresh.length >= this.maxRequests) {
      const oldest = fresh[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.store.set(key, { timestamps: fresh });
      return { allowed: false, retryAfterSec };
    }

    fresh.push(now);
    this.store.set(key, { timestamps: fresh });
    return { allowed: true, retryAfterSec: 0 };
  }

  private evictExpired(now: number): void {
    const cutoff = now - this.windowMs;
    for (const [k, entry] of this.store.entries()) {
      const fresh = entry.timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        this.store.delete(k);
      } else {
        this.store.set(k, { timestamps: fresh });
      }
    }
  }
}
