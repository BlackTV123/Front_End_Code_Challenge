# Khaojai IT account portal

A responsive React application for the Khaojai IT front-end challenge. The home page introduces Khaojai IT and links to sign-in and registration. Register with your name, email, and a password to open your account. Once signed in, use the top-right header to view your profile or sign out from either the home or account page.

## Stack

- React, TypeScript, Vite, and React Router
- Custom responsive CSS, Lucide icons, and locally bundled fonts
- Express 5, SQLite via Node's built-in `node:sqlite` module, and server-side zxcvbn-ts password checks
- Cypress for browser testing

## Local setup

Use Node.js **24.12 or newer** and npm.

```sh
npm ci
npm run dev
```

Open [the app on port 5173](http://127.0.0.1:5173). Create an account through `/register`. Vite serves both the frontend and the API during development. Accounts persist in `.data/accounts.sqlite`, which Git ignores.

To run lint, test the password policy and session deadlines, and serve the production build locally, run these commands and open [port 4173](http://127.0.0.1:4173).

```sh
npm run lint
npm test
npm run build
npm start
```

## Cypress

```sh
npm run test:e2e
```

The command starts the app on port 4174 and runs Cypress headlessly. Tests cover registration, weak passwords, sign-in, session persistence, redirects, profile navigation, sign-out across tabs, and the desktop form staying centered while toggling password visibility. The E2E server uses an in-memory database. Registration allows 30 requests per IP per 5 minutes in all three environments.

To watch the tests in Chrome, run `npm run test:e2e:headed` with Chrome installed. The browser stays open after the run. For the interactive Cypress launcher, use `npm run dev:e2e` in one terminal and `npm run cypress:open` in another. If npm skips the Cypress binary download, run `npx cypress install` first.

Each passing test saves a PNG named after the test in `cypress/screenshots/auth.cy.js/`. During `npm run test:e2e`, Cypress also captures failures and saves a video in `cypress/videos/`. Copy any files you want to keep before the next run.

## How authentication works

- `/login` and `/register` redirect authenticated users to `/account`. Guests who open `/account` are sent to `/login`.
- New passwords must be 15–128 characters. The server rejects entries in the local common-password dictionary and zxcvbn-ts scores below 2 out of 4. No password is sent to an external service. These checks apply to registration only.
- The browser stores an opaque session token in an `HttpOnly`, `SameSite=Lax` cookie. The server expires sessions after 30 minutes without an authenticated session request or eight hours from sign-in, whichever comes first. Opening the app or returning to a visible tab checks the session. Background deadline checks do not extend it.
- Sign-out revokes the session and clears the cookie. Tabs send a change notification through `BroadcastChannel` and recheck the server without sharing credentials or user data.
- On first startup with an older SQLite file, the server adds `last_seen_at` to the sessions table and uses each existing session's creation time as its initial activity time. Older sessions may require a new sign-in. Accounts are preserved.
- SQLite stores salted scrypt password hashes and session-token digests. The API validates fields, checks the request origin for state changes, and rate-limits sign-in and registration. [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)

The included server is scoped to the challenge. Duplicate registration uses generic wording, but the 409 response remains distinguishable from successful registration with immediate sign-in. For a public identity service, verify email ownership before starting a session, return the same response for both registration outcomes, and provide recovery and MFA. The bundled password dictionary is a snapshot with limited coverage. Keep it updated and supplement it with a current breached-password corpus.

For an HTTPS deployment, set `APP_ORIGIN` to the public origin, point `KHAOJAI_DB_PATH` at a persistent writable SQLite file, and set `HOST` and `PORT` for the server listener. The server enables secure cookies when the origin uses HTTPS. If a trusted reverse proxy terminates HTTPS, set `TRUST_PROXY_HOPS` to the number of trusted hops and have the proxy replace client-supplied forwarding headers. The rate limiter uses per-process counters, so a multi-instance deployment needs a shared store.

## Project layout

- `src/auth` holds the session provider and typed API client.
- `src/components` and `src/pages` hold shared UI and route screens.
- `shared/auth.ts` holds validation and types used by React and Express.
- `server` holds the auth API, SQLite store, and built-app server.
- `cypress/e2e` holds the browser tests.

## Artwork

### KaoJai.ai mascot and studio

The website bundles the supplied KaoJai.ai wordmark as `src/assets/kaojai-ai-wordmark.svg`. The home illustration is a standalone SVG export of the Mascot board in `Khaojaiai wordmark (3).html` at `src/assets/kaojai-robot.svg`. The authentication image is `src/assets/kaojai-studio.webp`.

Earlier glass hero prompt for `src/assets/kaojai-glass-hero.webp`

```text
Create an original 3:2 landscape website hero photograph for a Thai data and AI studio. Premium realistic product photography. Subject occupies the right 53 percent only: two intersecting thick translucent deep forest-green glass arches standing upright on a dark matte stone base, with etched orderly circuit traces visible through the glass, and one small warm yellow point of light at their intersection like a deliberate signal. The green glass should be anchored in #154734, with brighter jade highlights near #2f855a and a controlled golden accent near #ffc800. Strong silhouettes, precise transparent refractions, soft studio lighting, tactile photographic materials and understated film grain. Left half remains very dark forest-black and clean for overlaid white headline, keeping zero bright objects on that side. Keep the art safely within the frame with breathing room and a portrait crop that can focus on the right. No words, UI, logos, people, or watermarks.
```

Studio prompt

```text
Create an original portrait 2:3 editorial architectural photograph for the side panel of a Thai data and AI consultancy's sign-in page. A carefully designed modern Thai creative studio with a deep forest green painted interior, a long simple timber desk, one small warm yellow task lamp, and a tall glass opening onto blurred lush greenery. The room feels authentic and professional, quietly contemporary, with tactile stone, wood, and glass, editorial daylight from the far side, gentle natural photographic grain, and dark evergreen shadows. Keep the defining desk and tall opening in the upper two thirds and leave the bottom third as a dark quiet foreground area for white text. Palette deep #154734, muted #2f855a foliage, one restrained #ffc800 accent, and warm neutrals. No people, visible company logos, text, branding, or watermark.
```

### Earlier home hero

The earlier black-and-amber glass study is at `src/assets/glass-study-amber.webp`. The original green study was created with the built-in ImageGen tool and is available at `src/assets/glass-study.webp`.

```text
A single cinematic product photograph for a wide 3:2 website hero, no text. In the right half of the frame, a striking sculptural stack of four thick flat translucent smoked-emerald glass slabs, with chamfered edges, physically precise refractions and very fine branching circuit-like engravings in one slab, floating close together above a dark green stone plinth. One restrained lime highlight travels through the glass at a diagonal; the materials and optical effects are realistic and beautifully tactile. Think premium enterprise design studio still life, finely controlled side lighting, understated, tactile and architectural, with subtle film grain. The left 47 percent of the image is quiet, very dark evergreen-black studio shadow, clean and uninterrupted for white website typography. The sculpture should stay fully within the right 52 percent, composition balanced with ample breathing room at the top and right edges. Deep pine and muted chartreuse only, rich shadows with dimensional glass, no purple, no surreal clutter. No letters, no logo, no interface, no people, no watermark. Fill the frame.
```

The amber version used this ImageGen edit prompt on the original glass study.

```text
Recolor the existing landscape web hero photograph to a black, white, and amber-yellow brand palette anchored on #111111 and #ffc800. Preserve the exact 3:2 crop, the four floating clear glass slabs and black stone plinth on the right, their relative size and silhouette, the engravings, the camera angle, and the clean near-black left half for overlaid white page text. Change the dark emerald backdrop to charcoal black, the emerald glass to translucent smoked amber lit by a single restrained beam of warm golden yellow, and the green stone to matte charcoal stone. Use rich shadows and fine realistic optical transitions. Keep the glow precise and warm, not fluorescent and not orange overall. Leave the glass edges and the artwork fully visible on the right. Remove all green color casts. Add no letters, logo, new objects, or watermark.
```

### Earlier sign-in photo

The sign-in photo was created with the built-in ImageGen tool and is bundled as `src/assets/courtyard.webp`.

> Create a portrait photographic background for the left panel of a premium sign-in interface. A single monumental rounded monolithic deep forest-green concrete arch opens onto a softly sunlit tropical garden, with layered ferns and one slender tree, seen from inside an understated modern Thai courtyard. Straight-on architectural editorial photograph, slightly off-center arch placed right of center, subtle cast shadows, tactile concrete, desaturated emerald and sage, a small patch of golden daylight. The upper two thirds hold the scene; the bottom third is dark quiet foreground and negative space for white overlay text. Filmic natural realism, refined and calm. Fill the frame edge to edge. No text, people, logos, or watermark.
