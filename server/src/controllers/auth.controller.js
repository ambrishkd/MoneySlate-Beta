import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AppError } from '../middlewares/error.middleware.js';

const COOKIE_NAME = 'moneyslate_token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function sendAuthCookie(res, userId) {
    const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
        expiresIn: '7d',
    });

    const isProd = process.env.NODE_ENV === 'production';

    res.cookie(COOKIE_NAME, token, {
        httpOnly: true, // Blocks client-side JS from reading the token (XSS protection)
        secure: isProd, // HTTPS-only in production
        sameSite: isProd ? 'none' : 'lax', // 'none' allows cross-domain Vercel <-> Render cookies
        maxAge: SEVEN_DAYS_MS,
    });
}

export async function register(req, res) {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) {
        throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash });

    sendAuthCookie(res, user._id);

    res.status(201).json({
        status: 'ok',
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            isOnboarded: user.isOnboarded,
            preferences: user.preferences,
            tags: user.tags,
        },
    });
}

export async function login(req, res) {
    const { email, password } = req.body;

    // Explicitly include +passwordHash since schema has select: false
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        throw new AppError('Invalid email or password', 401);
    }

    sendAuthCookie(res, user._id);

    res.status(200).json({
        status: 'ok',
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            isOnboarded: user.isOnboarded,
            preferences: user.preferences,
            tags: user.tags,
        },
    });
}

export async function logout(req, res) {
    const isProd = process.env.NODE_ENV === 'production';
    res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax',
    });

    res.status(200).json({ status: 'ok', message: 'Logged out' });
}

export async function getMe(req, res) {
    const user = await User.findById(req.userId).lean();
    if (!user) {
        throw new AppError('User not found', 404);
    }

    res.status(200).json({
        status: 'ok',
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            isOnboarded: user.isOnboarded,
            preferences: user.preferences,
            tags: user.tags,
        },
    });
}

export async function updateSetup(req, res) {
    const { currencyCode, currencySymbol, timeFormat, monthlyTargetMinor } = req.body;

    const user = await User.findByIdAndUpdate(
        req.userId,
        {
            $set: {
                isOnboarded: true,
                preferences: {
                    currencyCode,
                    currencySymbol,
                    timeFormat,
                    monthlyTargetMinor,
                },
            },
        },
        { new: true, runValidators: true }
    ).lean();

    res.status(200).json({
        status: 'ok',
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            isOnboarded: user.isOnboarded,
            preferences: user.preferences,
            tags: user.tags,
        },
    });
}