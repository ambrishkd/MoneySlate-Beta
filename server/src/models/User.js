import mongoose from 'mongoose';

const DEFAULT_TAGS = [
    { slug: 'dining', label: 'Coffee, restaurants & takeout', type: 'expense' },
    { slug: 'groceries', label: 'Supermarket & daily essentials', type: 'expense' },
    { slug: 'transport', label: 'Uber, metro, fuel & commute', type: 'expense' },
    { slug: 'utilities', label: 'Electricity, internet & phone', type: 'expense' },
    { slug: 'rent', label: 'Monthly housing & maintenance', type: 'expense' },
    { slug: 'shopping', label: 'Hardware, books & apparel', type: 'expense' },
    { slug: 'salary', label: 'Primary paycheck inflow', type: 'income' },
    { slug: 'freelance', label: 'Side project & consulting inflow', type: 'income' },
];

const tagSubSchema = new mongoose.Schema(
    {
        slug: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
        },
        label: {
            type: String,
            default: 'Custom tag',
            trim: true,
        },
        type: {
            type: String,
            enum: ['expense', 'income', 'both'],
            default: 'expense',
        },
    },
    { _id: false } // No need for separate ObjectIds on simple tag pills
);

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 60,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        passwordHash: {
            type: String,
            required: true,
            select: false, // Never leaked in normal queries
        },
        isOnboarded: {
            type: Boolean,
            default: false, // Triggers your First-Time Setup Screen on first login
        },
        preferences: {
            currencyCode: {
                type: String,
                default: 'INR',
                uppercase: true,
                trim: true,
            },
            currencySymbol: {
                type: String,
                default: '₹',
                trim: true,
            },
            timeFormat: {
                type: String,
                enum: ['24h', '12h'],
                default: '24h',
            },
            monthlyTargetMinor: {
                type: Number,
                default: 4500000, // ₹45,000.00 stored in integer paise
                min: 0,
            },
        },
        tags: {
            type: [tagSubSchema],
            default: () => DEFAULT_TAGS,
        },
    },
    {
        timestamps: true, // Automatically manages createdAt and updatedAt
        versionKey: false, // Removes cluttering __v field from documents
    }
);

export const User = mongoose.model('User', userSchema);