"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createEphemeralSttToken = createEphemeralSttToken;
const genai_1 = require("@google/genai");
const env_1 = require("../config/env");
const errorHandler_1 = require("../middleware/errorHandler");
async function createEphemeralSttToken(_req, res, next) {
    try {
        if (!env_1.env.GEMINI_API_KEY) {
            throw new errorHandler_1.AppError("GEMINI_API_KEY is not configured on the server", 500);
        }
        const ai = new genai_1.GoogleGenAI({
            apiKey: env_1.env.GEMINI_API_KEY,
            httpOptions: { apiVersion: "v1alpha" },
        });
        const now = Date.now();
        const expireTime = new Date(now + 30 * 60 * 1000).toISOString();
        const newSessionExpireTime = new Date(now + 60 * 1000).toISOString();
        const token = await ai.authTokens.create({
            config: {
                uses: 1,
                expireTime,
                newSessionExpireTime,
                liveConnectConstraints: {
                    model: "models/gemini-3.5-transcribe-live",
                    config: {
                        responseModalities: [genai_1.Modality.TEXT],
                    },
                },
                httpOptions: { apiVersion: "v1alpha" },
            },
        });
        res.json({
            token: token.name,
            model: "models/gemini-3.5-transcribe-live",
            expiresAt: expireTime,
        });
    }
    catch (err) {
        next(err);
    }
}
