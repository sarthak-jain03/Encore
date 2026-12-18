import express from "express";
import { getEvents, createEvent, updateEvent, deleteEvent, addSeats } from "../controllers/eventController.js";
import { bookTickets } from "../controllers/bookingController.js";
import auth, { adminOnly } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", auth, getEvents);
router.get("/search", auth, getEvents);
router.post("/", auth, adminOnly, createEvent);
router.put("/:id", auth, adminOnly, updateEvent);
router.delete("/:id", auth, adminOnly, deleteEvent);
router.post("/:id/add-seats", auth, adminOnly, addSeats);
router.post("/:id/book", auth, bookTickets);

export default router;
