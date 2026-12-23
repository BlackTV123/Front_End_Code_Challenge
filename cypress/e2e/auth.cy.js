const password = 'Cypress test passphrase 42'

afterEach(function () {
  if (this.currentTest.state === 'passed') {
    cy.screenshot(this.currentTest.title)
  }
})

function makeAccount() {
  return { name: 'Alex Morgan', email: `alex-${crypto.randomUUID()}@example.test`, password }
}

function seedAccount(account) {
  cy.request({
    method: 'POST',
    url: '/api/auth/register',
    headers: { Origin: Cypress.config('baseUrl') },
    body: account,
  }).its('status').should('eq', 201)
  cy.clearCookies()
}

function fillLogin(email, enteredPassword = password) {
  cy.get('#email').clear().type(email)
  cy.get('#password').clear().type(enteredPassword)
  cy.contains('button', 'Sign in').click()
}

describe('Account authentication', () => {
  it('validates registration on mobile and signs in the new account', () => {
    cy.viewport(390, 844)
    const account = makeAccount()

    cy.visit('/')
    cy.contains('h1', 'AI built around the way you work.').should('be.visible')
    cy.get('img[alt="KaoJai.ai robot mascot waving"]').should('be.visible')
    cy.contains('main a', 'Create an account').should('have.attr', 'href', '/register')
    cy.contains('nav a', 'Sign in').should('have.attr', 'href', '/login')
    cy.contains('nav a', 'Start for free').should('be.visible').click()
    cy.location('pathname').should('eq', '/register')
    cy.contains('button', 'Create account').click()
    cy.get('#name-error').should('contain.text', 'Enter your full name.')
    cy.get('#email-error').should('contain.text', 'Enter your email address.')
    cy.get('#name').should('be.focused')

    cy.get('#name').type(account.name)
    cy.get('#email').type(account.email)
    cy.get('#password').type('short')
    cy.get('#confirmation').type('mismatch')
    cy.contains('button', 'Create account').click()
    cy.get('#password-error').should('contain.text', 'Use at least 15 characters.')
    cy.get('#confirmation-error').should('contain.text', 'Passwords do not match.')
    cy.get('button[aria-label="Show password"]').click()
    cy.get('#password').should('have.attr', 'type', 'text')
    cy.get('button[aria-label="Hide password"]').click()
    cy.get('#password').should('have.attr', 'type', 'password')

    cy.document().then(({ documentElement }) => {
      expect(documentElement.scrollWidth).to.equal(documentElement.clientWidth)
    })
    cy.get('#password').clear().type(password)
    cy.get('#confirmation').clear().type(password)
    cy.contains('button', 'Create account').click()
    cy.location('pathname').should('eq', '/account')
    cy.contains('h1', 'Welcome, Alex.').should('be.visible')
    cy.contains('dd', account.email).should('be.visible')

    cy.get('a[aria-label="KaoJai.ai home"]').click()
    cy.location('pathname').should('eq', '/')
    cy.contains('a', 'Open your account').should('have.attr', 'href', '/account')
    cy.get('header a[aria-label="Profile"]').should('be.visible').click()
    cy.location('pathname').should('eq', '/account')
    cy.get('header a[aria-label="Profile"]').should('have.attr', 'aria-current', 'page')
    cy.contains('header button', 'Sign out').should('be.visible')
  })

  it('rejects an easy-to-guess password on the server without creating a session', () => {
    const account = makeAccount()
    cy.visit('/register')
    cy.get('#name').type(account.name)
    cy.get('#email').type(account.email)
    cy.get('#password').type('123456789012345')
    cy.get('#confirmation').type('123456789012345')
    cy.contains('button', 'Create account').click()
    cy.get('#password-error').should('contain.text', 'easy to guess')
    cy.getCookie('khaojai_session').should('be.null')
    cy.location('pathname').should('eq', '/register')
  })

  it('shows a generic error for invalid credentials and signs in with valid credentials', () => {
    const account = makeAccount()
    seedAccount(account)

    cy.visit('/login')
    fillLogin(account.email, 'wrong password')
    cy.get('[role="alert"]').should('contain.text', 'Email or password is incorrect.')
    cy.location('pathname').should('eq', '/login')
    fillLogin(account.email.toUpperCase())
    cy.location('pathname').should('eq', '/account')
    cy.getCookie('khaojai_session').should('have.property', 'httpOnly', true)
    cy.reload()
    cy.contains('h1', 'Welcome, Alex.').should('be.visible')
  })

  it('redirects guests from the account and redirects authenticated users away from auth forms', () => {
    const account = makeAccount()
    seedAccount(account)

    cy.request({ url: '/api/auth/session', failOnStatusCode: false }).its('status').should('eq', 401)
    cy.visit('/account')
    cy.location('pathname').should('eq', '/login')
    cy.contains('h1', 'Welcome back').should('be.visible')
    fillLogin(account.email)
    cy.location('pathname').should('eq', '/account')
    cy.visit('/register')
    cy.location('pathname').should('eq', '/account')
    cy.visit('/login')
    cy.location('pathname').should('eq', '/account')
  })

  it('clears the session on sign-out and protects the account after refresh', () => {
    const account = makeAccount()
    seedAccount(account)

    cy.visit('/login')
    fillLogin(account.email)
    cy.location('pathname').should('eq', '/account')
    cy.contains('button', 'Sign out').click()
    cy.location('pathname').should('eq', '/login')
    cy.getCookie('khaojai_session').should('be.null')
    cy.visit('/account')
    cy.location('pathname').should('eq', '/login')
    cy.request({ url: '/api/auth/session', failOnStatusCode: false }).its('status').should('eq', 401)
  })

  it('clears the profile when another tab reports a session change after logout', () => {
    const account = makeAccount()
    seedAccount(account)
    cy.visit('/login')
    fillLogin(account.email)
    cy.contains('dd', account.email).should('be.visible')
    cy.request({
      method: 'POST',
      url: '/api/auth/logout',
      headers: { Origin: Cypress.config('baseUrl') },
      body: {},
    }).its('status').should('eq', 204)
    cy.window().then((win) => {
      const channel = new win.BroadcastChannel('khaojai-auth')
      channel.postMessage('changed')
      channel.close()
    })
    cy.location('pathname').should('eq', '/login')
    cy.get('.profile-card').should('not.exist')
  })

  it('lets a signed-in user sign out directly from the home header', () => {
    const account = makeAccount()
    seedAccount(account)
    cy.visit('/login')
    fillLogin(account.email)
    cy.location('pathname').should('eq', '/account')
    cy.get('a[aria-label="KaoJai.ai home"]').click()
    cy.location('pathname').should('eq', '/')
    cy.contains('header a', 'Profile').should('be.visible')
    cy.contains('header button', 'Sign out').click()
    cy.location('pathname').should('eq', '/login')
    cy.getCookie('khaojai_session').should('be.null')
    cy.get('header nav').should('not.exist')
  })
})

describe('Desktop authentication curtain', () => {
  function movePointer(offset) {
    cy.window().then((window) => {
      const center = window.document.documentElement.clientWidth / 2
      window.dispatchEvent(new window.PointerEvent('pointermove', { pointerType: 'mouse', clientX: center + offset }))
    })
  }

  function expectOpen(open) {
    cy.get('.auth-layout').should('have.attr', 'data-curtain-open', String(open))
  }

  it('keeps sign-in centered through password toggles and outside clicks until navigation', () => {
    cy.viewport(1440, 900)
    cy.visit('/login')
    cy.contains('h1', 'Welcome back').should('be.visible')
    cy.contains('About Khaojai IT').should('not.exist')
    movePointer(-1)
    expectOpen(false)
    cy.get('#email').click()
    expectOpen(true)

    cy.get('.auth-form').should(([form]) => {
      const { left, width } = form.getBoundingClientRect()
      const center = form.ownerDocument.documentElement.clientWidth / 2
      expect(width).to.be.closeTo(480, 1)
      expect(left + width / 2).to.be.closeTo(center, 1)
    })

    movePointer(281)
    expectOpen(true)
    cy.window().then((window) => {
      window.document.documentElement.dispatchEvent(new window.PointerEvent('pointerleave', { pointerType: 'mouse' }))
    })
    expectOpen(true)
    cy.get('.auth-layout').click('right')
    expectOpen(true)
    cy.get('.password-toggle svg').click()
    cy.get('#password').should('have.attr', 'type', 'text')
    expectOpen(true)
    cy.get('.password-toggle svg').click()
    cy.get('#password').should('have.attr', 'type', 'password')
    expectOpen(true)
    cy.contains('button', 'Show image').should('not.exist')
    cy.contains('nav a', 'Create an account').click()
    cy.location('pathname').should('eq', '/register')
    expectOpen(false)
  })

  it('opens on typing and keeps registration centered through both password toggles and resizing', () => {
    cy.viewport(1440, 900)
    cy.visit('/register')
    cy.get('#name').focus()
    expectOpen(false)
    cy.get('#name').type('Alex')
    expectOpen(true)
    for (const field of ['password', 'confirmation']) {
      const toggle = `button[aria-controls="${field}"] svg`
      cy.get(toggle).click()
      cy.get(`#${field}`).should('have.attr', 'type', 'text')
      expectOpen(true)
      cy.get(toggle).click()
      cy.get(`#${field}`).should('have.attr', 'type', 'password')
      expectOpen(true)
    }
    cy.get('footer').click()
    cy.viewport(900, 900)
    cy.get('.auth-art').should('not.be.visible')
    cy.viewport(1440, 900)
    expectOpen(true)
    cy.contains('nav a', 'Sign in').click()
    cy.location('pathname').should('eq', '/login')
    expectOpen(false)
  })
})
