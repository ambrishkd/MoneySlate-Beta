export class AppError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
    }
}

export function errorHandler(err, req, res, next) {
    // Detect both Zod v3 and Zod v4 validation errors cleanly
    if (err.name === 'ZodError' || Array.isArray(err.issues)) {
        return res.status(400).json({
            status: 'error',
            message: err.issues?.[0]?.message || 'Validation failed',
            issues: err.issues,
        });
    }

    // Handle MongoDB duplicate key error (e.g. email already registered)
    if (err.code === 11000) {
        return res.status(409).json({
            status: 'error',
            message: 'An account with this email already exists',
        });
    }

    const statusCode = err.statusCode || 500;
    const message = statusCode === 500 ? 'Internal server error' : err.message;

    if (statusCode === 500) {
        console.error('[Server Error]:', err);
    }

    res.status(statusCode).json({
        status: 'error',
        message,
    });
}