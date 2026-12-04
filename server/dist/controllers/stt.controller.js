"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createEphemeralSttToken = createEphemeralSttToken;
exports.transcribeAudioChunk = transcribeAudioChunk;
const genai_1 = require("@google/genai");
const zod_1 = require("zod");
const env_1 = require("../config/env");
const errorHandler_1 = require("../middleware/errorHandler");
const TranscriptSegment_1 = require("../models/TranscriptSegment");
const transcribeChunkSchema = zod_1.z.object({
    meetingId: zod_1.z.string().min(1),
    segmentId: zod_1.z.string().min(1),
    audioBase64: zod_1.z.string().min(1),
    mimeType: zod_1.z.string().default("audio/wav"),
    startTimeMs: zod_1.z.number().min(0),
    endTimeMs: zod_1.z.number().min(0),
});
async function createEphemeralSttToken(_req, res, next) {
    try {
        if (!env_1.env.GEMINI_API_KEY) {
            throw new errorHandler_1.AppError("GEMINI_API_KEY is not configured on the server", 503);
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
async function transcribeAudioChunk(req, res, next) {
    try {
        if (!env_1.env.GEMINI_API_KEY) {
            throw new errorHandler_1.AppError("GEMINI_API_KEY is not configured on the server", 503);
        }
        const payload = transcribeChunkSchema.parse(req.body);
        const ai = new genai_1.GoogleGenAI({ apiKey: env_1.env.GEMINI_API_KEY });
        const response = await ai.models.generateContent({
            model: env_1.env.LLM_MODEL,
            contents: [
                {
                    inlineData: {
                        mimeType: payload.mimeType,
                        data: payload.audioBase64,
                    },
                },
                {
                    text: "Transcribe the spoken words in this audio accurately. Return ONLY the transcript text. If there is no intelligible speech or only silence, return an empty string.",
                },
            ],
        });
        const text = (response.text ?? "").trim();
        if (!text) {
            res.json({ segment: null });
            return;
        }
        const segment = await TranscriptSegment_1.TranscriptSegment.findOneAndUpdate({ meetingId: payload.meetingId, segmentId: payload.segmentId }, {
            $setOnInsert: {
                meetingId: payload.meetingId,
                segmentId: payload.segmentId,
                text,
                speakerId: null,
                startTimeMs: payload.startTimeMs,
                endTimeMs: payload.endTimeMs,
                status: "final",
            },
        }, { upsert: true, new: true }).lean();
        res.json({ segment });
    }
    catch (err) {
        next(err);
    }
}
