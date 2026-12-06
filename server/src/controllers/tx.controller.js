import mongoose from "mongoose";
import { Transaction } from "../models/Transaction.js";
import { User } from "../models/User.js";
import { AppError } from "../middlewares/error.middleware.js";

// 1. POST /api/v1/transactions — Log from Quick-Entry Slate Bar
export async function createTransaction(req, res) {
    const { type, amountMinor, title, category, occurredAt } = req.body;

    const tx = await Transaction.create({
        userId: req.userId,
        type,
        amountMinor,
        title,
        category,
        occurredAt: occurredAt || new Date(),
    });

    // Auto-save custom #tag to User profile if it doesn't exist yet
    await User.updateOne(
        { _id: req.userId, "tags.slug": { $ne: category } },
        {
            $push: {
                tags: { slug: category, label: "Custom tag", type },
            },
        },
    );

    res.status(201).json({
        status: "ok",
        transaction: tx,
    });
}

// 2. GET /api/v1/transactions — Fetch Ledger + Top 3 Metric Totals
export async function getTransactions(req, res) {
    const { month, category, search } = req.query;

    const filter = { userId: new mongoose.Types.ObjectId(req.userId) };

    // Optional Month Filter (e.g., ?month=2026-12)
    if (month && /^\d{4}-\d{2}$/.test(month)) {
        const [year, mon] = month.split("-").map(Number);
        const startDate = new Date(Date.UTC(year, mon - 1, 1, 0, 0, 0));
        const endDate = new Date(Date.UTC(year, mon, 1, 0, 0, 0));
        filter.occurredAt = { $gte: startDate, $lt: endDate };
    }

    if (category && category !== "all") {
        filter.category = category.toLowerCase();
    }

    if (search && search.trim()) {
        const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.title = { $regex: escaped, $options: "i" };
    }

    // Uses our { userId: 1, occurredAt: -1 } compound index + .lean() for speed
    const transactions = await Transaction.find(filter)
        .sort({ occurredAt: -1 })
        .limit(250)
        .lean();

    res.status(200).json({
        status: "ok",
        count: transactions.length,
        transactions,
    });
}

// 3. DELETE /api/v1/transactions/:id — Remove single ledger entry safely
export async function deleteTransaction(req, res) {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        throw new AppError("Invalid transaction ID", 400);
    }

    // Checking BOTH _id and userId prevents IDOR security vulnerabilities
    const deleted = await Transaction.findOneAndDelete({
        _id: id,
        userId: req.userId,
    }).lean();

    if (!deleted) {
        throw new AppError("Transaction not found", 404);
    }

    res.status(200).json({ status: "ok", deletedId: id });
}

// 4. GET /api/v1/transactions/analytics?period=1M — Single-Pass $facet Pipeline
export async function getAnalytics(req, res) {
    const period = req.query.period || "1M";
    const daysMap = { "7D": 7, "1M": 30, "3M": 90, "1Y": 365 };
    const days = daysMap[period] || 30;

    const startDate = new Date();
    startDate.setUTCDate(startDate.getUTCDate() - days);
    startDate.setUTCHours(0, 0, 0, 0);

    const userObjectId = new mongoose.Types.ObjectId(req.userId);

    const [result] = await Transaction.aggregate([
        // Stage 1: Filter by userId and date range using our B-Tree index
        {
            $match: {
                userId: userObjectId,
                occurredAt: { $gte: startDate },
            },
        },
        // Stage 2: Compute all 3 visual datasets in parallel inside MongoDB
        {
            $facet: {
                // A. Overall Inflow vs Outflow Totals
                totals: [
                    {
                        $group: {
                            _id: "$type",
                            totalMinor: { $sum: "$amountMinor" },
                            count: { $sum: 1 },
                        },
                    },
                ],
                // B. Category Outflow Breakdown (Sorted highest to lowest)
                byCategory: [
                    { $match: { type: "expense" } },
                    {
                        $group: {
                            _id: "$category",
                            totalMinor: { $sum: "$amountMinor" },
                            txCount: { $sum: 1 },
                        },
                    },
                    { $sort: { totalMinor: -1 } },
                ],
                // C. Daily Outflow Series for Cumulative Spend Velocity Chart
                dailySeries: [
                    { $match: { type: "expense" } },
                    {
                        $group: {
                            _id: {
                                $dateToString: {
                                    format: "%Y-%m-%d",
                                    date: "$occurredAt",
                                },
                            },
                            dailyOutflowMinor: { $sum: "$amountMinor" },
                        },
                    },
                    { $sort: { _id: 1 } },
                ],
            },
        },
    ]);

    // Format totals cleanly for the frontend
    const inflowObj = result.totals.find((t) => t._id === "income");
    const outflowObj = result.totals.find((t) => t._id === "expense");
    const inflowMinor = inflowObj?.totalMinor || 0;
    const outflowMinor = outflowObj?.totalMinor || 0;

    res.status(200).json({
        status: "ok",
        period,
        summary: {
            inflowMinor,
            outflowMinor,
            netMinor: inflowMinor - outflowMinor,
        },
        byCategory: result.byCategory.map((c) => ({
            category: c._id,
            totalMinor: c.totalMinor,
            txCount: c.txCount,
            sharePercent:
                outflowMinor > 0
                    ? Math.round((c.totalMinor / outflowMinor) * 100)
                    : 0,
        })),
        dailySeries: result.dailySeries.map((d) => ({
            date: d._id,
            outflowMinor: d.dailyOutflowMinor,
        })),
    });
}