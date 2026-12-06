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

const router = Router();

// Brute 

router.post("/register", validateBody(registerSchema), register);
router.post("/login", validateBody(loginSchema), login);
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