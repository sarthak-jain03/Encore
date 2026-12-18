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
| `JWT_SECRET` | Private signing key shared by the API instances. Required on Vercel and in production. |
| `PORT` | Local server port, defaults to 3000 |

Run `npm run seed` again after switching databases. The seed script leaves existing accounts unchanged. You can remove the admin password from the file after the account is created.

Generate a signing key once with the following command and save it as JWT_SECRET in backend/.env. Keep the same key across server restarts. Without a configured key, local development uses a temporary one. Users with tokens from before the JWT migration need to sign in again.

~~~sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
~~~

## How it works

- **Frontend** — React, Vite and Tailwind CSS in `frontend/`.
- **Backend** — Node.js and Express in `backend/`. Passwords are hashed with bcrypt. Signed JWTs expire after 24 hours. A session lookup lets users sign out immediately.
- **Database** — PostgreSQL stores prices in paise. When two people try to book the last seat, the first transaction locks the event row. The second checks availability after the first finishes. Cancelling a booking returns its seats exactly once.

## Reading the backend

Start with a single request, such as booking two tickets.

1. In **backend/routes/eventRoutes.js**, find the POST route for /:id/book.
2. **backend/middlewares/authMiddleware.js** checks the JWT and session, then sets req.user.
3. **backend/controllers/bookingController.js** reads the event ID, user ID and ticket count and calls Booking.create.
4. **backend/models/booking.model.js** locks the event, checks the remaining seats and saves the booking.
5. **backend/db.js** commits both changes together or rolls them back. The controller returns the booking to React.

The login and event routes follow the same pattern. Controllers handle HTTP requests. Models contain the SQL. You can skip sqlite.js when reading the PostgreSQL flow.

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

