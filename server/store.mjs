import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { promisify } from 'node:util'

const minuteMs = 60_000
export const sessionLifetime = 8 * 60 * minuteMs
export const idleTimeout = 30 * minuteMs

const deriveKey = promisify(scrypt)
const scryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 48 * 1024 * 1024 }
const saltBytes = 16
const hashBytes = 32
const sessionTokenBytes = 32
const dummySalt = randomBytes(saltBytes)
const dummyHash = randomBytes(hashBytes)

// The session token is already random. Its digest keeps raw tokens out of SQLite.
const digestToken = (token) => createHash('sha256').update(token).digest('hex')

async function hashPassword(password) {
  const salt = randomBytes(saltBytes)
  const hash = await deriveKey(password, salt, hashBytes, scryptOptions)
  return { salt, hash }
}

async function passwordMatches(password, account) {
  // Do the same hashing work even when the email address is unknown.
  const salt = account?.salt ?? dummySalt
  const expectedHash = account?.password_hash ?? dummyHash
  const actualHash = await deriveKey(password, salt, hashBytes, scryptOptions)
  return timingSafeEqual(actualHash, expectedHash) && Boolean(account)
}

function transaction(database, work) {
  database.exec('BEGIN IMMEDIATE')
  try {
    const result = work()
    database.exec('COMMIT')
    return result
  } catch (error) {
    database.exec('ROLLBACK')
    throw error
  }
}

function initializeDatabase(database) {
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      salt BLOB NOT NULL,
      password_hash BLOB NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS sessions_expires_at ON sessions(expires_at);
  `)

  // Older sessions only recorded their absolute expiry. Infer their creation time.
  const columns = database.prepare('PRAGMA table_info(sessions)').all()
  if (!columns.some(column => column.name === 'last_seen_at')) {
    transaction(database, () => {
      database.exec('ALTER TABLE sessions ADD COLUMN last_seen_at INTEGER NOT NULL DEFAULT 0')
      database.prepare('UPDATE sessions SET last_seen_at = expires_at - ?').run(sessionLifetime)
    })
  }
}

export function openStore(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true })
  const database = new DatabaseSync(filename)
  initializeDatabase(database)

  const insertUser = database.prepare(`
    INSERT INTO users (id, name, email, salt, password_hash) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(email) DO NOTHING
  `)
  const findAccount = database.prepare(`
    SELECT id, name, email, salt, password_hash
    FROM users WHERE email = ?
  `)
  const insertSession = database.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at, last_seen_at) VALUES (?, ?, ?, ?)
  `)
  const deleteSession = database.prepare('DELETE FROM sessions WHERE token_hash = ?')
  const deleteExpiredSessions = database.prepare(`
    DELETE FROM sessions WHERE expires_at <= ? OR last_seen_at <= ?
  `)
  const touchSession = database.prepare('UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?')
  const findSessionUser = database.prepare(`
    SELECT users.id, users.name, users.email,
           sessions.expires_at AS expiresAt, sessions.last_seen_at AS lastSeenAt
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ?
      AND sessions.expires_at > ?
      AND sessions.last_seen_at > ?
  `)

  function createSession(user, previousToken) {
    const now = Date.now()
    const token = randomBytes(sessionTokenBytes).toString('base64url')
    deleteExpiredSessions.run(now, now - idleTimeout)
    insertSession.run(digestToken(token), user.id, now + sessionLifetime, now)
    if (previousToken) deleteSession.run(digestToken(previousToken))
    return { user, token, remainingMs: idleTimeout }
  }

  async function register({ name, email, password }, previousToken) {
    const { salt, hash } = await hashPassword(password)
    const user = { id: randomUUID(), name, email }

    return transaction(database, () => {
      const { changes } = insertUser.run(user.id, name, email, salt, hash)
      if (changes === 0) return null
      return createSession(user, previousToken)
    })
  }

  async function login({ email, password }, previousToken) {
    const account = findAccount.get(email)
    const matches = await passwordMatches(password, account)
    if (!matches) return null

    const user = { id: account.id, name: account.name, email: account.email }
    return transaction(database, () => createSession(user, previousToken))
  }

  function getSession(token, { touch = true } = {}) {
    if (!token) return null

    const digest = digestToken(token)
    const now = Date.now()
    const record = findSessionUser.get(digest, now, now - idleTimeout)
    if (!record) return null

    if (touch) touchSession.run(now, digest)
    const { id, name, email, expiresAt, lastSeenAt } = record
    const idleDeadline = (touch ? now : lastSeenAt) + idleTimeout
    const remainingMs = Math.min(expiresAt, idleDeadline) - now
    return { user: { id, name, email }, remainingMs }
  }

  function logout(token) {
    if (token) deleteSession.run(digestToken(token))
  }

  return { register, login, getSession, logout, close: () => database.close() }
}
