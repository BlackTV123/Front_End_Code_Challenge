import { fileURLToPath } from 'node:url'
import express from 'express'
import { createAuthApi } from './auth.mjs'

const port = Number(process.env.PORT ?? 4173)
const host = process.env.HOST ?? '127.0.0.1'
const origin = new URL(process.env.APP_ORIGIN ?? `http://127.0.0.1:${port}`)
const proxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 0)
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const index = fileURLToPath(new URL('../dist/index.html', import.meta.url))

if (!Number.isSafeInteger(proxyHops) || proxyHops < 0) throw new Error('Invalid TRUST_PROXY_HOPS value.')
if (origin.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)) {
  throw new Error('APP_ORIGIN must use HTTPS for a public hostname.')
}

const app = express()
const { api } = createAuthApi({ origin: origin.origin, databasePath: process.env.KHAOJAI_DB_PATH, proxyHops })
app.disable('x-powered-by')
app.use((_request, response, next) => {
  response.set({
    'Content-Security-Policy': "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  })
  if (origin.protocol === 'https:') response.set('Strict-Transport-Security', 'max-age=31536000')
  next()
})

app.use('/api', api)
app.use('/assets', express.static(`${dist}assets`, { maxAge: '1y', immutable: true }))
app.use(express.static(dist, { index: false }))
app.get(['/', '/login', '/register', '/account'], (_request, response) => response.sendFile(index))
app.get('/{*path}', (_request, response) => response.status(404).sendFile(index))

app.listen(port, host, () => console.log(`Khaojai IT listening at ${origin.origin}`))
