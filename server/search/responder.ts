import type { ConversationTurn } from '../knowledge/schema.ts';
import type { AiProviderConfig } from '../ai/provider.ts';
import { completeWithAi, isAiProviderActive } from '../ai/provider.ts';
import {
  buildSystemPrompt,
  UNAVAILABLE_INFO_RESPONSE,
} from '../prompts/systemPrompt.ts';
import type { RetrievalResult } from './retriever.ts';
import { validateAndSanitizeAnswer } from '../security/guards.ts';

if ('window' in globalThis) {
  throw new Error('server/search/responder.ts must never be imported in browser code.');
}

function detectResponseLanguageNote(query: string): string | null {
  if (/[\u0B80-\u0BFF]/.test(query)) return 'ta';
  if (/[\u0900-\u097F]/.test(query)) return 'hi';
  if (/[¿¡]|quién|cuál|qué|sobre\s+santhosh/i.test(query)) return 'es';
  if (/\bqui\s+est\b|\bquels?\s+sont\b|\bprojets?\b/i.test(query)) return 'fr';
  return null;
}

/**
 * Produces a grounded, deterministic answer built strictly from retrieved
 * PUBLIC knowledge-base records. Used when no AI provider is configured or
 * as a graceful fallback if the upstream AI provider times out / fails.
 */
export function buildDeterministicAnswer(
  query: string,
  retrieval: RetrievalResult,
): { text: string; unavailable: boolean } {
  if (retrieval.intent === 'unavailable' || retrieval.records.length === 0) {
    return {
      text: `${UNAVAILABLE_INFO_RESPONSE}\n\nYou can reach Santhosh M via his public LinkedIn profile or the portfolio Contact section for more details.`,
      unavailable: true,
    };
  }

  const lang = detectResponseLanguageNote(query);
  const langPrefix =
    lang === 'ta'
      ? 'சந்தோஷ் எம் (Santhosh M) பற்றிய அங்கீகரிக்கப்பட்ட பொது விவரங்கள் (English summary): '
      : lang === 'hi'
        ? 'संतोष एम (Santhosh M) के बारे में सार्वजनिक रूप से स्वीकृत विवरण (English summary): '
        : lang === 'es'
          ? 'Información pública aprobada sobre Santhosh M (resumen en inglés): '
          : lang === 'fr'
            ? 'Informations publiques approuvées concernant Santhosh M (résumé en anglais) : '
            : '';

  switch (retrieval.intent) {
    case 'profile': {
      const bio = retrieval.records.find((r) => r.id === 'prof-identity');
      const edu = retrieval.records.find((r) => r.id === 'edu-cit-be');
      const exp = retrieval.records.find((r) => r.id === 'exp-cloudstier');
      const ach = retrieval.records.find((r) => r.id === 'ach-summary');
      const lines = [
        `${langPrefix}${bio?.description ?? 'Santhosh M is a Computer Science Engineering student and software developer.'}`,
        '',
        '### Key Highlights',
        `- **Education:** ${edu ? 'B.E. Computer Science Engineering, Chennai Institute of Technology (2025–2029, CGPA 9.08).' : 'Documented in Education section.'}`,
        `- **Experience:** ${exp ? 'Full Stack Development Intern at Cloudstier Solutions, Tirupattur.' : 'Documented in Experience section.'}`,
        `- **Hackathons:** ${ach ? 'Finalist at Odoo Hackathon 2026, Reflow Hackathon 2026, and LT Hackfest.' : 'Documented in Achievements.'}`,
        '- **Focus Areas:** Full-stack web engineering, applied AI/ML, and software problem solving.',
      ];
      return { text: lines.join('\n'), unavailable: false };
    }

    case 'projects': {
      const specific = retrieval.projects.length === 1;
      if (specific) {
        const p = retrieval.projects[0];
        const statusLabel = p.status === 'ongoing' ? 'Ongoing / Coming Soon in Portfolio' : 'Completed';
        const lines = [
          `**${p.title}** (${statusLabel})`,
          '',
          p.description,
          '',
          ...(p.highlights.length
            ? ['### Highlights', ...p.highlights.map((h) => `- ${h}`)]
            : []),
          ...(p.technologies.length ? ['', `**Technologies:** ${p.technologies.join(', ')}`] : []),
        ];
        return { text: lines.join('\n'), unavailable: false };
      }

      const completed = retrieval.projects.filter((p) => p.status === 'completed');
      const ongoing = retrieval.projects.filter((p) => p.status !== 'completed');
      const lines = [
        `Santhosh M has **${retrieval.projects.length} documented projects** across AI/data platforms, healthcare, civic tech, logistics, and tourism:`,
        '',
        '### Completed Projects',
        ...completed.map((p) => `- **${p.title}** — ${p.description.split(/\.(?:\s|$)/)[0]}.`),
      ];
      if (ongoing.length > 0) {
        lines.push('', '### Ongoing / In-Progress Projects');
        for (const p of ongoing) {
          lines.push(`- **${p.title}** — ${p.description.split(/\.(?:\s|$)/)[0]}.`);
        }
      }
      return { text: lines.join('\n'), unavailable: false };
    }

    case 'skills': {
      const lines = [
        'Santhosh M builds full-stack and AI-enabled applications using the following documented technical skills:',
        '',
      ];
      for (const rec of retrieval.records) {
        if (rec.technologies?.length) {
          lines.push(`- **${rec.title}:** ${rec.technologies.join(', ')}`);
        }
      }
      return { text: lines.join('\n'), unavailable: false };
    }

    case 'experience': {
      const exp = retrieval.records.find((r) => r.id === 'exp-cloudstier') ?? retrieval.records[0];
      const lines = [
        `### ${exp.title}`,
        '',
        exp.description,
        '',
        ...(exp.technologies?.length ? [`**Technologies:** ${exp.technologies.join(', ')}`] : []),
      ];
      return { text: lines.join('\n'), unavailable: false };
    }

    case 'hackathons': {
      const lines = ['Santhosh M is an active hackathon and engineering competition participant.'];
      for (const r of retrieval.records) {
        lines.push('', `### ${r.title}`, r.description);
        if (r.highlights?.length) {
          lines.push(...r.highlights.map((h) => `- ${h}`));
        }
      }
      return { text: lines.join('\n'), unavailable: false };
    }

    case 'achievements':
    case 'competitive':
    case 'certifications':
    case 'education':
    case 'career': {
      const lines: string[] = [];
      for (const r of retrieval.records) {
        lines.push(`### ${r.title}`, r.description);
        if (r.highlights?.length) {
          lines.push(...r.highlights.map((h) => `- ${h}`));
        }
        lines.push('');
      }
      return { text: lines.join('\n').trim(), unavailable: false };
    }

    case 'resume': {
      const resumeRec = retrieval.records.find((r) => r.id === 'prof-resume');
      const lines = [
        resumeRec?.description ?? 'Santhosh M\'s public resume is available to preview and download below.',
        '',
        '### Snapshot',
        '- **Education:** B.E. Computer Science Engineering, Chennai Institute of Technology (CGPA: 9.08)',
        '- **Experience:** Full Stack Development Intern, Cloudstier Solutions, Tirupattur',
        '- **Featured Resume Projects:** DataGenie, TRAVEL_TN, CiviConnect',
        '- **Finalist Honors:** Finalist at Odoo Hackathon 2026, Reflow Hackathon 2026, and LT Hackfest',
        '',
        'Use the **Public Resume** card below to preview or download the PDF copy.',
      ];
      return { text: lines.join('\n'), unavailable: false };
    }

    case 'contact':
    case 'links': {
      const lines = [
        '### Approved Public Contact & Profiles',
        '',
        '- **Email:** [santhoshmohan1323@gmail.com](mailto:santhoshmohan1323@gmail.com)',
        '- **Phone / WhatsApp:** [+91 8438130823 (Chat on WhatsApp)](https://wa.me/918438130823)',
        '- **GitHub:** [github.com/santhoshm13](https://github.com/santhoshm13)',
        '- **LinkedIn:** [linkedin.com/in/santhosh-m-332962381](https://linkedin.com/in/santhosh-m-332962381)',
        '- **LeetCode:** [leetcode.com/u/SANTHOSH_M13](https://leetcode.com/u/SANTHOSH_M13/)',
      ];
      return { text: lines.join('\n'), unavailable: false };
    }

    default: {
      const top = retrieval.records.slice(0, 4);
      const lines = [
        `Here is what Santhosh M's public portfolio documents regarding your search:`,
        '',
        ...top.map((r) => `- **${r.title}** (${r.category}): ${r.description}`),
      ];
      return { text: lines.join('\n'), unavailable: false };
    }
  }
}

/**
 * Generates an answer using the configured AI provider with the exact
 * santhosh.exe system prompt — or falls back gracefully to the local
 * deterministic grounded engine when AI is disabled or fails.
 */
export async function generateGroundedAnswer(
  sanitizedQuery: string,
  history: ConversationTurn[],
  retrieval: RetrievalResult,
  aiConfig: AiProviderConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<{ answer: string; mode: 'ai' | 'deterministic'; unavailable: boolean }> {
  // For clearly undocumented topics, answer deterministically to avoid hallucination
  if (retrieval.intent === 'unavailable' || retrieval.records.length === 0) {
    const det = buildDeterministicAnswer(sanitizedQuery, retrieval);
    return {
      answer: validateAndSanitizeAnswer(det.text).text,
      mode: 'deterministic',
      unavailable: true,
    };
  }

  if (isAiProviderActive(aiConfig)) {
    const systemPrompt = buildSystemPrompt(retrieval.records);
    const safeHistory = history.slice(-4).map((t) => ({
      role: t.role,
      content: t.content,
    }));

    const aiResult = await completeWithAi(
      aiConfig,
      {
        systemPrompt,
        messages: [...safeHistory, { role: 'user', content: sanitizedQuery }],
        temperature: 0.2,
        maxTokens: aiConfig.maxTokens,
      },
      fetchImpl,
    );

    if (aiResult.ok) {
      const validated = validateAndSanitizeAnswer(aiResult.text);
      if (validated.safe && validated.text.length > 0) {
        return {
          answer: validated.text,
          mode: 'ai',
          unavailable: validated.text.includes(UNAVAILABLE_INFO_RESPONSE),
        };
      }
    }
    // Graceful fallback to deterministic grounded result on timeout/error/safety trip
  }

  const det = buildDeterministicAnswer(sanitizedQuery, retrieval);
  return {
    answer: validateAndSanitizeAnswer(det.text).text,
    mode: 'deterministic',
    unavailable: det.unavailable,
  };
}
