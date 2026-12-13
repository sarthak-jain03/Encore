# Encore

Encore is a web app for finding live events and booking tickets. Search by name, venue, category, date or price, then choose how many seats you want. You can view your tickets in **My bookings** and cancel anytime before the event starts.

Organizers can publish events, update prices, add seats and remove listings. Each booking keeps its original price even if the organizer changes the ticket price later. Prices are in Indian rupees. Encore handles reservations only and does not collect payments.

<!-- captures -->

## Getting started

You need Node.js 24 and npm. Run these commands from the project root.

~~~sh
npm install
npm run seed
npm run dev
~~~

Open [localhost:3000](http://localhost:3000) and create an account. The seed command adds six sample events. Without a database URL, local development uses SQLite and saves your data in `encore.db`.

### Using Neon and creating an admin

To start with PostgreSQL or create an admin account, copy `backend/.env.example` to `backend/.env` before running the seed command. If the file already exists, edit it in place.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled PostgreSQL connection string from Neon, including SSL parameters |
| `ADMIN_EMAIL` | New email address for the optional admin account |
| `ADMIN_PASSWORD` | Admin password of 8–256 characters |
| `PORT` | Local server port, defaults to 3000 |

Run `npm run seed` again after switching databases. The seed script leaves existing accounts unchanged. You can remove the admin password from the file after the account is created.

## How it works

- **Frontend** — React, Vite and Tailwind CSS in `frontend/`.
- **Backend** — Node.js and Express in `backend/`. Passwords are hashed with scrypt. Sessions expire after 24 hours.
- **Database** — PostgreSQL stores prices in paise. When two people try to book the last seat, the first transaction locks the event row. The second checks availability after the first finishes. Cancelling a booking returns its seats exactly once.

## API

Register or sign in with an email and password. Send the returned token as `Authorization: Bearer <token>` on subsequent requests. All paths below start with `/api`.

| Method | Path | Action |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | Create an account or sign in |
| POST | `/logout` | End the current session |
| GET | `/events` | List upcoming events |
| GET | `/events/search` | Filter by `name`, `venue`, `category`, `from`, `to`, `minPrice` or `maxPrice` |
| POST | `/events/:id/book` | Reserve seats with `{"tickets": 2}` |
| GET | `/bookings/me` | View your booking history |
| POST | `/bookings/:id/cancel` | Cancel your booking before showtime |
| POST | `/events` | Publish an event as an admin |
| PUT | `/events/:id` | Update an event as an admin |
| DELETE | `/events/:id` | Remove a listing as an admin |
| POST | `/events/:id/add-seats` | Add capacity as an admin with `{"seats": 50}` |

## Development

| Command | What it does |
| --- | --- |
| `npm test` | Runs the API tests with a temporary SQLite database |
| `npm run build` | Builds the frontend in `frontend/dist` |
| `npm start` | Serves the built frontend and API through Express |
| `npm run screenshots` | Captures the demo flow and adds images to this README |

For PostgreSQL tests, set `TEST_DATABASE_URL` in your shell to a disposable Neon branch. Tests leave data behind, so keep this separate from production. For screenshots, install Chromium first with `npx playwright install chromium`.

## Deploying to Vercel

Import the repository as a single project. Select **Other** as the framework preset and use the directory containing `vercel.json` as the project root. Set `DATABASE_URL` in the Vercel production environment and deploy.

The included configuration runs `npm run build`, serves `frontend/dist` and routes requests under `/api` to Express. Only the server needs the database credentials.

## My AI Usage

I used OpenAI Codex in ChatGPT to help design the database, write the Express routes and React components, build the test suite and configure Vercel. I also used it for debugging, Git commits and documentation.

One useful test caught a bug where an organizer could open the edit form, someone else could book a ticket, and saving the old form would put that seat back on sale. The form now sends the seat count it originally displayed so the API can reject stale edits. The local SQLite tests cover this scenario, but checking PostgreSQL locking still requires a separate run against Neon.
