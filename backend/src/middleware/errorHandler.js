import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

/** 404 handler for unmatched routes. */
export const notFoundHandler = (req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

/**
 * Centralized error handler.
 * Returns consistent JSON and never leaks stack traces in production.
 */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details;

  // Handle common Prisma errors gracefully.
  if (err.code === 'P2002') {
    statusCode = 409;
    message = 'A record with this value already exists';
  } else if (err.code === 'P2025') {
    statusCode = 404;
    message = 'Record not found';
  }

  // Multer file-size error.
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'File is too large';
  }

  if (statusCode >= 500) {
    // Log full details server-side only.
    // eslint-disable-next-line no-console
    console.error('[error]', err);
    if (config.env === 'production') {
      message = 'Internal Server Error';
      details = undefined;
    }
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(details ? { details } : {}),
    },
  });
};
