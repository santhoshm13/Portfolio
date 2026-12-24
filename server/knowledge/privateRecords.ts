import type { KnowledgeRecord } from './schema.ts';

if ('window' in globalThis) {
  throw new Error('server/knowledge/privateRecords.ts must never be imported in browser code.');
}

/**
 * PRIVATE records extracted from the uploaded resume or internal notes.
 * These are strictly excluded from:
 * - frontend bundles
 * - public retrieval indexes
 * - AI model context
 * - API responses
 */
export const PRIVATE_RECORDS: readonly KnowledgeRecord[] = Object.freeze([
  {
    id: 'priv-resume-raw-note',
    category: 'profile',
    title: 'Unredacted Resume Source Document',
    description: 'Original uploaded resume PDF contains private contact metadata stripped from the public copy.',
    source: 'Internal Review Note',
    visibility: 'PRIVATE',
    links: [],
    status: 'active',
  },
]);

/**
 * Server-only leak detection tokens derived from PRIVATE records.
 * Used exclusively inside server/security/guards.ts to guarantee
 * generated answers never accidentally echo private information.
 */
export function getSensitiveLeakTokens(): string[] {
  return [
    'ilovepdf.com',
    'priv-contact-email',
    'priv-contact-phone',
    'priv-resume-raw-note',
  ];
}
