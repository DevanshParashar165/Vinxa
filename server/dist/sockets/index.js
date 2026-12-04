"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupSockets = setupSockets;
const crypto_1 = __importDefault(require("crypto"));
const socket_io_1 = require("socket.io");
const mongoose_1 = __importDefault(require("mongoose"));
const zod_1 = require("zod");
const env_1 = require("../config/env");
const Meeting_1 = require("../models/Meeting");
const MeetingNotes_1 = require("../models/MeetingNotes");
const TranscriptSegment_1 = require("../models/TranscriptSegment");
const aiNotes_service_1 = require("../services/aiNotes.service");
const pdf_service_1 = require("../services/pdf.service");
const gnaniStt_service_1 = require("../services/gnaniStt.service");
const meetingIdSchema = zod_1.z.object({
    meetingId: zod_1.z.string().min(1),
});
const sttAudioSchema = zod_1.z.object({
    meetingId: zod_1.z.string().min(1),
    audioBase64: zod_1.z.string().min(1),
});
const transcriptFinalSchema = zod_1.z.object({
    meetingId: zod_1.z.string().min(1),
    segmentId: zod_1.z.string().min(1),
    text: zod_1.z.string().min(1),
    speakerId: zod_1.z.string().nullable().optional(),
    startTimeMs: zod_1.z.number().min(0),
    endTimeMs: zod_1.z.number().min(0),
    status: zod_1.z.literal("final"),
});
async function verifyMeetingOwnership(meetingId, userId) {
    if (!mongoose_1.default.Types.ObjectId.isValid(meetingId)) {
        return { ok: false, error: "Invalid meetingId" };
    }
    const meeting = await Meeting_1.Meeting.findById(meetingId).select("hostId").lean();
    if (!meeting) {
        return { ok: false, error: "Meeting not found" };
    }
    if (meeting.hostId && meeting.hostId.toString() !== userId) {
        return { ok: false, error: "Forbidden: not meeting host" };
    }
    return { ok: true };
}
function setupSockets(httpServer) {
    const io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: env_1.env.CLIENT_URL,
            methods: ["GET", "POST"],
            credentials: true,
        },
    });
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token;
        const userId = socket.handshake.auth?.userId;
        if (!token || !userId) {
            next(new Error("Unauthorized: missing socket auth credentials"));
            return;
        }
        socket.data.userId = userId;
        next();
    });
    io.on("connection", (socket) => {
        const userId = socket.data.userId;
        let gnaniSession = null;
        let sessionStartMs = Date.now();
        let segmentStartMs = 0;
        console.log(`Socket connected: ${socket.id} (user: ${userId})`);
        socket.on("meeting:join", async (rawPayload, ack) => {
            try {
                const { meetingId } = meetingIdSchema.parse(rawPayload);
                if (!mongoose_1.default.Types.ObjectId.isValid(meetingId)) {
                    ack?.({ ok: false, error: "Invalid meetingId" });
                    return;
                }
                await socket.join(`meeting:${meetingId}`);
                ack?.({ ok: true });
            }
            catch (err) {
                ack?.({
                    ok: false,
                    error: err instanceof Error ? err.message : "Failed to join meeting",
                });
            }
        });
        socket.on("meeting:start", async (rawPayload, ack) => {
            try {
                const { meetingId } = meetingIdSchema.parse(rawPayload);
                const ownership = await verifyMeetingOwnership(meetingId, userId);
                if (!ownership.ok) {
                    ack?.({ ok: false, error: ownership.error });
                    socket.emit("meeting:error", { meetingId, error: ownership.error });
                    return;
                }
                await socket.join(`meeting:${meetingId}`);
                await Meeting_1.Meeting.findByIdAndUpdate(meetingId, {
                    status: "recording",
                    startedAt: new Date(),
                });
                ack?.({ ok: true });
            }
            catch (err) {
                const message = err instanceof Error ? err.message : "Failed to start meeting";
                ack?.({ ok: false, error: message });
                socket.emit("meeting:error", { error: message });
            }
        });
        socket.on("stt:start", async (rawPayload, ack) => {
            try {
                const { meetingId } = meetingIdSchema.parse(rawPayload);
                const ownership = await verifyMeetingOwnership(meetingId, userId);
                if (!ownership.ok) {
                    ack?.({ ok: false, error: ownership.error });
                    return;
                }
                if (gnaniSession) {
                    await gnaniSession.close();
                    gnaniSession = null;
                }
                sessionStartMs = Date.now();
                segmentStartMs = 0;
                gnaniSession = new gnaniStt_service_1.GnaniSttSession({
                    onReady: () => {
                        socket.emit("stt:ready", { meetingId });
                    },
                    onTranscript: async (event) => {
                        if (!event.isFinal) {
                            socket.emit("stt:interim", { meetingId, text: event.text });
                            return;
                        }
                        const nowOffset = Date.now() - sessionStartMs;
                        const segmentId = crypto_1.default.randomUUID();
                        const segmentPayload = {
                            meetingId,
                            segmentId,
                            text: event.text,
                            speakerId: event.speakerId ?? null,
                            startTimeMs: segmentStartMs,
                            endTimeMs: nowOffset,
                            status: "final",
                        };
                        segmentStartMs = nowOffset;
                        try {
                            await TranscriptSegment_1.TranscriptSegment.findOneAndUpdate({ meetingId, segmentId }, { $setOnInsert: segmentPayload }, { upsert: true, new: true });
                            io.to(`meeting:${meetingId}`).emit("transcript:final", segmentPayload);
                        }
                        catch (dbErr) {
                            console.error("Failed to persist GNANI segment:", dbErr);
                        }
                    },
                    onError: (message) => {
                        socket.emit("stt:error", { meetingId, error: message });
                    },
                    onClose: () => {
                        socket.emit("stt:closed", { meetingId });
                    },
                });
                gnaniSession.connect();
                ack?.({ ok: true });
            }
            catch (err) {
                const message = err instanceof Error ? err.message : "Failed to start GNANI STT";
                ack?.({ ok: false, error: message });
            }
        });
        socket.on("stt:audio", (rawPayload) => {
            try {
                const { audioBase64 } = sttAudioSchema.parse(rawPayload);
                if (gnaniSession) {
                    gnaniSession.sendAudio(Buffer.from(audioBase64, "base64"));
                }
            }
            catch {
                // Ignore malformed audio frames
            }
        });
        socket.on("transcript:final", async (rawPayload, ack) => {
            try {
                const payload = transcriptFinalSchema.parse(rawPayload);
                const ownership = await verifyMeetingOwnership(payload.meetingId, userId);
                if (!ownership.ok) {
                    ack?.({ ok: false, error: ownership.error, segmentId: payload.segmentId });
                    return;
                }
                await TranscriptSegment_1.TranscriptSegment.findOneAndUpdate({ meetingId: payload.meetingId, segmentId: payload.segmentId }, {
                    $setOnInsert: {
                        meetingId: payload.meetingId,
                        segmentId: payload.segmentId,
                        text: payload.text,
                        speakerId: payload.speakerId ?? null,
                        startTimeMs: payload.startTimeMs,
                        endTimeMs: payload.endTimeMs,
                        status: "final",
                    },
                }, { upsert: true, new: true });
                socket.to(`meeting:${payload.meetingId}`).emit("transcript:final", payload);
                ack?.({ ok: true, segmentId: payload.segmentId });
            }
            catch (err) {
                const message = err instanceof Error ? err.message : "Failed to persist segment";
                ack?.({ ok: false, error: message });
            }
        });
        socket.on("meeting:stop", async (rawPayload, ack) => {
            try {
                const { meetingId } = meetingIdSchema.parse(rawPayload);
                const ownership = await verifyMeetingOwnership(meetingId, userId);
                if (!ownership.ok) {
                    ack?.({ ok: false, error: ownership.error });
                    socket.emit("meeting:error", { meetingId, error: ownership.error });
                    return;
                }
                if (gnaniSession) {
                    await gnaniSession.close();
                    gnaniSession = null;
                }
                await Meeting_1.Meeting.findByIdAndUpdate(meetingId, {
                    status: "processing",
                    endedAt: new Date(),
                });
                io.to(`meeting:${meetingId}`).emit("meeting:processing", { meetingId });
                ack?.({ ok: true });
                void (async () => {
                    try {
                        const meeting = await Meeting_1.Meeting.findById(meetingId).lean();
                        const segments = await TranscriptSegment_1.TranscriptSegment.find({
                            meetingId,
                            status: "final",
                        })
                            .sort({ startTimeMs: 1 })
                            .lean();
                        const transcriptText = segments
                            .map((s) => s.text)
                            .join("\n")
                            .trim();
                        if (!transcriptText) {
                            throw new Error("No finalized transcript segments found");
                        }
                        const notes = await (0, aiNotes_service_1.generateMeetingNotesFromTranscript)(transcriptText);
                        const summaryPdfUrl = `/api/meetings/${meetingId}/summary/pdf`;
                        const transcriptPdfUrl = `/api/meetings/${meetingId}/transcript/pdf`;
                        await MeetingNotes_1.MeetingNotes.findOneAndUpdate({ meetingId }, {
                            meetingId,
                            summary: notes.summary,
                            keyPoints: notes.keyPoints,
                            decisions: notes.decisions,
                            actionItems: notes.actionItems.map((item) => ({
                                ...item,
                                completed: false,
                            })),
                            pdfUrl: summaryPdfUrl,
                            summaryPdfUrl,
                        }, { upsert: true, new: true });
                        await (0, pdf_service_1.generateTranscriptPdf)(meetingId);
                        await (0, pdf_service_1.generateSummaryPdf)(meetingId);
                        const durationSec = meeting?.startedAt
                            ? Math.max(0, Math.floor((Date.now() - new Date(meeting.startedAt).getTime()) / 1000))
                            : 0;
                        await Meeting_1.Meeting.findByIdAndUpdate(meetingId, {
                            status: "completed",
                            duration: durationSec,
                            transcriptPdfUrl,
                            summaryPdfUrl,
                        });
                        io.to(`meeting:${meetingId}`).emit("meeting:completed", {
                            meetingId,
                            transcriptPdfUrl,
                            summaryPdfUrl,
                        });
                    }
                    catch (procErr) {
                        const msg = procErr instanceof Error
                            ? procErr.message
                            : "Failed to process meeting notes";
                        console.error("Meeting processing error:", msg);
                        await Meeting_1.Meeting.findByIdAndUpdate(meetingId, { status: "failed" });
                        io.to(`meeting:${meetingId}`).emit("meeting:error", {
                            meetingId,
                            error: msg,
                        });
                    }
                })();
            }
            catch (err) {
                const message = err instanceof Error ? err.message : "Failed to stop meeting";
                ack?.({ ok: false, error: message });
                socket.emit("meeting:error", { error: message });
            }
        });
        socket.on("disconnect", async (reason) => {
            if (gnaniSession) {
                await gnaniSession.close();
                gnaniSession = null;
            }
            console.log(`Socket disconnected: ${socket.id} (${reason})`);
        });
    });
    return io;
}
