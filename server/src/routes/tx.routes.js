import { Router } from "express";
import {
    createTransaction,
    getTransactions,
    deleteTransaction,
    getAnalytics,
} from "../controllers/tx.controller.js";
import { createTxSchema } from "../validators/tx.schema.js";
import { validateBody } from "../middlewares/validate.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

// All transaction routes require a valid HTTP-Only JWT session cookie
router.use(requireAuth);

// Note: /analytics comes BEFORE /:id so "analytics" isn't mistaken for an ID
router.get("/analytics", getAnalytics);

router.get("/", getTransactions);
router.post("/", validateBody(createTxSchema), createTransaction);
router.delete("/:id", deleteTransaction);

export default router;