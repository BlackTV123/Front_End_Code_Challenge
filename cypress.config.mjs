import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: {
    baseUrl: 'http://127.0.0.1:4174',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: false,
    video: true,
  },
  viewportWidth: 1440,
  viewportHeight: 900,
})
