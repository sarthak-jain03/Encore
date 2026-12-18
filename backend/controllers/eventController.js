import * as Event from "../models/event.model.js";
import { validateEvent, getFilters } from "../utils/eventValidation.js";
import { validateCount } from "../helpers.js";

function formatEvent(event) {
  event.price = event.cents / 100;
  delete event.cents;
  return event;
}

export const getEvents = async (req, res, next) => {
  try {
    const filters = getFilters(req.query);
    const events = await Event.findUpcoming(req.db, filters);
    res.json(events.map(formatEvent));
  } catch (error) {
    next(error);
  }
};

export const createEvent = async (req, res, next) => {
  try {
    const details = validateEvent(req.body);
    const event = await Event.create(req.db, details);
    res.status(201).json(formatEvent(event));
  } catch (error) {
    next(error);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    const details = validateEvent(req.body);
    const { expectedSeats } = req.body;
    if (expectedSeats !== undefined) validateCount(expectedSeats, 0);

    const event = await Event.update(req.db, req.params.id, details, expectedSeats);
    if (!event && expectedSeats !== undefined) {
      return res.status(409).json({ error: "Availability changed. Refresh before editing." });
    }
    if (!event) return res.status(404).json({ error: "Event not found" });
    res.json(formatEvent(event));
  } catch (error) {
    next(error);
  }
};

export const addSeats = async (req, res, next) => {
  try {
    const { seats } = req.body;
    validateCount(seats);
    const event = await Event.addSeats(req.db, req.params.id, seats);
    if (!event) return res.status(404).json({ error: "Event not found" });
    res.json(formatEvent(event));
  } catch (error) {
    next(error);
  }
};

export const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.remove(req.db, req.params.id);
    if (!event) return res.status(404).json({ error: "Event not found" });
    res.json(formatEvent(event));
  } catch (error) {
    next(error);
  }
};
