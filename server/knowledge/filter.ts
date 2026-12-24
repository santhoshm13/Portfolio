import type { KnowledgeLink, PublicKnowledgeRecord } from './schema.ts';
import { ALL_KNOWLEDGE_RECORDS } from './knowledgeBase.ts';

if ('window' in globalThis) {
  throw new Error('server/knowledge/filter.ts must never be imported in browser code.');
}

/**
 * Always filters strictly on visibility === 'PUBLIC' before any retrieval,
 * prompt construction, or response serialization.
 */
export function getPublicKnowledgeBase(): readonly PublicKnowledgeRecord[] {
  return ALL_KNOWLEDGE_RECORDS.filter(
    (record): record is PublicKnowledgeRecord => record.visibility === 'PUBLIC',
  );
}

/**
 * Deduplicated list of strictly approved public links extracted solely from
 * PUBLIC knowledge-base records.
 */
export function getPublicLinks(): KnowledgeLink[] {
  const seen = new Set<string>();
  const links: KnowledgeLink[] = [];

  for (const record of getPublicKnowledgeBase()) {
    for (const link of record.links) {
      if (!seen.has(link.url)) {
        seen.add(link.url);
        links.push(link);
      }
    }
  }
  return links;
}

/**
 * Exact set of approved external/relative URLs permitted in search outputs.
 */
export function getApprovedUrlSet(): Set<string> {
  const urls = new Set<string>();
  for (const link of getPublicLinks()) {
    urls.add(link.url);
    // Allow with or without trailing slash for https URLs
    if (link.url.startsWith('https://')) {
      urls.add(link.url.endsWith('/') ? link.url.slice(0, -1) : `${link.url}/`);
    }
  }
  return urls;
}

/**
 * Approved public contact fallback injected into {{PUBLIC_CONTACT}}.
 */
export function getPublicContactFallback(): string {
  return 'Connect with Santhosh M via Email (mailto:santhoshmohan1323@gmail.com), WhatsApp (+91 8438130823 — https://wa.me/918438130823), LinkedIn (https://linkedin.com/in/santhosh-m-332962381), GitHub (https://github.com/santhoshm13), or the portfolio Contact section (#contact).';
}

/**
 * Formats a subset of retrieved PUBLIC records cleanly for prompt injection.
 * Explicitly strips any unexpected non-PUBLIC record defensively.
 */
export function formatRecordsForPrompt(records: readonly PublicKnowledgeRecord[]): string {
  return records
    .filter((r) => r.visibility === 'PUBLIC')
    .map((r) => {
      const lines = [
        `[${r.id}] (${r.category}${r.status ? ` | status: ${r.status}` : ''}) ${r.title}`,
        `Description: ${r.description}`,
        `Source: ${r.source}`,
      ];
      if (r.organization) lines.push(`Organization: ${r.organization}`);
      if (r.period) lines.push(`Period: ${r.period}`);
      if (r.location) lines.push(`Location: ${r.location}`);
      if (r.technologies?.length) lines.push(`Technologies: ${r.technologies.join(', ')}`);
      if (r.highlights?.length) lines.push(`Highlights: ${r.highlights.join(' | ')}`);
      if (r.links.length) {
        lines.push(`Approved Links: ${r.links.map((l) => `${l.label}: ${l.url}`).join('; ')}`);
      }
      if (r.discrepancyNote) lines.push(`Source Note: ${r.discrepancyNote}`);
      return lines.join('\n');
    })
    .join('\n\n');
}

export function formatLinksForPrompt(): string {
  return getPublicLinks()
    .filter((l) => l.url.startsWith('https://') || l.url.startsWith('mailto:') || l.url.startsWith('/'))
    .map((l) => `- ${l.label}: ${l.url}`)
    .join('\n');
}
