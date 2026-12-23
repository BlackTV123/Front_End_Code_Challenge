import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isWeakPassword } from './passwordPolicy.mjs'
import { idleTimeout, openStore, sessionLifetime } from './store.mjs'

const account = {
  name: 'Test User',
  email: 'account@example.test',
  password: 'Cypress test passphrase 42',
}

async function createSession(t) {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  const store = openStore(':memory:')
  t.after(() => store.close())
  const { token } = await store.register(account)
  return { store, token }
}

test('registration rejects predictable passwords even when they meet the minimum length', () => {
  assert.equal(isWeakPassword('123456789012345'), true)
  assert.equal(isWeakPassword('a'.repeat(128)), true)
  assert.equal(isWeakPassword(account.password), false)
})

test('checking the deadline does not renew an idle session', async t => {
  const { store, token } = await createSession(t)
  t.mock.timers.tick(idleTimeout - 1)
  assert.equal(store.getSession(token, { touch: false }).remainingMs, 1)
  t.mock.timers.tick(1)
  assert.equal(store.getSession(token), null)
})

test('activity renews the idle window but cannot extend the absolute deadline', async t => {
  const { store, token } = await createSession(t)
  const interval = idleTimeout / 2
  for (let elapsed = interval; elapsed < sessionLifetime; elapsed += interval) {
    t.mock.timers.tick(interval)
    const { remainingMs } = store.getSession(token)
    assert.equal(remainingMs, Math.min(idleTimeout, sessionLifetime - elapsed))
  }
  t.mock.timers.tick(interval)
  assert.equal(store.getSession(token), null)
})

test('sign-in replaces the old session and logout revokes the replacement', async t => {
  const { store, token } = await createSession(t)
  const replacement = await store.login(account, token)
  assert.equal(store.getSession(token), null)
  assert.deepEqual(store.getSession(replacement.token).user, replacement.user)
  store.logout(replacement.token)
  assert.equal(store.getSession(replacement.token), null)
})
