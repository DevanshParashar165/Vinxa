"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rateLimit = rateLimit;
const buckets = new Map();
function rateLimit(maxRequests = 30, windowMs = 60_000) {
    return (req, res, next) => {
        const key = `${req.ip ?? "unknown"}:${req.baseUrl}${req.path}`;
        const now = Date.now();
        const entry = buckets.get(key);
        if (!entry || entry.resetAt <= now) {
            buckets.set(key, { count: 1, resetAt: now + windowMs });
            next();
            return;
        }
        if (entry.count >= maxRequests) {
            res.status(429).json({ error: "Too many requests. Please try again later." });
            return;
        }
        entry.count += 1;
        next();
    };
}
