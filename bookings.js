import { randomUUID } from "node:crypto";
import { check, route } from "./app.js";
import { count } from "./events.js";
const present = ({ total_cents, ...row }) => ({
  ...row,
  total: Number(total_cents) / 100,
});
async function lockEvent(query, id) {
  const [event] = await query("SELECT * FROM events WHERE id=$1 FOR UPDATE", [
    id,
  ]);
  check(event, "Event not found", 404);
  check(Date.parse(event.date) > Date.now(), "Event has already started");
  return event;
}
export function bookings(app, db) {
  app.post(
    "/api/events/:id/book",
    route(async (req, res) => {
      const tickets = count(req.body.tickets);
      const result = await db.transaction(async (query) => {
        const e = await lockEvent(query, req.params.id);
        check(!e.deleted, "Event unavailable", 404);
        check(tickets <= e.seats, "Only " + e.seats + " seats available");
        await query("UPDATE events SET seats=seats-$2 WHERE id=$1", [
          e.id,
          tickets,
        ]);
        const [row] = await query(
          "INSERT INTO bookings(id,user_id,event_id,tickets,total_cents,booked_at) VALUES($1,$2,$3,$4,$5,$6) RETURNING *",
          [
            randomUUID(),
            req.user.id,
            e.id,
            tickets,
            e.cents * tickets,
            new Date().toISOString(),
          ]
        );
        return present(row);
      });
      res.status(201).json(result);
    })
  );
  app.get(
    "/api/bookings/me",
    route(async (req, res) => {
      const rows = await db.query(
        "SELECT b.*,e.name,e.category,e.date,e.venue,e.code,e.deleted FROM bookings b JOIN events e ON b.event_id=e.id WHERE b.user_id=$1 ORDER BY booked_at DESC",
        [req.user.id]
      );
      res.json(rows.map(present));
    })
  );
  app.post(
    "/api/bookings/:id/cancel",
    route(async (req, res) => {
      const result = await db.transaction(async (query) => {
        const [row] = await query(
          "SELECT * FROM bookings WHERE id=$1 FOR UPDATE",
          [req.params.id]
        );
        check(row, "Booking not found", 404);
        check(
          row.user_id === req.user.id,
          "Only the ticket holder can cancel",
          403
        );
        check(row.status === "confirmed", "Already cancelled", 409);
        await lockEvent(query, row.event_id);
        await query("UPDATE events SET seats=seats+$2 WHERE id=$1", [
          row.event_id,
          row.tickets,
        ]);
        await query("UPDATE bookings SET status='cancelled' WHERE id=$1", [
          row.id,
        ]);
        return present({ ...row, status: "cancelled" });
      });
      res.json(result);
    })
  );
}
