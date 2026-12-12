import { randomUUID } from "node:crypto";
import { check, route } from "./app.js";
export const present = ({ cents, ...event }) => ({
  ...event,
  price: cents / 100,
});
export function count(value, min = 1) {
  check(
    Number.isSafeInteger(value) && value >= min && value <= 1000000,
    "Count must be a whole number from " + min + " to 1,000,000"
  );
  return value;
}
function money(n) {
  check(
    typeof n === "number" &&
      n >= 0 &&
      n <= 1000000 &&
      Number(n.toFixed(2)) === n,
    "Use a price from 0 to 1,000,000 with up to two decimals"
  );
  return Math.round(n * 100);
}
function fields(body) {
  const values = ["code", "name", "venue", "category"].map((k) => {
    const v = body[k];
    check(typeof v === "string" && v.trim() && v.length <= 120, "Invalid " + k);
    return v.trim();
  });
  values[0] = values[0].toUpperCase();
  check(
    typeof body.date === "string" && Date.parse(body.date) > Date.now(),
    "Choose a future date"
  );
  return [
    ...values,
    new Date(body.date).toISOString(),
    money(body.price),
    count(body.seats, 0),
  ];
}
export function events(app, db) {
  const admin = route((req, res, next) => {
    check(req.user.role === "admin", "Admin only", 403);
    next();
  });
  const root = "/api/events",
    item = root + "/:id";
  app.get(
    [root, root + "/search"],
    route(async (req, res) => {
      const args = [new Date().toISOString()];
      let sql = "SELECT * FROM events WHERE deleted=0 AND date>$1";
      function filter(expression, value) {
        sql += " AND " + expression + " $" + args.push(value);
      }
      const q = req.query;
      for (const key of ["name", "venue", "category"])
        if (q[key])
          filter(
            "LOWER(" + key + ") LIKE",
            "%" + String(q[key]).toLowerCase() + "%"
          );
      for (const key of ["from", "to"])
        if (q[key]) {
          const value =
            q[key] +
            (key === "to" && q[key].length === 10 ? "T23:59:59.999Z" : "");
          check(Number.isFinite(Date.parse(value)), "Invalid date");
          filter(
            key === "from" ? "date >=" : "date <=",
            new Date(value).toISOString()
          );
        }
      for (const key of ["minPrice", "maxPrice"])
        if (q[key])
          filter(
            key === "minPrice" ? "cents >=" : "cents <=",
            money(Number(q[key]))
          );
      res.json((await db.query(sql + " ORDER BY date", args)).map(present));
    })
  );
  app.post(
    root,
    admin,
    route(async (req, res) => {
      const [row] = await db.query(
        "INSERT INTO events(id,code,name,venue,category,date,cents,seats) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
        [randomUUID(), ...fields(req.body)]
      );
      res.status(201).json(present(row));
    })
  );
  function change(statement, values) {
    return route(async (req, res) => {
      const guard =
        req.method === "PUT" && req.body.expectedSeats !== undefined;
      const args = [req.params.id, ...values(req.body)];
      const condition = guard
        ? " AND seats=$" + args.push(count(req.body.expectedSeats, 0))
        : "";
      const [row] = await db.query(
        "UPDATE events SET " +
          statement +
          " WHERE id=$1 AND deleted=0" +
          condition +
          " RETURNING *",
        args
      );
      if (guard)
        check(row, "Availability changed. Refresh before editing.", 409);
      check(row, "Event not found", 404);
      res.json(present(row));
    });
  }
  app.put(
    item,
    admin,
    change(
      "code=$2,name=$3,venue=$4,category=$5,date=$6,cents=$7,seats=$8",
      fields
    )
  );
  app.post(
    item + "/add-seats",
    admin,
    change("seats=seats+$2", (b) => [count(b.seats)])
  );
  app.delete(
    item,
    admin,
    change("deleted=1", () => [])
  );
}
