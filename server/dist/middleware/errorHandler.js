"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
exports.errorHandler = errorHandler;
const mongoose_1 = __importDefault(require("mongoose"));
const zod_1 = require("zod");
class AppError extends Error {
    statusCode;
    constructor(message, statusCode = 500) {
        super(message);
        this.statusCode = statusCode;
        this.name = "AppError";
    }
}
exports.AppError = AppError;
function errorHandler(err, _req, res, _next) {
    if (err instanceof zod_1.ZodError) {
        res.status(400).json({
            error: "Validation failed",
            details: err.flatten(),
        });
        return;
    }
    if (err instanceof AppError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
    }
    if (err instanceof mongoose_1.default.Error.CastError) {
        res.status(400).json({ error: `Invalid ${err.path}: ${err.value}` });
        return;
    }
    if (typeof err === "object" &&
        err !== null &&
        "code" in err &&
        err.code === 11000) {
        res.status(409).json({ error: "Duplicate resource" });
        return;
    }
    const message = err instanceof Error ? err.message : "Internal server error";
    console.error("Unhandled server error:", message);
    if (process.env.NODE_ENV !== "production" && err instanceof Error && err.stack) {
        console.error(err.stack);
    }
    res.status(500).json({
        error: message,
    });
}
