"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GnaniSttSession = void 0;
const ws_1 = __importDefault(require("ws"));
const env_1 = require("../config/env");
class GnaniSttSession {
    callbacks;
    ws = null;
    isReady = false;
    constructor(callbacks) {
        this.callbacks = callbacks;
    }
    connect() {
        if (!env_1.env.GNANI_API_KEY) {
            this.callbacks.onError("GNANI_API_KEY is not configured on the server");
            return;
        }
        const ws = new ws_1.default(env_1.env.GNANI_WS_URL, {
            headers: {
                "x-api-key-id": env_1.env.GNANI_API_KEY,
                language_code: env_1.env.GNANI_LANGUAGE_CODE,
                model: env_1.env.GNANI_MODEL,
            },
        });
        this.ws = ws;
        ws.on("open", () => {
            this.isReady = true;
            this.callbacks.onReady();
        });
        ws.on("message", (data) => {
            try {
                const raw = data.toString("utf8");
                const msg = JSON.parse(raw);
                const text = (typeof msg.transcript === "string" && msg.transcript) ||
                    (typeof msg.text === "string" && msg.text) ||
                    (typeof msg.asr === "string" && msg.asr) ||
                    "";
                if (!text.trim())
                    return;
                const isFinal = msg.is_final === true ||
                    msg.final === true ||
                    msg.type === "final" ||
                    msg.status === "final";
                const speakerId = typeof msg.speaker_id === "string" ? msg.speaker_id : null;
                this.callbacks.onTranscript({
                    text: text.trim(),
                    isFinal,
                    speakerId,
                });
            }
            catch (err) {
                console.error("GNANI message parse error:", err instanceof Error ? err.message : err);
            }
        });
        ws.on("error", (err) => {
            this.isReady = false;
            console.error("GNANI WebSocket error:", err.message);
            this.callbacks.onError(`GNANI STT connection error: ${err.message}`);
        });
        ws.on("close", (code, reason) => {
            this.isReady = false;
            if (code !== 1000 && code !== 1005) {
                console.warn(`GNANI WebSocket closed (${code}): ${reason.toString()}`);
            }
            this.callbacks.onClose();
        });
    }
    sendAudio(pcm16Buffer) {
        if (!this.isReady || !this.ws || this.ws.readyState !== ws_1.default.OPEN) {
            return;
        }
        this.ws.send(pcm16Buffer);
    }
    async close() {
        this.isReady = false;
        if (!this.ws)
            return;
        const ws = this.ws;
        this.ws = null;
        if (ws.readyState === ws_1.default.OPEN) {
            ws.close(1000, "Meeting stopped");
            await new Promise((resolve) => setTimeout(resolve, 400));
        }
    }
}
exports.GnaniSttSession = GnaniSttSession;
