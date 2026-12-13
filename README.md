# Encore | Event ticket booking

Encore lets people find live events, reserve multiple seats, and cancel before showtime. Administrators publish events, edit listings and add inventory. Prices are in INR. There is no payment gateway.

## Project layout

- **backend/** contains the Express API, authentication, database connection, SQL schema, seed data and API tests.
- **frontend/** contains the React app, event cards, poster artwork, Tailwind styles and Vite configuration.
- **package.json** at the root holds all dependencies and commands. Run every command from the root.

## Run locally

Use Node.js 24 and npm. If you received a bundle, first run `git clone Sarthak-Jain.bundle encore` and `cd encore`.

1. Run **npm install**.
2. If you do not already have backend/.env, run **Copy-Item backend/.env.example backend/.env** in PowerShell.
3. In Neon, create a project or a dedicated branch and copy its PostgreSQL connection string, including the SSL parameters, into DATABASE_URL in backend/.env. Keep .env private. Set ADMIN_EMAIL to a new email and ADMIN_PASSWORD to a unique password of 8–256 characters. Existing accounts are never promoted by the seed.
4. Run **npm run seed** to create tables, six example events and the optional administrator. You can remove the admin password from .env after seeding. Without DATABASE_URL, development uses a persistent local encore.db file. Production requires PostgreSQL when NODE_ENV=production.
5. Run **npm run dev** and visit http://localhost:3000. Express and Vite share the port. Reload after editing frontend files. Register a regular account or sign in as the seeded admin.
6. For a production build run **npm run build** followed by **npm start**. Provide NODE_ENV=production and DATABASE_URL on your host. Use HTTPS.

## Screenshots

After installing dependencies, run **npx playwright install chromium** and **npm run screenshots**. This starts an isolated local demo, records sign-in, discovery, checkout and booking history, verifies cancellation and inserts the images below. Commit the resulting screenshots and README.

<!-- captures -->

## REST API

Send JSON with Content-Type application/json. Registration and login accept email and password and return email, role and token. Use Authorization: Bearer <token> for all other routes. Sessions expire after 24 hours. Errors have an error string.

| Method | Path under /api | Input or result |
| --- | --- | --- |
| POST | /auth/register, /auth/login | email, password |
| POST | /logout | Revokes current token |
| GET | /events | Upcoming events in date order |
| GET | /events/search | name, venue, category, from, to, minPrice, maxPrice |
| POST | /events | Admin. See event JSON below |
| PUT | /events/:id | Admin. Full event and optional expectedSeats to detect stale edits |
| DELETE | /events/:id | Admin. Hides listing while retaining history and code |
| POST | /events/:id/add-seats | Admin. {"seats":50} |
| POST | /events/:id/book | {"tickets":2} |
| GET | /bookings/me | Current user's history |
| POST | /bookings/:id/cancel | Owner only, before start |

Example event

    {"name":"Jazz Night","code":"JZ01","venue":"Pune","category":"Music","date":"2030-10-11T14:00:00Z","price":499.50,"seats":80}

## Design and verification

The React SPA uses Tailwind and Vite. Express authenticates opaque tokens using stored SHA-256 digests. Passwords use salted scrypt. PostgreSQL transactions lock the event before checking inventory and the booking before cancellation. Prices use integer paise. Dates are normalized to UTC ISO strings and displayed locally. A soft-deleted event stays visible in booking history. A cancellation only restores inventory once.

Run **npm test**. The tests send in-process requests through Express using a temporary SQLite file. They share a scenario and run in declaration order. For PostgreSQL set TEST_DATABASE_URL in the shell to an empty disposable Neon branch and run npm test. That run leaves fixtures on the branch. Never point it at production. See [test results](TEST-REPORT.txt). Generate coverage with **node --test --experimental-test-coverage backend/api.test.js**. Local results cover the SQLite path. PostgreSQL concurrency and browser screenshots require separate verification.

## My AI Usage

I used OpenAI Codex in ChatGPT to read the brief, plan the API, write failing tests, implement the Express routes, design the SQL schema, build the React interface, debug test failures and prepare documentation. Codex also created the Git commits and the screenshot script. Codex also separated the frontend and backend while keeping one npm setup.

A useful part of this process was testing what happens when two requests claim the same seats. A second issue emerged when editing an event could overwrite a newer seat count. The additional regression test demonstrated the problem before the update condition was changed. A limitation is that a passing local SQLite run cannot establish how separate PostgreSQL connections behave under contention.

## Before submission

Replace the partial conversation in prompts/ with the full unedited export or a complete copy of every assessment session, including the final reply. Generate and inspect the screenshots. Commit these additions with the required AI co-author trailer where applicable. Run **git bundle create Sarthak-Jain.bundle --all** and **git bundle verify Sarthak-Jain.bundle** from the clone.

## Deploy to Vercel

Use the project root containing package.json and vercel.json. The same project serves the Vite build and the Express API. The API uses Neon and requires DATABASE_URL.

1. Put your current Neon pooled connection string in backend/.env for local use. Run npm run seed once if the database needs sample events or an admin.
2. Run npx vercel login and npx vercel link from the root. Choose a new project and keep the directory as ./.
3. In the Vercel project settings, add DATABASE_URL for Production with the Neon connection string. Do not prefix the variable with VITE_. Keep admin credentials local.
4. Run npx vercel --prod. The included configuration uses npm run build and frontend/dist. If importing via Git, select Other as the framework preset and use the same root and settings.
5. Open the deployment and verify sign-in, booking and cancellation. Add DATABASE_URL to Preview separately if you use previews, preferably with a separate database branch.
