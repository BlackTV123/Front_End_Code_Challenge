import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { createAuthApi } from './server/auth.mjs'

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: 'khaojai-auth-api',
      configureServer(server) {
        const port = server.config.server.port
        const origin = `http://127.0.0.1:${port}`
        const isE2E = mode === 'e2e'
        const isLocalE2E = isE2E && server.config.server.host === '127.0.0.1'
        const { api, close } = createAuthApi({
          origin,
          allowedOrigins: [origin, `http://localhost:${port}`],
          databasePath: isE2E ? ':memory:' : process.env.KHAOJAI_DB_PATH,
          registrationLimit: isLocalE2E ? 30 : undefined,
        })
        server.middlewares.use('/api', api)
        server.httpServer?.once('close', close)
      },
    },
  ],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
}))
