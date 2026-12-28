import { env } from "../config/env.js";

export const errorHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);
    const statusCode = Number.isInteger(err.status) && err.status >= 400 && err.status <= 599 ? err.status : 500;
    if (env.nodeEnv === "development" || statusCode >= 500) console.error(err);
    res.status(statusCode).json({
        success: false,
        message: statusCode >= 500 ? "An internal server error occurred." : err.message
    });
};