# Khaojai IT account portal

A responsive React application for the Khaojai IT front-end challenge. Register with your name, email, and a password to open your account. Sign out from the account page, then use the same credentials to sign back in.

## Stack

- React, TypeScript, Vite, and React Router
- Custom responsive CSS, Lucide icons, and locally bundled fonts
- Express 5 and SQLite via Node's built-in `node:sqlite` module
- Cypress for browser testing

## Local setup

Use Node.js **24.12 or newer** and npm.

```sh
npm ci
npm run dev
```

Open [the app on port 5173](http://127.0.0.1:5173). Create an account through `/register`. Vite serves both the frontend and the API during development. Accounts persist in `.data/accounts.sqlite`, which Git ignores.

To check lint and serve the production build locally, run these commands and open [port 4173](http://127.0.0.1:4173).

```sh
npm run lint
npm run build
npm start
```

## Cypress

```sh
npm run test:e2e
```

The command starts the app on port 4174 and runs Cypress headlessly. The tests cover registration, validation, sign-in, session persistence, authenticated and guest redirects, and sign-out. The loopback E2E server uses an in-memory database and skips request throttling so reruns can create accounts during the same server session. Development and production enforce request limits.

To watch the tests in Chrome, run `npm run test:e2e:headed` with Chrome installed. The browser stays open after the run. For the interactive Cypress launcher, use `npm run dev:e2e` in one terminal and `npm run cypress:open` in another. If npm skips the Cypress binary download, run `npx cypress install` first.

## How authentication works

- `/login` and `/register` redirect authenticated users to `/account`. Guests who open `/account` are sent to `/login`.
- The browser stores an opaque session token in an `HttpOnly`, `SameSite=Lax` cookie. The server validates it before returning profile details and expires it after eight hours. Sign-out revokes the session and clears the cookie.
- SQLite stores salted scrypt password hashes and session-token digests. The API validates fields, checks the request origin for state changes, and rate-limits sign-in and registration. [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)

The included server is scoped to the challenge. Duplicate registrations report an existing email so applicants can recover from a typo or switch to sign-in. A public identity service should verify email ownership, use a neutral registration response, check new passwords against a breached-password list, and provide recovery and MFA.

For an HTTPS deployment, set `APP_ORIGIN` to the public origin, point `KHAOJAI_DB_PATH` at a persistent writable SQLite file, and set `HOST` and `PORT` for the server listener. The server enables secure cookies when the origin uses HTTPS. If a trusted reverse proxy terminates HTTPS, set `TRUST_PROXY_HOPS` to the number of trusted hops and have the proxy replace client-supplied forwarding headers. The rate limiter uses per-process counters, so a multi-instance deployment needs a shared store.

## Project layout

- `src/auth` holds the session provider and typed API client.
- `src/components` and `src/pages` hold shared UI and route screens.
- `shared/auth.ts` holds validation and types used by React and Express.
- `server` holds the auth API, SQLite store, and built-app server.
- `cypress/e2e` holds the browser tests.

## Artwork

The sign-in photo was created with the built-in ImageGen tool and is bundled as `src/assets/courtyard.webp`.

> Create a portrait photographic background for the left panel of a premium sign-in interface. A single monumental rounded monolithic deep forest-green concrete arch opens onto a softly sunlit tropical garden, with layered ferns and one slender tree, seen from inside an understated modern Thai courtyard. Straight-on architectural editorial photograph, slightly off-center arch placed right of center, subtle cast shadows, tactile concrete, desaturated emerald and sage, a small patch of golden daylight. The upper two thirds hold the scene; the bottom third is dark quiet foreground and negative space for white overlay text. Filmic natural realism, refined and calm. Fill the frame edge to edge. No text, people, logos, or watermark.
