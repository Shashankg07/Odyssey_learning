import express from "express";
import { z } from "zod";
import { requireAuth, signToken } from "../middleware/auth.js";
import { User } from "../models/User.js";

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128)
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1)
});

router.post("/register", async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const user = await User.register(input);
    res.status(201).json({ token: signToken(user), user: user.toSafeJSON() });
  } catch (error) {
    if (error.name === "ZodError") {
      error.statusCode = 400;
      error.message = "Please provide a valid name, email, and password of at least 8 characters.";
    }
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const user = await User.findOne({ email: input.email.toLowerCase() });

    if (!user || !(await user.verifyPassword(input.password))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    res.json({ token: signToken(user), user: user.toSafeJSON() });
  } catch (error) {
    if (error.name === "ZodError") {
      error.statusCode = 400;
      error.message = "Please provide a valid email and password.";
    }
    next(error);
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

export default router;
