import { resolve } from 'node:path'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { validateCredentials } from '../shared/auth.ts'
import { isWeakPassword } from './passwordPolicy.mjs'
import { openStore, sessionLifetime } from './store.mjs'

const rateLimitWindowMs = 5 * 60_000
const loginLimitPerIp = 40
const failedLoginLimitPerAccount = 10
const sessionTokenPattern = /^[A-Za-z0-9_-]{43}$/

function limitRequests(limit, { keyGenerator, skipSuccessfulRequests = false } = {}) {
  return rateLimit({
    windowMs: rateLimitWindowMs,
    limit,
    keyGenerator,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler(request, response) {
      console.warn('Authentication rate limit reached', { ip: request.ip })
      response.status(429).json({ message: 'Too many attempts. Please try again in a few minutes.' })
    },
  })
}

function readString(value) {
  return typeof value === 'string' ? value : ''
}

function validateRequest(mode) {
  return (request, response, next) => {
    const body = request.body
    const credentials = {
      name: readString(body?.name).trim(),
      email: readString(body?.email).trim().toLowerCase(),
      password: readString(body?.password),
    }

    const fields = validateCredentials(credentials, mode)
    if (Object.keys(fields).length > 0) {
      response.status(400).json({ message: 'Check the highlighted fields.', fields })
      return
    }

    response.locals.credentials = credentials
    next()
  }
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
    if (request.method !== 'POST') return next()

    if (!allowedOrigins.includes(request.get('origin'))) {
      response.status(403).json({ message: 'This request must come from the app.' })
      return
    }
    if (!request.is('application/json')) {
      response.status(415).json({ message: 'Send the request as JSON.' })
      return
    }
    next()
  })
  api.use(express.json({ limit: '8kb' }))

  function readToken(request) {
    const prefix = `${cookieName}=`
    const cookies = request.headers.cookie?.split(/;\s*/) ?? []
    const cookie = cookies.find(part => part.startsWith(prefix))
    const token = cookie?.slice(prefix.length)
    return token && sessionTokenPattern.test(token) ? token : undefined
  }

  function sendSession(response, status, { user, token, remainingMs }) {
    response.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionLifetime })
    response.status(status).json({ user, remainingMs })
  }

  async function register(request, response) {
    const { credentials } = response.locals
    if (isWeakPassword(credentials.password)) {
      response.status(400).json({
        message: 'Choose a stronger password.',
        fields: { password: 'This password is easy to guess. Try several unrelated words.' },
      })
      return
    }

    const session = await store.register(credentials, readToken(request))
    if (!session) {
      response.status(409).json({
        message: 'Could not create your account. Check your details or try signing in.',
      })
      return
    }
    sendSession(response, 201, session)
  }

  async function login(request, response) {
    const session = await store.login(response.locals.credentials, readToken(request))
    if (!session) {
      console.warn('Sign-in failed', { ip: request.ip })
      response.status(401).json({ message: 'Email or password is incorrect.' })
      return
    }
    sendSession(response, 200, session)
  }

  const limitLoginByAccount = limitRequests(failedLoginLimitPerAccount, {
    keyGenerator: (_request, response) => response.locals.credentials.email,
    skipSuccessfulRequests: true,
  })

  api.post('/auth/register', limitRequests(registrationLimit), validateRequest('register'), register)
  api.post(
    '/auth/login',
    limitRequests(loginLimitPerIp),
    validateRequest('login'),
    limitLoginByAccount,
    login,
  )

  api.get('/auth/session', (request, response) => {
    const renewIdleTimeout = request.query.checkOnly !== '1'
    const session = store.getSession(readToken(request), { touch: renewIdleTimeout })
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
