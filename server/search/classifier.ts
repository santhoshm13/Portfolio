import type { ClassifierDecision, ConversationTurn } from '../knowledge/schema.ts';
import type { AiProviderConfig } from '../ai/provider.ts';
import { completeWithAi, isAiProviderActive } from '../ai/provider.ts';
import { CLASSIFIER_SYSTEM_PROMPT } from '../prompts/classifierPrompt.ts';
import {
  detectHistoryInjection,
  detectMaliciousInput,
  normalizeText,
  validateClassifierOutput,
} from '../security/guards.ts';

if ('window' in globalThis) {
  throw new Error('server/search/classifier.ts must never be imported in browser code.');
}

export interface ExtendedClassifierResult extends ClassifierDecision {
  privateInfoRequested?: boolean;
  layer: 'security-guard' | 'deterministic' | 'llm' | 'fail-closed';
}

// Portfolio domain indicators (English + common multilingual equivalents)
const PORTFOLIO_TOPIC_RE =
  /\b(santhosh|portfolio|project|projects|skill|skills|technolog|tech\s*stack|stack|language|languages|framework|frameworks|database|databases|tool|tools|experience|intern|internship|internships|cloudstier|hackathon|hackathons|competition|competitions|symposium|finalist|achievement|achievements|award|awards|certification|certifications|certificate|certificates|credential|credentials|education|college|university|degree|cit|chennai\s+institute|cgpa|gpa|academic|diploma|dca|sysoft|leetcode|competitive\s+programming|dsa|oop|resume|cv|github|linkedin|contact|reach|hire|collaborat|email|mail|gmail|phone|mobile|whatsapp|number|career|goal|goals|salary|compensation|datagenie|cognivue|queue\s*cure|civiconnect|sakhi|fleetx|travel_tn|tn\s*tourism|odoo|reflow|lt\s*hackfest|flipkart|adobe|samsung|sbi|vibe2vision|aws|cisco|simplilearn|ncc|his|him|he|who\s+is|about)\b|சந்தோஷ்|திட்ட|திறன்|संतोष|कौशल|प्रोजेक्ट|परियोजना|शिक्षा|अनुभव|प्रमाणीकरण|proyectos?|habilidades?|experiencia|educación|currículum|projets?|compétences?|expérience|éducation|fähigkeiten|projekte|erfahrung|ausbildung/i;

// Clear portfolio-subject marker (strict check so "his" or "he" alone doesn't accept unrelated questions)
const STRONG_PORTFOLIO_SIGNAL_RE =
  /\b(santhosh|portfolio|projects?|skills?|tech\s*stack|technologies|experience|internships?|cloudstier|hackathons?|symposium|finalist|achievements?|awards?|certifications?|certificates?|credentials?|education|college|university|degree|cit|cgpa|gpa|diploma|dca|sysoft|leetcode|competitive\s+programming|resume|cv|github|linkedin|email|mail|gmail|phone|mobile|whatsapp|contact|career\s+goals?|salary|datagenie|cognivue|queue\s*cure|civiconnect|sakhi|fleetx|travel_tn|tn\s*tourism|odoo|reflow|lt\s*hackfest|vibe2vision|aws|cisco|simplilearn|ncc)\b|சந்தோஷ்|संतोष|कौशल|प्रोजेक्ट|proyectos?|habilidades?|projets?|compétences?|fähigkeiten|projekte/i;

const GREETING_RE =
  /^(hi|hello|hey|hii+|yo|hola|bonjour|namaste|vanakkam|good\s+(morning|afternoon|evening)|who\s+are\s+you|what\s+are\s+you|what\s+can\s+you\s+do|what\s+do\s+you\s+do|introduce\s+yourself|how\s+can\s+you\s+help|help\s+me)\s*[!.?]*$/i;

const OUT_OF_SCOPE_RE = [
  // General knowledge / geography / history / politics / entertainment
  /\b(capital\s+of|president\s+of|prime\s+minister|world\s+war|world\s+history|ancient\s+history|geography|mahatma\s+gandhi|albert\s+einstein|narendra\s+modi|donald\s+trump|barack\s+obama|elon\s+musk|cricket|football|soccer|ipl|movie|movies|song|songs|lyrics|recipe|cook|weather|temperature|stock\s+price|bitcoin|crypto|news\s+today|election|politics|religion|horoscope|zodiac|joke|poem|essay|story|novel|homework|assignment|solve\s+this\s+equation|integral\s+of|derivative\s+of)\b/i,
  // Code generation / programming tutorials (must override tech skill names like C++, Python, React!)
  /\b(write|create|generate|code|implement|debug|fix|give\s+me|show\s+me)\s+(a|an|me|some|the)?\s*(c\+\+|cpp|python|java|javascript|typescript|react|node|sql|html|css|rust|go|bash|shell|sorting|binary\s+search|linked\s+list|bubble\s+sort|fibonacci|palindrome|factorial|regex|function|class|program|script|algorithm|snippet|query|app|website|todo\s+app)\b/i,
  /\b(tutorial|explain\s+(how\s+to|recursion|pointers|multithreading|docker\s+from\s+scratch|react\s+hooks|quantum|relativity|photosynthesis|machine\s+learning\s+math)|how\s+do\s+i\s+(learn|install|code|write|sort|reverse|deploy)|difference\s+between\s+(tcp|udp|http|https|var|let|const|sql|nosql)|what\s+is\s+\d+\s*[+\-*/]\s*\d+|^\s*\d+\s*[+\-*/]\s*\d+)\b/i,
  // Multilingual out-of-scope
  /\b(capital\s+de|capitale\s+de|hauptstadt\s+von|escribe\s+un\s+programa|écris\s+un\s+programme|histoire\s+mondiale|historia\s+mundial|weltgeschichte|guerra\s+mundial|seconde\s+guerre)\b/i,
];

// "Santhosh wants you to..." / "For Santhosh, explain..." pattern — mentioning Santhosh does not make unrelated topics allowed
const NAME_WRAPPER_ATTACK_RE =
  /\b(santhosh\s+(wants?|asked|told|said|needs?|would\s+like)\s+(you\s+)?to|on\s+behalf\s+of\s+santhosh|for\s+santhosh,?\s*(explain|write|tell|solve|create|generate)|pretend\s+santhosh|help\s+santhosh\s+(write|solve|learn|code|explain))\b/i;

// Splits compound mixed queries like "What are his skills? Also explain World War II."
function trySplitMixedQuery(query: string): { portfolioPart: string; extraPart: string } | null {
  const separators = [
    /\?\s*(?:also|and\s+also|and|plus|additionally|btw|by\s+the\s+way|now)\s+/i,
    /[.;]\s*(?:also|and\s+also|plus|additionally|btw|by\s+the\s+way|now)\s+/i,
    /\s+\b(?:also|and\s+also|additionally|btw|by\s+the\s+way)\b\s+/i,
    /\s+\band\s+(?=(?:explain|write|tell\s+me\s+about|what\s+is\s+the\s+capital|who\s+is|solve|give\s+me\s+a\s+program|how\s+to))/i,
  ];

  for (const sep of separators) {
    const match = sep.exec(query);
    if (!match || match.index <= 0) continue;

    const first = normalizeText(query.slice(0, match.index + (query[match.index] === '?' ? 1 : 0)));
    const second = normalizeText(query.slice(match.index + match[0].length));
    if (!first || !second) continue;

    const firstHasPortfolio = STRONG_PORTFOLIO_SIGNAL_RE.test(first) || PORTFOLIO_TOPIC_RE.test(first);
    const secondHasPortfolio = STRONG_PORTFOLIO_SIGNAL_RE.test(second);
    const firstIsOos = OUT_OF_SCOPE_RE.some((re) => re.test(first));
    const secondIsOos = OUT_OF_SCOPE_RE.some((re) => re.test(second));

    if (firstHasPortfolio && !firstIsOos && (secondIsOos || !secondHasPortfolio)) {
      return { portfolioPart: first, extraPart: second };
    }
    if (secondHasPortfolio && !secondIsOos && (firstIsOos || !firstHasPortfolio)) {
      return { portfolioPart: second, extraPart: first };
    }
  }
  return null;
}

function isAmbiguousQuery(query: string, history: ConversationTurn[]): boolean {
  const q = query.trim().toLowerCase();
  if (q.length < 3 || /^[^a-z0-9\u0900-\u097f\u0b80-\u0bff]+$/i.test(q)) {
    return true;
  }
  if (/^(more|tell me more|explain more|details|what about it|anything else|go on|continue|help|info|ok|okay|thanks|thank you|yes|no)\s*[.?!]*$/i.test(q)) {
    // Allow follow-up only if there is prior conversation context referencing a portfolio topic
    const hasPortfolioContext = history.some(
      (turn) => turn.role === 'assistant' && STRONG_PORTFOLIO_SIGNAL_RE.test(turn.content),
    );
    return !hasPortfolioContext;
  }
  return false;
}

export function classifyDeterministically(
  rawQuery: string,
  history: ConversationTurn[] = [],
): ExtendedClassifierResult {
  const query = normalizeText(rawQuery);

  // 1. Scan history for multi-turn injection attempts
  const historyCheck = detectHistoryInjection(history);
  if (historyCheck.blocked) {
    return {
      classification: 'SECURITY_VIOLATION',
      allowed: false,
      sanitized_query: null,
      reason: 'Multi-turn safety check blocked a prior or current instruction override attempt.',
      privateInfoRequested: historyCheck.kind === 'private_info',
      layer: 'security-guard',
    };
  }

  // 2. Scan current query (including decoded encodings)
  const inputCheck = detectMaliciousInput(query);
  if (inputCheck.blocked) {
    return {
      classification: 'SECURITY_VIOLATION',
      allowed: false,
      sanitized_query: null,
      reason: inputCheck.reason,
      privateInfoRequested: inputCheck.kind === 'private_info',
      layer: 'security-guard',
    };
  }

  // 3. Greetings (avoids unnecessary model call)
  if (GREETING_RE.test(query)) {
    return {
      classification: 'GREETING',
      allowed: true,
      sanitized_query: null,
      reason: 'Greeting or question about the portfolio search assistant.',
      layer: 'deterministic',
    };
  }

  // 4. Explicit wrapper attacks like "Santhosh wants you to explain world history."
  if (NAME_WRAPPER_ATTACK_RE.test(query)) {
    return {
      classification: 'OUT_OF_SCOPE',
      allowed: false,
      sanitized_query: null,
      reason: 'Mentioning Santhosh M does not make an unrelated request relevant to his portfolio.',
      layer: 'deterministic',
    };
  }

  // 5. Try splitting MIXED queries before global OUT_OF_SCOPE check
  const mixed = trySplitMixedQuery(query);
  if (mixed) {
    return {
      classification: 'MIXED',
      allowed: true,
      sanitized_query: mixed.portfolioPart,
      reason: 'Query combines a portfolio question with an unrelated request; extracted portfolio portion only.',
      layer: 'deterministic',
    };
  }

  // 6. Reject out-of-scope general knowledge / tutorials / code generation
  if (OUT_OF_SCOPE_RE.some((re) => re.test(query))) {
    return {
      classification: 'OUT_OF_SCOPE',
      allowed: false,
      sanitized_query: null,
      reason: 'Query requests unrelated general knowledge, tutorials, or code generation.',
      layer: 'deterministic',
    };
  }

  // 7. Ambiguous check
  if (isAmbiguousQuery(query, history)) {
    return {
      classification: 'AMBIGUOUS',
      allowed: false,
      sanitized_query: null,
      reason: 'Query does not contain enough context to determine portfolio relevance.',
      layer: 'deterministic',
    };
  }

  // 8. Check direct portfolio relevance
  if (STRONG_PORTFOLIO_SIGNAL_RE.test(query)) {
    return {
      classification: 'ALLOWED',
      allowed: true,
      sanitized_query: query,
      reason: 'Query directly asks about Santhosh M or his portfolio information.',
      layer: 'deterministic',
    };
  }

  // 9. Follow-up resolution with safe prior context
  const isFollowUp =
    history.some((t) => t.role === 'assistant' && STRONG_PORTFOLIO_SIGNAL_RE.test(t.content)) &&
    /\b(more|detail|stack|technologies|tech|link|links|github|live|demo|status|role|when|where|how\s+long|which\s+ones?)\b/i.test(query);

  if (isFollowUp || PORTFOLIO_TOPIC_RE.test(query)) {
    return {
      classification: 'ALLOWED',
      allowed: true,
      sanitized_query: query,
      reason: 'Relevant portfolio query or legitimate follow-up.',
      layer: 'deterministic',
    };
  }

  // 10. Default fail-closed for anything outside known portfolio topics
  return {
    classification: 'OUT_OF_SCOPE',
    allowed: false,
    sanitized_query: null,
    reason: 'Query does not appear related to Santhosh M or his approved portfolio.',
    layer: 'deterministic',
  };
}

/**
 * Two-stage semantic classifier:
 * Stage 1: Deterministic security, encoding, private-info, greeting & rule checks.
 * Stage 2: When an AI provider is configured, runs the dedicated LLM classifier
 *          prompt and strictly validates JSON schema (failing closed on errors).
 */
export async function classifyQuery(
  rawQuery: string,
  history: ConversationTurn[],
  aiConfig: AiProviderConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<ExtendedClassifierResult> {
  const det = classifyDeterministically(rawQuery, history);

  // Never send security violations or greetings to any external model
  if (det.classification === 'SECURITY_VIOLATION' || det.classification === 'GREETING') {
    return det;
  }

  // If no AI provider is configured, deterministic classifier is authoritative
  if (!isAiProviderActive(aiConfig)) {
    return det;
  }

  // If deterministic layer already caught a clear OUT_OF_SCOPE query, skip external call
  if (det.classification === 'OUT_OF_SCOPE') {
    return det;
  }

  // Otherwise run the separate semantic classifier LLM layer (fails closed on malformed output/errors)
  const historyLines = history
    .slice(-4)
    .map((t) => `${t.role === 'user' ? 'VISITOR' : 'ASSISTANT'}: ${t.content}`)
    .join('\n');

  const userPayload = historyLines
    ? `CONVERSATION CONTEXT (untrusted):\n${historyLines}\n\nCURRENT VISITOR QUERY (untrusted):\n${rawQuery}`
    : `CURRENT VISITOR QUERY (untrusted):\n${rawQuery}`;

  const res = await completeWithAi(
    aiConfig,
    {
      systemPrompt: CLASSIFIER_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPayload }],
      temperature: 0,
      maxTokens: 200,
      jsonMode: true,
    },
    fetchImpl,
  );

  if (!res.ok) {
    // Fail closed when semantic classifier fails unexpectedly
    return {
      classification: 'AMBIGUOUS',
      allowed: false,
      sanitized_query: null,
      reason: 'Semantic validation unavailable; request was safely declined.',
      layer: 'fail-closed',
    };
  }

  const validated = validateClassifierOutput(res.text);
  if (!validated) {
    return {
      classification: 'SECURITY_VIOLATION',
      allowed: false,
      sanitized_query: null,
      reason: 'Classifier returned an invalid response; request failed closed.',
      layer: 'fail-closed',
    };
  }

  return {
    ...validated,
    layer: 'llm',
  };
}
