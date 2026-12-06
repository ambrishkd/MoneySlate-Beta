import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        type: {
            type: String,
            enum: ['expense', 'income'],
            required: true,
        },
        amountMinor: {
            type: Number,
            required: true,
            min: [1, 'Amount must be at least 1 minor unit (paisa/cent)'],
            validate: {
                validator: Number.isSafeInteger,
                message: 'amountMinor must be a whole integer (no decimals)',
            },
        },
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120,
        },
        category: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            maxlength: 32,
            default: 'untagged',
        },
        occurredAt: {
            type: Date,
            required: true,
            default: Date.now, // Stores both Date and HH:mm time
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

// 1. Primary Ledger Index (ESR Rule: Equality on userId, Sort/Range on occurredAt)
transactionSchema.index({ userId: 1, occurredAt: -1 });

// 2. Category Analytics & Filter Index
transactionSchema.index({ userId: 1, category: 1, occurredAt: -1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);