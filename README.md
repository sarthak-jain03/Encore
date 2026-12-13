# Encore

Encore is a web app for finding live events and booking tickets. Search by name, venue, category, date or price, then choose how many seats you want. You can view your tickets in **My bookings** and cancel anytime before the event starts.

Organizers can publish events, update prices, add seats and remove listings. Each booking keeps its original price even if the organizer changes the ticket price later. Prices are in Indian rupees. Encore handles reservations only and does not collect payments.

## Live: https://encore-plum-psi.vercel.app/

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

For PostgreSQL tests, set `TEST_DATABASE_URL` in your shell to a disposable Neon branch. 

