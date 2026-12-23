const testPassword = 'Cypress test passphrase 42'

afterEach(function () {
  if (this.currentTest.state === 'passed') {
    cy.screenshot(this.currentTest.title)
  }
})

function makeAccount() {
  return {
    name: 'Alex Morgan',
    email: `alex-${crypto.randomUUID()}@example.test`,
    password: testPassword,
  }
}

function registerViaApi() {
  const account = makeAccount()
  cy.request({
    method: 'POST',
    url: '/api/auth/register',
    headers: { Origin: Cypress.config('baseUrl') },
    body: account,
  }).its('status').should('eq', 201)
  cy.clearCookies()
  return account
}

function submitLogin(email, password = testPassword) {
  cy.get('#email').clear().type(email)
  cy.get('#password').clear().type(password, { log: false })
  cy.contains('button', 'Sign in').click()
}

function signInNewUser() {
  const account = registerViaApi()
  cy.visit('/login')
  submitLogin(account.email)
  cy.location('pathname').should('eq', '/account')
  return account
}

function expectGuestSession() {
  cy.request({ url: '/api/auth/session', failOnStatusCode: false })
    .its('status')
    .should('eq', 401)
}

describe('Account authentication', () => {
  it('validates registration on mobile and signs in the new account', () => {
    cy.viewport(390, 844)
    const account = makeAccount()

    cy.visit('/')
    cy.contains('h1', 'AI built around the way you work.').should('be.visible')
    cy.get('.home-hero-media img')
      .should('be.visible')
      .and('have.attr', 'alt', 'KaoJai.ai robot mascot waving')
    cy.get('.home-hero-media img').its('0.naturalWidth').should('be.greaterThan', 0)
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
    cy.get('#password').clear().type(account.password, { log: false })
    cy.get('#confirmation').clear().type(account.password, { log: false })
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
    const predictablePassword = '123456789012345'
    cy.get('#password').type(predictablePassword, { log: false })
    cy.get('#confirmation').type(predictablePassword, { log: false })
    cy.contains('button', 'Create account').click()
    cy.get('#password-error').should('contain.text', 'easy to guess')
    cy.getCookie('khaojai_session').should('be.null')
    cy.location('pathname').should('eq', '/register')
  })

  it('shows a generic error for invalid credentials and signs in with valid credentials', () => {
    const account = registerViaApi()

    cy.visit('/login')
    submitLogin(account.email, 'wrong password')
    cy.get('[role="alert"]').should('contain.text', 'Email or password is incorrect.')
    cy.location('pathname').should('eq', '/login')
    submitLogin(account.email.toUpperCase())
    cy.location('pathname').should('eq', '/account')
    cy.getCookie('khaojai_session').should('have.property', 'httpOnly', true)
    cy.reload()
    cy.contains('h1', 'Welcome, Alex.').should('be.visible')
  })

  it('redirects guests from the account and redirects authenticated users away from auth forms', () => {
    const account = registerViaApi()

    expectGuestSession()
    cy.visit('/account')
    cy.location('pathname').should('eq', '/login')
    cy.contains('h1', 'Welcome back').should('be.visible')
    submitLogin(account.email)
    cy.location('pathname').should('eq', '/account')
    cy.visit('/register')
    cy.location('pathname').should('eq', '/account')
    cy.visit('/login')
    cy.location('pathname').should('eq', '/account')
  })

  it('clears the session on sign-out and protects the account after refresh', () => {
    signInNewUser()
    cy.contains('button', 'Sign out').click()
    cy.location('pathname').should('eq', '/login')
    cy.getCookie('khaojai_session').should('be.null')
    cy.visit('/account')
    cy.location('pathname').should('eq', '/login')
    expectGuestSession()
  })

  it('clears the profile when another tab reports a session change after logout', () => {
    const account = signInNewUser()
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
    signInNewUser()
    cy.get('a[aria-label="KaoJai.ai home"]').click()
    cy.location('pathname').should('eq', '/')
    cy.contains('header a', 'Profile').should('be.visible')
    cy.contains('header button', 'Sign out').click()
    cy.location('pathname').should('eq', '/login')
    cy.getCookie('khaojai_session').should('be.null')
    cy.get('header nav').should('not.exist')
  })
})

function checkPasswordToggle(field) {
  const toggle = `button[aria-controls="${field}"] svg`
  cy.get(toggle).click()
  cy.get(`#${field}`).should('have.attr', 'type', 'text')
  expectCurtainOpen(true)

  cy.get(toggle).click()
  cy.get(`#${field}`).should('have.attr', 'type', 'password')
  expectCurtainOpen(true)
}

function movePointerFromCenter(offset) {
  cy.window().then((window) => {
    const center = window.document.documentElement.clientWidth / 2
    const event = new window.PointerEvent('pointermove', { pointerType: 'mouse', clientX: center + offset })
    window.dispatchEvent(event)
  })
}

function expectCurtainOpen(open) {
  cy.get('.auth-layout').should('have.attr', 'data-curtain-open', String(open))
}

describe('Desktop authentication curtain', () => {
  const expandedFormWidth = 480
  const beyondFormEdge = expandedFormWidth / 2 + 41

  it('keeps sign-in centered through password toggles and outside clicks until navigation', () => {
    cy.viewport(1440, 900)
    cy.visit('/login')
    cy.contains('h1', 'Welcome back').should('be.visible')
    cy.contains('About Khaojai IT').should('not.exist')
    movePointerFromCenter(-1)
    expectCurtainOpen(false)
    cy.get('#email').click()
    expectCurtainOpen(true)

    cy.get('.auth-form').should(([form]) => {
      const { left, width } = form.getBoundingClientRect()
      const center = form.ownerDocument.documentElement.clientWidth / 2
      expect(width).to.be.closeTo(expandedFormWidth, 1)
      expect(left + width / 2).to.be.closeTo(center, 1)
    })

    movePointerFromCenter(beyondFormEdge)
    expectCurtainOpen(true)
    cy.window().then((window) => {
      const event = new window.PointerEvent('pointerleave', { pointerType: 'mouse' })
      window.document.documentElement.dispatchEvent(event)
    })
    expectCurtainOpen(true)
    cy.get('.auth-layout').click('right')
    expectCurtainOpen(true)
    checkPasswordToggle('password')
    cy.contains('button', 'Show image').should('not.exist')
    cy.contains('nav a', 'Create an account').click()
    cy.location('pathname').should('eq', '/register')
    expectCurtainOpen(false)
  })

  it('opens on typing and keeps registration centered through both password toggles and resizing', () => {
    cy.viewport(1440, 900)
    cy.visit('/register')
    cy.get('#name').focus()
    expectCurtainOpen(false)
    cy.get('#name').type('Alex')
    expectCurtainOpen(true)
    checkPasswordToggle('password')
    checkPasswordToggle('confirmation')
    cy.get('footer').click()
    cy.viewport(900, 900)
    cy.get('.auth-art').should('not.be.visible')
    cy.viewport(1440, 900)
    expectCurtainOpen(true)
    cy.contains('nav a', 'Sign in').click()
    cy.location('pathname').should('eq', '/login')
    expectCurtainOpen(false)
  })
})
