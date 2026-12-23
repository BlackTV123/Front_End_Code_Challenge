import { resolve } from 'node:path'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { validateCredentials } from '../shared/auth.ts'
import { isWeakPassword } from './passwordPolicy.mjs'
import { openStore, sessionLifetime } from './store.mjs'

function limitRequests(limit, keyGenerator) {
  return rateLimit({
    windowMs: 5 * 60 * 1000,
    limit,
    keyGenerator,
    skipSuccessfulRequests: Boolean(keyGenerator),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler(request, response) {
      console.warn('Authentication rate limit reached', { ip: request.ip })
      response.status(429).json({ message: 'Too many attempts. Please try again in a few minutes.' })
    },
  })
}

function readCredentials(request, response, mode) {
  const body = request.body
  const values = {
    name: typeof body?.name === 'string' ? body.name.trim() : '',
    email: typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '',
    password: typeof body?.password === 'string' ? body.password : '',
  }
  const fields = validateCredentials(values, mode)
  if (Object.keys(fields).length) {
    response.status(400).json({ message: 'Check the highlighted fields.', fields })
    return null
  }
  return values
}

export function createAuthApi({
  origin,
  databasePath = resolve('.data/accounts.sqlite'),
  proxyHops = 0,
  allowedOrigins = [origin],
  registrationLimit = 30,
}) {
  const api = express()
  const store = openStore(databasePath)
  const secure = new URL(origin).protocol === 'https:'
  const cookieName = secure ? '__Host-khaojai_session' : 'khaojai_session'
  const cookieOptions = { httpOnly: true, sameSite: 'lax', secure, path: '/' }

  api.disable('x-powered-by')
  api.set('trust proxy', proxyHops)
  api.use((request, response, next) => {
    response.set('Cache-Control', 'no-store')
    if (request.method === 'POST' && !allowedOrigins.includes(request.get('origin'))) {
      response.status(403).json({ message: 'This request must come from the app.' })
      return
    }
    if (request.method === 'POST' && !request.is('application/json')) {
      response.status(415).json({ message: 'Send the request as JSON.' })
      return
    }
    next()
  })
  api.use(express.json({ limit: '8kb' }))

  function readToken(request) {
    const cookie = request.headers.cookie?.split(/;\s*/).find((part) => part.startsWith(`${cookieName}=`))
    const token = cookie?.slice(cookieName.length + 1)
    return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : undefined
  }

  function sendSession(response, status, { user, token, remainingMs }) {
    response.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionLifetime })
    response.status(status).json({ user, remainingMs })
  }

  api.post('/auth/register', limitRequests(registrationLimit), async (request, response) => {
    const values = readCredentials(request, response, 'register')
    if (!values) return
    if (isWeakPassword(values.password)) {
      response.status(400).json({
        message: 'Choose a stronger password.',
        fields: { password: 'This password is easy to guess. Try several unrelated words.' },
      })
      return
    }

    const session = await store.register(values, readToken(request))
    if (!session) {
      response.status(409).json({ message: 'Could not create your account. Check your details or try signing in.' })
      return
    }
    sendSession(response, 201, session)
  })

  const limitLoginByAccount = limitRequests(10, (_request, response) => response.locals.credentials.email)
  api.post('/auth/login', limitRequests(40), (request, response, next) => {
    const values = readCredentials(request, response, 'login')
    if (!values) return
    response.locals.credentials = values
    next()
  }, limitLoginByAccount, async (request, response) => {
    const session = await store.login(response.locals.credentials, readToken(request))
    if (!session) {
      console.warn('Sign-in failed', { ip: request.ip })
      response.status(401).json({ message: 'Email or password is incorrect.' })
      return
    }
    sendSession(response, 200, session)
  })

  api.get('/auth/session', (request, response) => {
    const session = store.getSession(readToken(request), { touch: request.query.checkOnly !== '1' })
    if (!session) {
      response.status(401).json({ message: 'Sign in to continue.' })
      return
    }
    response.json(session)
  })

  api.post('/auth/logout', (request, response) => {
    store.logout(readToken(request))
    response.clearCookie(cookieName, cookieOptions)
    response.status(204).end()
  })

  api.use((_request, response) => response.status(404).json({ message: 'This endpoint could not be found.' }))
  api.use((error, _request, response, _next) => {
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
      response.status(error.status).json({ message: 'The request could not be read.' })
      return
    }
    console.error('Authentication service error', error.code ?? error.name)
    response.status(500).json({ message: 'Something went wrong. Please try again.' })
  })

  return { api, close: store.close }
}
