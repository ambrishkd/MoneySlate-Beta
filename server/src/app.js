import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { errorHandler, AppError } from './middlewares/error.middleware.js';

// We will wire these two route files in Phase 3B and 3C
import authRoutes from './routes/auth.routes.js';
import txRoutes from './routes/tx.routes.js';

const app = express();

// Trust Render's reverse proxy so secure cookies & rate-limit IPs work accurately
app.set('trust proxy', 1);

// 1. Security & Core Middlewares
app.use(helmet());
app.use(
    cors({
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
        credentials: true, // Required for HTTP-Only JWT cookies
    })
);
app.use(express.json({ limit: '10kb' })); // Prevents large payload DoS attacks
app.use(cookieParser());

// 2. Lightweight Health Check (for free-tier hosting & uptime monitors)
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'moneyslate-api' });
});

// 3. API Routes (Uncommented in 3B & 3C)
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/transactions', txRoutes);

// 4. 404 Catch-All for unknown routes
app.all('*splat', (req, res) => {
    throw new AppError(`Route ${req.originalUrl} not found`, 404);
});

// 5. Global Error Handler (Express 5 automatically routes async errors here)
app.use(errorHandler);

export default app;
