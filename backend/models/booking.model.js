import { randomUUID } from "node:crypto";
import { fail } from "../helpers.js";

async function lockEvent(query, eventId) {
  const rows = await query("SELECT * FROM events WHERE id=$1 FOR UPDATE", [eventId]);
  const event = rows[0];
  if (!event) fail("Event not found", 404);
  if (Date.parse(event.date) <= Date.now()) fail("Event has already started");
  return event;
}

export async function create(db, userId, eventId, tickets) {
  return db.transaction(reserveTickets, { userId, eventId, tickets });
}

async function reserveTickets(query, details) {
  const { userId, eventId, tickets } = details;
  const event = await lockEvent(query, eventId);
  if (event.deleted) fail("Event unavailable", 404);
  if (tickets > event.seats) fail("Only " + event.seats + " seats available");

  const total = event.cents * tickets;
  const bookedAt = new Date().toISOString();

  await query("UPDATE events SET seats=seats-$2 WHERE id=$1", [eventId, tickets]);
  const rows = await query(
    `INSERT INTO bookings(id, user_id, event_id, tickets, total_cents, booked_at)
     VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
    [randomUUID(), userId, eventId, tickets, total, bookedAt]
  );
  return rows[0];
}

export async function findByUser(db, userId) {
  return db.query(
    `SELECT b.*, e.name, e.category, e.date, e.venue, e.code, e.deleted
     FROM bookings b JOIN events e ON b.event_id=e.id
     WHERE b.user_id=$1 ORDER BY b.booked_at DESC`,
    [userId]
  );
}

export async function cancel(db, userId, bookingId) {
  return db.transaction(restoreTickets, { userId, bookingId });
}

async function restoreTickets(query, details) {
  const { userId, bookingId } = details;
  const rows = await query("SELECT * FROM bookings WHERE id=$1 FOR UPDATE", [bookingId]);
  const booking = rows[0];

  if (!booking) fail("Booking not found", 404);
  if (booking.user_id !== userId) fail("Only the ticket holder can cancel", 403);
  if (booking.status !== "confirmed") fail("Already cancelled", 409);

  await lockEvent(query, booking.event_id);
  await query("UPDATE events SET seats=seats+$2 WHERE id=$1", [booking.event_id, booking.tickets]);
  const updated = await query(
    "UPDATE bookings SET status='cancelled' WHERE id=$1 RETURNING *",
    [bookingId]
  );
  return updated[0];
}
