# Khaojai IT Account Portal

A responsive React app for the Khaojai IT Front-End Code Challenge. Users can create an account, sign in, view a protected profile, and sign out. The app and API run locally with no external services or API keys.

## Tech stack

- **Frontend** — React, TypeScript, Vite, React Router, Context API, and CSS
- **Backend** — Express, Node.js SQLite, and zxcvbn-ts
- **Testing** — Node.js test runner and Cypress

## Features

- Registration and sign-in forms with inline validation and password visibility controls
- A protected profile at `/account` that redirects guests to `/login`
- Sessions that survive page refreshes and sign-out that syncs across browser tabs
- Responsive layouts with support for reduced motion

## Installation and setup

Use **Node.js 24.12 or newer** and npm.

```sh
git clone https://github.com/BlackTV123/Front_End_Code_Challenge.git
cd Front_End_Code_Challenge
npm ci
npm run dev
```

Open [the home page](http://127.0.0.1:5173/) and select **Start for free**. Register with a name, email address, and a password of 15–128 characters. Try a passphrase with several unrelated words. Registration signs you in immediately.

To check route protection, select **Sign out** and open [the profile page](http://127.0.0.1:5173/account). You should land on the sign-in page. Use the same credentials to sign back in.

Vite serves both the UI and API. SQLite creates `.data/accounts.sqlite` automatically. To try the production build locally, run `npm run build` followed by `npm start`, then open [port 4173](http://127.0.0.1:4173/).

## Testing

| Command | What it runs |
| --- | --- |
| `npm run lint` | ESLint |
| `npm test` | Four server tests covering password strength, session expiry, token rotation, and logout |
| `npm run test:e2e` | Nine Cypress tests in headless mode |
| `npm run test:e2e:headed` | The same tests in Chrome, with the browser left open for inspection |

### Cypress

Both E2E commands start a test server on **port 4174** with an in-memory database. Leave that port free before running either command. The suite covers registration, login, validation, protected routes, session persistence, sign-out, and form interactions on mobile and desktop.

To run individual tests, start `npm run dev:e2e` in one terminal and `npm run cypress:open` in another. Choose **E2E Testing**, select a browser, then open [auth.cy.js](cypress/e2e/auth.cy.js). If the Cypress binary is missing, run `npx cypress install`.

Each passing test saves a PNG in `cypress/screenshots/auth.cy.js/`. Headless runs also capture failures and record video in `cypress/videos/`. Copy any results you want to keep before the next run.

## Authentication and security

- The server checks new passwords against a local dictionary and rejects easy-to-guess choices. SQLite stores salted scrypt hashes and session token digests.
- The browser keeps the session token in an `HttpOnly`, `SameSite=Lax` cookie. Sessions expire after 30 minutes of inactivity or eight hours total. Signing out revokes the session.
- The API validates input, checks the origin of POST requests, and rate-limits sign-in and registration. Registration allows 30 requests per IP every five minutes.

**Deployment notes.** Set `APP_ORIGIN` to the public HTTPS origin to enable secure cookies and `KHAOJAI_DB_PATH` to a persistent SQLite file. Configure `TRUST_PROXY_HOPS` only behind a trusted proxy. Multiple server instances need shared rate-limit counters.

**Scope.** Duplicate registration returns HTTP 409, which can reveal whether an email is registered. Email verification, account recovery, and MFA are outside this challenge.

## Project structure

| Path | Purpose |
| --- | --- |
| [src/pages](src/pages) | Home, sign-in, registration, and profile screens |
| [src/components](src/components) | Shared layout, navigation, and form fields |
| [src/auth](src/auth) | Session state and API client |
| [shared/auth.ts](shared/auth.ts) | Types and validation shared by the client and server |
| [server](server) | Authentication API, password policy, database, and server tests |
| [cypress/e2e](cypress/e2e) | Browser tests |
