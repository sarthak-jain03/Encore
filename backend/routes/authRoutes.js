import express from "express";
import { signup, login, logout } from "../controllers/authController.js";
import auth, { validateCredentials } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/auth/register", validateCredentials, signup);
router.post("/auth/login", validateCredentials, login);
router.post("/logout", auth, logout);

export default router;
