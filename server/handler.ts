import type { IncomingMessage, ServerResponse } from 'node:http';
import { isAiProviderActive, loadAiConfig } from './ai/provider.ts';
import { MAX_BODY_BYTES } from './security/guards.ts';
import { runSearchPipeline, type PipelineDependencies } from './search/pipeline.ts';

if ('window' in globalThis) {
  throw new Error('server/handler.ts must never be imported in browser code.');
}

const SECURITY_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
};

function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): void {
  res.writeHead(status, { ...SECURITY_HEADERS, ...extraHeaders });
  res.end(JSON.stringify(body));
}

function getClientKey(req: IncomingMessage): string {
  // HTTP forwarding headers are only trusted behind the deployment proxy.
  if (process.env.VERCEL === '1') {
    const forwarded = req.headers['x-vercel-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded) return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? 'local';
}

function readJsonBody(req: IncomingMessage): Promise<{ ok: true; value: unknown } | { ok: false; status: number; error: string }> {
  return new Promise((resolve) => {
    let bytes = 0;
    const chunks: Buffer[] = [];
    let settled = false;

    const done = (result: { ok: true; value: unknown } | { ok: false; status: number; error: string }) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    // A hosting adapter may have already consumed and parsed the body.
    if ('body' in req && req.body !== undefined) {
      const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      if (Buffer.byteLength(raw) > MAX_BODY_BYTES) {
        done({ ok: false, status: 413, error: 'Request payload too large.' });
        return;
      }
      try {
        done({ ok: true, value: JSON.parse(raw) });
      } catch {
        done({ ok: false, status: 400, error: 'Malformed JSON body.' });
      }
      return;
    }

    req.on('data', (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        done({ ok: false, status: 413, error: 'Request payload too large.' });
        req.resume();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        if (!raw.trim()) {
          done({ ok: false, status: 400, error: 'Empty request body.' });
          return;
        }
        done({ ok: true, value: JSON.parse(raw) });
      } catch {
        done({ ok: false, status: 400, error: 'Malformed JSON body.' });
      }
    });

    req.on('error', () => {
      done({ ok: false, status: 400, error: 'Failed to read request body.' });
    });
  });
}

/**
 * Reusable Node HTTP middleware compatible with Vite dev server, Vite preview server,
 * and the standalone local server (server/index.ts).
 */
export function createSearchMiddleware(deps: PipelineDependencies = {}) {
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    next?: () => void,
  ): Promise<void> => {
    const pathname = (req.url ?? '').split('?')[0];

    if (pathname === '/api/search/health') {
      if (req.method !== 'GET') {
        sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET' });
        return;
      }
      const aiConfig = deps.aiConfig ?? loadAiConfig();
      const active = isAiProviderActive(aiConfig);
      sendJson(res, 200, {
        status: 'ok',
        service: 'santhosh.exe',
        mode: active ? 'ai' : 'deterministic',
        providerConfigured: active,
      });
      return;
    }

    if (pathname !== '/api/search') {
      if (next) next();
      else sendJson(res, 404, { error: 'Not found.' });
      return;
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method not allowed. Use POST.' }, { Allow: 'POST' });
      return;
    }

    const contentType = req.headers['content-type'] ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      sendJson(res, 415, { error: 'Unsupported Media Type. Expected application/json.' });
      return;
    }

    const parsed = await readJsonBody(req);
    if (!parsed.ok) {
      sendJson(res, parsed.status, { error: parsed.error });
      return;
    }

    try {
      const outcome = await runSearchPipeline(parsed.value, getClientKey(req), deps);
      if ('answer' in outcome.body) {
        // Source notes and retrieval IDs are internal. Send only the fields rendered by the site.
        const { query, classification, allowed, answer, scopeNote, unavailable, showResume,
          resumeUrl, projects, skills, links, sections, relatedQueries } = outcome.body;
        sendJson(res, outcome.status, {
          query, classification, allowed, answer, scopeNote, unavailable, showResume,
          resumeUrl, skills, links, sections, relatedQueries,
          projects: projects.map(({ id, title, githubUrl, liveUrl, sectionAnchor }) =>
            ({ id, title, githubUrl, liveUrl, sectionAnchor })),
        }, outcome.headers);
      } else {
        sendJson(res, outcome.status, outcome.body, outcome.headers);
      }
    } catch {
      // Never expose raw internal error messages or stack traces to visitors
      sendJson(res, 500, {
        error: 'Search service encountered a temporary error. Please try again shortly.',
      });
    }
  };
}
