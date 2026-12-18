import { fail, validateCount } from "../helpers.js";

function toPaise(price) {
  if (!Number.isFinite(price) || price < 0 || price > 1000000 ||
      Number(price.toFixed(2)) !== price) {
    fail("Use a price from 0 to 1,000,000 with up to two decimals");
  }
  return Math.round(price * 100);
}

export function validateEvent(body) {
  for (const field of ["code", "name", "venue", "category"]) {
    const value = body[field];
    if (typeof value !== "string" || !value.trim() || value.length > 120) {
      fail("Invalid " + field);
    }
  }
  if (typeof body.date !== "string" || !(Date.parse(body.date) > Date.now())) {
    fail("Choose a future date");
  }
  validateCount(body.seats, 0);
  return {
    code: body.code.trim().toUpperCase(),
    name: body.name.trim(),
    venue: body.venue.trim(),
    category: body.category.trim(),
    date: new Date(body.date).toISOString(),
    cents: toPaise(body.price),
    seats: body.seats
  };
}

function searchDate(value) {
  if (!Number.isFinite(Date.parse(value))) fail("Invalid date");
  return new Date(value).toISOString();
}

export function getFilters(query) {
  const filters = {
    name: query.name || "",
    venue: query.venue || "",
    category: query.category || "",
    from: null,
    to: null,
    minPrice: null,
    maxPrice: null
  };

  if (query.from) filters.from = searchDate(query.from);
  if (query.to) {
    let end = query.to;
    if (end.length === 10) end += "T23:59:59.999Z";
    filters.to = searchDate(end);
  }
  if (query.minPrice) filters.minPrice = toPaise(Number(query.minPrice));
  if (query.maxPrice) filters.maxPrice = toPaise(Number(query.maxPrice));
  return filters;
}
