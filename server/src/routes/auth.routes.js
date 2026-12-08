import { Router } from "express";
import {
    register,
    login,
    logout,
    getMe,
    updateSetup,
} from "../controllers/auth.controller.js";
import {
    registerSchema,
    loginSchema,
    setupPreferencesSchema,
} from "../validators/auth.schema.js";
import { validateBody } from "../middlewares/validate.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import rateLimit from "express-rate-limit";

const router = Router();

// Brute-force protection: max 10 auth attempts per 15 minutes per IP
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        status: "error",
        message: "Too many authentication attempts. Please try again in 15 minutes.",
    },
});

router.post("/register", authLimiter, validateBody(registerSchema), register);
router.post("/login", authLimiter, validateBody(loginSchema), login);
router.post("/logout", logout);

// Protected routes (require valid HTTP-Only JWT cookie)
router.get("/me", requireAuth, getMe);
router.patch(
    "/setup",
    requireAuth,
    validateBody(setupPreferencesSchema),
    updateSetup,
);

export default router;