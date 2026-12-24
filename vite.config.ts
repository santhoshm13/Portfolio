import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createSearchMiddleware } from './server/handler.ts'
import { loadLocalServerEnv } from './server/env.ts'

function santhoshSearchPlugin(): Plugin {
  loadLocalServerEnv()
  const middleware = createSearchMiddleware()
  return {
    name: 'santhosh-search-local-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void middleware(req, res, next)
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        void middleware(req, res, next)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), santhoshSearchPlugin()],
})
