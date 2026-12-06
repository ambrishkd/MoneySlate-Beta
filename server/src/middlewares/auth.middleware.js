import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware.js';

export function requireAuth(req, res, next) {
    const token = req.cookies?.moneyslate_token;

    if (!token) {
        throw new AppError('Authentication required. Please log in.', 401);
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.sub; // Standard JWT 'subject' claim holds our User _id
        next();
    } catch {
        throw new AppError('Session expired or invalid. Please log in again.', 401);
    }
}