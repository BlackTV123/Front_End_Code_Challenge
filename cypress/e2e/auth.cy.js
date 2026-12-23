const password = 'Cypress test passphrase 42'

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
    cy.contains('a', 'Create an account').click()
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
})
