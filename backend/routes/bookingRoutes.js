import express from "express";
import { getMyBookings, cancelBooking } from "../controllers/bookingController.js";
import auth from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/me", auth, getMyBookings);
router.post("/:id/cancel", auth, cancelBooking);

export default router;
