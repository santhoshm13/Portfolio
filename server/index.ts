import { createServer } from 'node:http';
import { createSearchMiddleware } from './handler.ts';
import { isAiProviderActive, loadAiConfig } from './ai/provider.ts';
import { loadLocalServerEnv } from './env.ts';

loadLocalServerEnv();

const PORT = Number.parseInt(process.env.SANTHOSH_SEARCH_PORT ?? '3001', 10) || 3001;
const HOST = '127.0.0.1';
const middleware = createSearchMiddleware();

const server = createServer((req, res) => {
  void middleware(req, res);
});

server.listen(PORT, HOST, () => {
  const aiConfig = loadAiConfig();
  const mode = isAiProviderActive(aiConfig)
    ? `AI (${aiConfig.provider} / ${aiConfig.model})`
    : 'Deterministic local fallback (no external AI provider configured)';
  console.log(`santhosh.exe API listening locally at http://${HOST}:${PORT}`);
  console.log(`Mode: ${mode}`);
});
