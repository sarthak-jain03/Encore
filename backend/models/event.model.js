import { randomUUID } from "node:crypto";

function searchText(text) {
  return "%" + String(text).toLowerCase() + "%";
}

export async function findUpcoming(db, filters) {
  const now = new Date().toISOString();
  const sql = `
    SELECT * FROM events
    WHERE deleted = 0 AND date > $1
      AND LOWER(name) LIKE $2
      AND LOWER(venue) LIKE $3
      AND LOWER(category) LIKE $4
      AND date >= COALESCE($5, date)
      AND date <= COALESCE($6, date)
      AND cents >= COALESCE($7, cents)
      AND cents <= COALESCE($8, cents)
    ORDER BY date`;

  return db.query(sql, [
    now,
    searchText(filters.name),
    searchText(filters.venue),
    searchText(filters.category),
    filters.from,
    filters.to,
    filters.minPrice,
    filters.maxPrice
  ]);
}

export async function create(db, event) {
  const { code, name, venue, category, date, cents, seats } = event;
  const rows = await db.query(
    `INSERT INTO events(id, code, name, venue, category, date, cents, seats)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [randomUUID(), code, name, venue, category, date, cents, seats]
  );
  return rows[0];
}

export async function update(db, id, event, expectedSeats = null) {
  const { code, name, venue, category, date, cents, seats } = event;
  // If the form sent a seat count, it must still match the database.
  const rows = await db.query(
    `UPDATE events SET code=$2, name=$3, venue=$4, category=$5,
     date=$6, cents=$7, seats=$8
     WHERE id=$1 AND deleted=0 AND seats=COALESCE($9, seats)
     RETURNING *`,
    [id, code, name, venue, category, date, cents, seats, expectedSeats]
  );
  return rows[0];
}

export async function addSeats(db, id, seats) {
  const rows = await db.query(
    "UPDATE events SET seats=seats+$2 WHERE id=$1 AND deleted=0 RETURNING *",
    [id, seats]
  );
  return rows[0];
}

export async function remove(db, id) {
  const rows = await db.query(
    "UPDATE events SET deleted=1 WHERE id=$1 AND deleted=0 RETURNING *",
    [id]
  );
  return rows[0];
}
