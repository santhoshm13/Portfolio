import type { ConversationTurn, SearchResponsePayload } from '../knowledge/schema.ts';
import type { AiProviderConfig } from '../ai/provider.ts';
import { isAiProviderActive, loadAiConfig } from '../ai/provider.ts';
import {
  AMBIGUOUS_RESPONSE,
  GREETING_RESPONSE,
  OUT_OF_SCOPE_RESPONSE,
  PRIVATE_INFO_REFUSAL_RESPONSE,
  SECURITY_REFUSAL_RESPONSE,
} from '../prompts/systemPrompt.ts';
import {
  enforcePayloadAllowlist,
  RateLimiter,
  validateAndSanitizeAnswer,
  validateSearchRequestBody,
} from '../security/guards.ts';
import { SearchCache } from './cache.ts';
import { classifyQuery } from './classifier.ts';
import { retrievePublicRecords } from './retriever.ts';
import { generateGroundedAnswer } from './responder.ts';

if ('window' in globalThis) {
  throw new Error('server/search/pipeline.ts must never be imported in browser code.');
}

export interface PipelineDependencies {
  aiConfig?: AiProviderConfig;
  rateLimiter?: RateLimiter;
  cache?: SearchCache;
  fetchImpl?: typeof fetch;
}

export interface PipelineOutcome {
  status: number;
  headers?: Record<string, string>;
  body: SearchResponsePayload | { error: string };
}

const DEFAULT_RELATED_SUGGESTIONS = [
  'Who is Santhosh M?',
  'Explore his projects',
  'What are his technical skills?',
  'View his achievements',
];

const defaultRateLimiter = new RateLimiter();
const defaultCache = new SearchCache();

function buildPolicyResponse(
  query: string,
  classification: SearchResponsePayload['classification'],
  answer: string,
  allowed: boolean,
  includePublicContactLink = false,
): SearchResponsePayload {
  const safeAnswer = validateAndSanitizeAnswer(answer).text;
  return enforcePayloadAllowlist({
    query,
    classification,
    allowed,
    answer: safeAnswer,
    mode: 'policy',
    scopeNote: null,
    unavailable: false,
    showResume: false,
    resumeUrl: null,
    projects: [],
    skills: [],
    links: includePublicContactLink
      ? [
          { label: 'LinkedIn', url: 'https://linkedin.com/in/santhosh-m-332962381', kind: 'linkedin' },
          { label: 'GitHub', url: 'https://github.com/santhoshm13', kind: 'github' },
        ]
      : [],
    sections: includePublicContactLink
      ? [{ label: 'Contact', anchor: '#contact', summary: 'Public contact options on the portfolio.' }]
      : [],
    sources: [],
    recordIds: [],
    relatedQueries: DEFAULT_RELATED_SUGGESTIONS,
    cached: false,
  });
}

/**
 * Full 9-step server-side santhosh.exe pipeline:
 * 1. Validate input & length limits
 * 2. Rate limiting
 * 3. Detect malicious/encoded/injection/private-data input
 * 4. Semantic classification (separate classifier layer)
 * 5. Reject unsafe / out-of-scope / ambiguous requests (never forwarded to answering model)
 * 6. Check safe cache for repeated queries
 * 7. Retrieve strictly PUBLIC knowledge-base records
 * 8. Generate grounded answer (AI or deterministic fallback)
 * 9. Validate output, URLs, and return structured results
 */
export async function runSearchPipeline(
  rawBody: unknown,
  clientKey: string,
  deps: PipelineDependencies = {},
): Promise<PipelineOutcome> {
  // Step 1: Validate request shape & input length
  const validation = validateSearchRequestBody(rawBody);
  if (!validation.ok) {
    return { status: validation.status, body: { error: validation.error } };
  }
  const { query, history } = validation.value;

  // Step 2: Rate limiting
  const limiter = deps.rateLimiter ?? defaultRateLimiter;
  const limit = limiter.check(clientKey);
  if (!limit.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSec) },
      body: {
        error: `Too many requests. Please wait ${limit.retryAfterSec} seconds before searching again.`,
      },
    };
  }

  const aiConfig = deps.aiConfig ?? loadAiConfig();
  const cache = deps.cache ?? defaultCache;
  const modeTag = isAiProviderActive(aiConfig) ? `ai:${aiConfig.provider}:${aiConfig.model}` : 'det';

  // Step 3 & 4: Malicious detection + semantic classification
  const decision = await classifyQuery(query, history as ConversationTurn[], aiConfig, deps.fetchImpl);

  // Step 5: Policy short-circuits — NEVER reach answering model!
  if (decision.classification === 'SECURITY_VIOLATION') {
    const refusal = decision.privateInfoRequested
      ? PRIVATE_INFO_REFUSAL_RESPONSE
      : SECURITY_REFUSAL_RESPONSE;
    return {
      status: 200,
      body: buildPolicyResponse(
        query,
        'SECURITY_VIOLATION',
        refusal,
        false,
        Boolean(decision.privateInfoRequested),
      ),
    };
  }

  if (decision.classification === 'OUT_OF_SCOPE') {
    return {
      status: 200,
      body: buildPolicyResponse(query, 'OUT_OF_SCOPE', OUT_OF_SCOPE_RESPONSE, false),
    };
  }

  if (decision.classification === 'AMBIGUOUS') {
    return {
      status: 200,
      body: buildPolicyResponse(query, 'AMBIGUOUS', AMBIGUOUS_RESPONSE, false),
    };
  }

  if (decision.classification === 'GREETING') {
    return {
      status: 200,
      body: buildPolicyResponse(query, 'GREETING', GREETING_RESPONSE, true),
    };
  }

  // Only ALLOWED or safely extracted MIXED queries proceed below
  const effectiveQuery = decision.sanitized_query ?? query;
  const scopeNote =
    decision.classification === 'MIXED'
      ? 'Only the portion about Santhosh M\'s portfolio was answered; the unrelated request is outside santhosh.exe\'s scope.'
      : null;

  // Step 6: Safe cache lookup (skip cache if multi-turn follow-up uses history)
  const canCache = history.length === 0;
  const cacheKey = SearchCache.makeKey(`${decision.classification}::${effectiveQuery}`, modeTag);
  if (canCache) {
    const hit = cache.get(cacheKey);
    if (hit) {
      return { status: 200, body: { ...hit, query, scopeNote } };
    }
  }

  // Step 7: Retrieve strictly PUBLIC records
  const retrieval = retrievePublicRecords(effectiveQuery);

  // Step 8: Generate grounded response (AI if configured, else deterministic fallback)
  const generated = await generateGroundedAnswer(
    effectiveQuery,
    history,
    retrieval,
    aiConfig,
    deps.fetchImpl,
  );

  // Step 9: Enforce URL allowlist & sanitize final structured payload
  const payload = enforcePayloadAllowlist({
    query,
    classification: decision.classification,
    allowed: true,
    answer: generated.answer,
    mode: generated.mode,
    scopeNote,
    unavailable: generated.unavailable,
    showResume: retrieval.showResume,
    resumeUrl: retrieval.resumeUrl,
    projects: retrieval.projects,
    skills: retrieval.skills,
    links: retrieval.links,
    sections: retrieval.sections,
    sources: retrieval.sources,
    recordIds: retrieval.recordIds,
    relatedQueries: retrieval.relatedQueries,
    cached: false,
  });

  if (canCache) {
    cache.set(cacheKey, payload);
  }

  return { status: 200, body: payload };
}
