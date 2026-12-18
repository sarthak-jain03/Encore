import * as Booking from "../models/booking.model.js";
import { validateCount } from "../helpers.js";

function formatBooking(booking) {
  booking.total = Number(booking.total_cents) / 100;
  delete booking.total_cents;
  return booking;
}

export const bookTickets = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const userId = req.user.id;
    const { tickets } = req.body;
    validateCount(tickets);

    const booking = await Booking.create(req.db, userId, eventId, tickets);
    res.status(201).json(formatBooking(booking));
  } catch (error) {
    next(error);
  }
};

export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.findByUser(req.db, req.user.id);
    res.json(bookings.map(formatBooking));
  } catch (error) {
    next(error);
  }
};

export const cancelBooking = async (req, res, next) => {
  try {
    const bookingId = req.params.id;
    const userId = req.user.id;
    const booking = await Booking.cancel(req.db, userId, bookingId);
    res.json(formatBooking(booking));
  } catch (error) {
    next(error);
  }
};
