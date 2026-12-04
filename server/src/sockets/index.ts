import type { Server as HttpServer } from "http";
import { Server, type Socket } from "socket.io";
import mongoose from "mongoose";
import { z } from "zod";
import { env } from "../config/env";
import { Meeting } from "../models/Meeting";
import { MeetingNotes } from "../models/MeetingNotes";
import { TranscriptSegment } from "../models/TranscriptSegment";
import { generateMeetingNotesFromTranscript } from "../services/aiNotes.service";
import { generateMeetingPdf } from "../services/pdf.service";

const meetingStartSchema = z.object({
  meetingId: z.string().min(1),
});

const meetingStopSchema = z.object({
  meetingId: z.string().min(1),
});

const transcriptFinalSchema = z.object({
  meetingId: z.string().min(1),
  segmentId: z.string().min(1),
  text: z.string().min(1),
  speakerId: z.string().nullable().optional(),
  startTimeMs: z.number().min(0),
  endTimeMs: z.number().min(0),
  status: z.literal("final"),
});

type AckCallback = (res: { ok: boolean; error?: string; segmentId?: string }) => void;

async function verifyMeetingOwnership(
  meetingId: string,
  userId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!mongoose.Types.ObjectId.isValid(meetingId)) {
    return { ok: false, error: "Invalid meetingId" };
  }
  const meeting = await Meeting.findById(meetingId).select("hostId").lean();
  if (!meeting) {
    return { ok: false, error: "Meeting not found" };
  }
  if (meeting.hostId && meeting.hostId.toString() !== userId) {
    return { ok: false, error: "Forbidden: not meeting host" };
  }
  return { ok: true };
}

export function setupSockets(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Authenticate socket connections
  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    const userId = socket.handshake.auth?.userId as string | undefined;

    if (!token || !userId) {
      next(new Error("Unauthorized: missing socket auth credentials"));
      return;
    }

    socket.data.userId = userId;
    next();
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string;
    console.log(`Socket connected: ${socket.id} (user: ${userId})`);

    socket.on("meeting:start", async (rawPayload: unknown, ack?: AckCallback) => {
      try {
        const { meetingId } = meetingStartSchema.parse(rawPayload);
        const ownership = await verifyMeetingOwnership(meetingId, userId);
        if (!ownership.ok) {
          ack?.({ ok: false, error: ownership.error });
          socket.emit("meeting:error", { meetingId, error: ownership.error });
          return;
        }

        await socket.join(`meeting:${meetingId}`);
        await Meeting.findByIdAndUpdate(meetingId, {
          status: "recording",
          startedAt: new Date(),
        });

        ack?.({ ok: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to start meeting";
        ack?.({ ok: false, error: message });
        socket.emit("meeting:error", { error: message });
      }
    });

    socket.on("transcript:final", async (rawPayload: unknown, ack?: AckCallback) => {
      try {
        const payload = transcriptFinalSchema.parse(rawPayload);
        const ownership = await verifyMeetingOwnership(payload.meetingId, userId);
        if (!ownership.ok) {
          ack?.({ ok: false, error: ownership.error, segmentId: payload.segmentId });
          return;
        }

        await TranscriptSegment.findOneAndUpdate(
          { meetingId: payload.meetingId, segmentId: payload.segmentId },
          {
            $setOnInsert: {
              meetingId: payload.meetingId,
              segmentId: payload.segmentId,
              text: payload.text,
              speakerId: payload.speakerId ?? null,
              startTimeMs: payload.startTimeMs,
              endTimeMs: payload.endTimeMs,
              status: "final",
            },
          },
          { upsert: true, new: true }
        );

        socket.to(`meeting:${payload.meetingId}`).emit("transcript:final", payload);
        ack?.({ ok: true, segmentId: payload.segmentId });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to persist segment";
        console.error("transcript:final error:", message);
        ack?.({ ok: false, error: message });
      }
    });

    socket.on("meeting:stop", async (rawPayload: unknown, ack?: AckCallback) => {
      try {
        const { meetingId } = meetingStopSchema.parse(rawPayload);
        const ownership = await verifyMeetingOwnership(meetingId, userId);
        if (!ownership.ok) {
          ack?.({ ok: false, error: ownership.error });
          socket.emit("meeting:error", { meetingId, error: ownership.error });
          return;
        }

        await Meeting.findByIdAndUpdate(meetingId, {
          status: "processing",
          endedAt: new Date(),
        });

        io.to(`meeting:${meetingId}`).emit("meeting:processing", { meetingId });
        ack?.({ ok: true });

        // Run AI notes + PDF generation asynchronously
        void (async () => {
          try {
            const meeting = await Meeting.findById(meetingId).lean();
            const segments = await TranscriptSegment.find({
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

            const notes = await generateMeetingNotesFromTranscript(transcriptText);
            const pdfUrl = await generateMeetingPdf(
              meetingId,
              meeting?.title ?? `Meeting ${meetingId}`,
              notes
            );

            await MeetingNotes.findOneAndUpdate(
              { meetingId },
              {
                meetingId,
                summary: notes.summary,
                keyPoints: notes.keyPoints,
                decisions: notes.decisions,
                actionItems: notes.actionItems.map((item) => ({
                  ...item,
                  completed: false,
                })),
                pdfUrl,
              },
              { upsert: true, new: true }
            );

            await Meeting.findByIdAndUpdate(meetingId, { status: "completed" });
            io.to(`meeting:${meetingId}`).emit("meeting:completed", {
              meetingId,
              pdfUrl,
            });
          } catch (procErr) {
            const msg =
              procErr instanceof Error
                ? procErr.message
                : "Failed to process meeting notes";
            console.error("Meeting processing error:", msg);
            io.to(`meeting:${meetingId}`).emit("meeting:error", {
              meetingId,
              error: msg,
            });
          }
        })();
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to stop meeting";
        ack?.({ ok: false, error: message });
        socket.emit("meeting:error", { error: message });
      }
    });

    socket.on("disconnect", (reason) => {
      console.log(`Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
}
