import React from "react";
import {
  CalendarDays,
  MapPin,
  ArrowUpRight,
  Trash2,
  Pencil,
} from "lucide-react";
import Poster from "./Poster";
export const money = (n) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const when = (d) =>
  new Date(d).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

export default function EventCard({ item, mine, admin, now, open }) {
  const started = Date.parse(item.date) <= now;
  return (
    <article className="bg-white rounded-2xl overflow-hidden border border-gray-200 shadow-sm">
      <div className="relative">
        <Poster event={item} />
        <span className="absolute top-4 left-4 bg-white rounded-full text-xs font-bold px-3 py-1">
          {item.category}
        </span>
      </div>
      <div className="p-5 grid gap-2">
        <h2>{item.name}</h2>
        <p>
          <CalendarDays />
          {when(item.date)}
        </p>
        <p>
          <MapPin />
          {item.venue}
        </p>
        {mine && (
          <>
            <p>
              {item.tickets} ticket(s) ·{" "}
              {item.deleted ? "Event removed" : item.status}
            </p>
            <p>Booked {when(item.booked_at)}</p>
          </>
        )}
        <div className="flex items-center justify-between border-t border-gray-100 pt-4 mt-2">
          <div>
            <strong className="text-lg">
              {money(mine ? item.total : item.price)}
            </strong>
            <p>{mine ? "Total" : item.seats + " seats left"}</p>
          </div>
          {mine ? (
            item.status === "confirmed" &&
            !started && (
              <button
                className="outlineBtn"
                onClick={() => open("Cancel booking", item)}
              >
                Cancel
              </button>
            )
          ) : (
            <button
              disabled={!item.seats || started}
              className="primary"
              onClick={() => open("Book tickets", item)}
            >
              {started ? "Started" : item.seats ? "Book" : "Sold out"}
              <ArrowUpRight size={17} />
            </button>
          )}
        </div>
        {admin && !mine && (
          <div className="flex justify-between">
            <button onClick={() => open("Edit event", item)}>
              <Pencil size={15} />
              Edit
            </button>
            <button onClick={() => open("Add seats", item)}>Add seats</button>
            <button
              aria-label="Delete event"
              onClick={() => open("Delete event", item)}
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
