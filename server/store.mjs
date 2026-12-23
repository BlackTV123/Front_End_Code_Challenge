import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { promisify } from 'node:util'

export const sessionLifetime = 8 * 60 * 60 * 1000

const deriveKey = promisify(scrypt)
const scryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 48 * 1024 * 1024 }
const dummySalt = randomBytes(16)
const dummyHash = randomBytes(32)

// The session token is already random. Its digest keeps raw tokens out of SQLite.
const digestToken = (token) => createHash('sha256').update(token).digest('hex')

async function hashPassword(password) {
  const salt = randomBytes(16)
  const hash = await deriveKey(password, salt, 32, scryptOptions)
  return { salt, hash }
}

export function openStore(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true })
  const database = new DatabaseSync(filename)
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
      expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS sessions_expires_at ON sessions(expires_at);
  `)

  const insertUser = database.prepare(`
    INSERT INTO users (id, name, email, salt, password_hash) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(email) DO NOTHING
  `)
  const findAccount = database.prepare('SELECT * FROM users WHERE email = ?')
  const insertSession = database.prepare('INSERT INTO sessions VALUES (?, ?, ?)')
  const deleteSession = database.prepare('DELETE FROM sessions WHERE token_hash = ?')
  const deleteExpired = database.prepare('DELETE FROM sessions WHERE expires_at <= ?')
  const findSessionUser = database.prepare(`
    SELECT users.id, users.name, users.email
    FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `)

  function createSession(userId, previousToken) {
    const now = Date.now()
    const token = randomBytes(32).toString('base64url')
    deleteExpired.run(now)
    insertSession.run(digestToken(token), userId, now + sessionLifetime)
    if (previousToken) deleteSession.run(digestToken(previousToken))
    return token
  }

  function transaction(work) {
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

  return {
    async register({ name, email, password }, previousToken) {
      const { salt, hash } = await hashPassword(password)
      const user = { id: randomUUID(), name, email }
      return transaction(() => {
        if (!insertUser.run(user.id, name, email, salt, hash).changes) return null
        return { user, token: createSession(user.id, previousToken) }
      })
    },
    async login({ email, password }, previousToken) {
      const record = findAccount.get(email)
      // Perform the same amount of password hashing for unknown email addresses.
      const submittedHash = await deriveKey(password, record?.salt ?? dummySalt, 32, scryptOptions)
      if (!timingSafeEqual(submittedHash, record?.password_hash ?? dummyHash) || !record) return null

      const user = { id: record.id, name: record.name, email: record.email }
      return { user, token: transaction(() => createSession(user.id, previousToken)) }
    },
    getUser(token) {
      return token ? (findSessionUser.get(digestToken(token), Date.now()) ?? null) : null
    },
    logout(token) {
      if (token) deleteSession.run(digestToken(token))
    },
    close() {
      database.close()
    },
  }
}
