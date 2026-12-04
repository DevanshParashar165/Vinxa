import crypto from "crypto";
import type { Server as HttpServer } from "http";
import { Server, type Socket } from "socket.io";
import mongoose from "mongoose";
import { z } from "zod";
import { env } from "../config/env";
import { Meeting } from "../models/Meeting";
import { MeetingNotes } from "../models/MeetingNotes";
import { TranscriptSegment } from "../models/TranscriptSegment";
import { generateMeetingNotesFromTranscript } from "../services/aiNotes.service";
import { validateInviteToken } from "../services/invite.service";
import {
  generateSummaryPdf,
  generateTranscriptPdf,
} from "../services/pdf.service";
import { GnaniSttSession } from "../services/gnaniStt.service";

interface VideoParticipant {
  socketId: string;
  userId: string;
  displayName: string;
  isHost: boolean;
  muted: boolean;
  cameraOff: boolean;
}

const videoRooms = new Map<string, Map<string, VideoParticipant>>();
const activeGnaniSessions = new Map<
  string,
  { session: GnaniSttSession; hostUserId: string; hostSocketId: string }
>();

const webrtcJoinSchema = z.object({
  inviteToken: z.string().min(1),
  displayName: z.string().min(1).max(60),
});

const webrtcSignalSchema = z.object({
  targetSocketId: z.string().min(1),
  sdp: z.unknown().optional(),
  candidate: z.unknown().optional(),
});

const webrtcMediaStateSchema = z.object({
  muted: z.boolean(),
  cameraOff: z.boolean(),
});

const meetingIdSchema = z.object({
  meetingId: z.string().min(1),
});

const sttAudioSchema = z.object({
  meetingId: z.string().min(1),
  audioBase64: z.string().min(1),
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
    let sessionStartMs = Date.now();
    let segmentStartMs = 0;
    let activeVideoMeetingId: string | null = null;

    const leaveVideoRoom = async () => {
      if (!activeVideoMeetingId) return;
      const room = videoRooms.get(activeVideoMeetingId);
      if (room && room.has(socket.id)) {
        room.delete(socket.id);
        socket.to(`video:${activeVideoMeetingId}`).emit("meeting:participant-left", {
          socketId: socket.id,
        });
        if (room.size === 0) {
          videoRooms.delete(activeVideoMeetingId);
        }
      }
      await socket.leave(`video:${activeVideoMeetingId}`);
      await socket.leave(`meeting:${activeVideoMeetingId}`);
      activeVideoMeetingId = null;
    };

    console.log(`Socket connected: ${socket.id} (user: ${userId})`);

    socket.on("meeting:join", async (rawPayload: unknown, ack?: AckCallback) => {
      try {
        const { meetingId } = meetingIdSchema.parse(rawPayload);
        if (!mongoose.Types.ObjectId.isValid(meetingId)) {
          ack?.({ ok: false, error: "Invalid meetingId" });
          return;
        }
        await socket.join(`meeting:${meetingId}`);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({
          ok: false,
          error: err instanceof Error ? err.message : "Failed to join meeting",
        });
      }
    });

    socket.on("meeting:start", async (rawPayload: unknown, ack?: AckCallback) => {
      try {
        const { meetingId } = meetingIdSchema.parse(rawPayload);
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

    socket.on("stt:start", async (rawPayload: unknown, ack?: AckCallback) => {
      try {
        const { meetingId } = meetingIdSchema.parse(rawPayload);
        const ownership = await verifyMeetingOwnership(meetingId, userId);
        if (!ownership.ok) {
          ack?.({ ok: false, error: ownership.error });
          return;
        }

        const activeEntry = activeGnaniSessions.get(meetingId);
        if (activeEntry) {
          await activeEntry.session.close();
          activeGnaniSessions.delete(meetingId);
        }

        sessionStartMs = Date.now();
        segmentStartMs = 0;

        const gnaniSession = new GnaniSttSession({
          onReady: () => {
            io.to(`meeting:${meetingId}`).emit("stt:ready", { meetingId });
          },
          onTranscript: async (event) => {
            if (!event.isFinal) {
              io.to(`meeting:${meetingId}`).emit("stt:interim", {
                meetingId,
                text: event.text,
              });
              return;
            }

            const nowOffset = Date.now() - sessionStartMs;
            const segmentId = crypto.randomUUID();
            const segmentPayload = {
              meetingId,
              segmentId,
              text: event.text,
              speakerId: event.speakerId ?? null,
              startTimeMs: segmentStartMs,
              endTimeMs: nowOffset,
              status: "final" as const,
            };
            segmentStartMs = nowOffset;

            try {
              await TranscriptSegment.findOneAndUpdate(
                { meetingId, segmentId },
                { $setOnInsert: segmentPayload },
                { upsert: true, new: true }
              );
              io.to(`meeting:${meetingId}`).emit("transcript:final", segmentPayload);
            } catch (dbErr) {
              console.error("Failed to persist GNANI segment:", dbErr);
            }
          },
          onError: (message) => {
            io.to(`meeting:${meetingId}`).emit("stt:error", {
              meetingId,
              error: message,
            });
          },
          onClose: () => {
            activeGnaniSessions.delete(meetingId);
            io.to(`meeting:${meetingId}`).emit("stt:closed", { meetingId });
          },
        });

        activeGnaniSessions.set(meetingId, {
          session: gnaniSession,
          hostUserId: userId,
          hostSocketId: socket.id,
        });
        gnaniSession.connect();
        ack?.({ ok: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to start GNANI STT";
        ack?.({ ok: false, error: message });
      }
    });

    socket.on("stt:audio", (rawPayload: unknown) => {
      try {
        const { meetingId, audioBase64 } = sttAudioSchema.parse(rawPayload);
        const entry = activeGnaniSessions.get(meetingId);
        if (entry && entry.hostUserId === userId) {
          entry.session.sendAudio(Buffer.from(audioBase64, "base64"));
        }
      } catch {
        // Ignore malformed audio frames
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
        ack?.({ ok: false, error: message });
      }
    });

    socket.on("meeting:stop", async (rawPayload: unknown, ack?: AckCallback) => {
      try {
        const { meetingId } = meetingIdSchema.parse(rawPayload);
        const ownership = await verifyMeetingOwnership(meetingId, userId);
        if (!ownership.ok) {
          ack?.({ ok: false, error: ownership.error });
          socket.emit("meeting:error", { meetingId, error: ownership.error });
          return;
        }

        const activeEntry = activeGnaniSessions.get(meetingId);
        if (activeEntry) {
          await activeEntry.session.close();
          activeGnaniSessions.delete(meetingId);
        }

        await Meeting.findByIdAndUpdate(meetingId, {
          status: "processing",
          endedAt: new Date(),
        });

        io.to(`meeting:${meetingId}`).emit("meeting:processing", { meetingId });
        ack?.({ ok: true });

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
            const summaryPdfUrl = `/api/meetings/${meetingId}/summary/pdf`;
            const transcriptPdfUrl = `/api/meetings/${meetingId}/transcript/pdf`;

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
                pdfUrl: summaryPdfUrl,
                summaryPdfUrl,
              },
              { upsert: true, new: true }
            );

            await generateTranscriptPdf(meetingId);
            await generateSummaryPdf(meetingId);

            const durationSec =
              meeting?.startedAt
                ? Math.max(
                    0,
                    Math.floor((Date.now() - new Date(meeting.startedAt).getTime()) / 1000)
                  )
                : 0;

            await Meeting.findByIdAndUpdate(meetingId, {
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
          } catch (procErr) {
            const msg =
              procErr instanceof Error
                ? procErr.message
                : "Failed to process meeting notes";
            console.error("Meeting processing error:", msg);
            await Meeting.findByIdAndUpdate(meetingId, { status: "failed" });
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

    socket.on("webrtc:join", async (rawPayload: unknown, ack?: (res: Record<string, unknown>) => void) => {
      try {
        const { inviteToken, displayName } = webrtcJoinSchema.parse(rawPayload);
        const meeting = await validateInviteToken(inviteToken);
        const meetingId = String(meeting._id);

        let room = videoRooms.get(meetingId);
        if (!room) {
          room = new Map();
          videoRooms.set(meetingId, room);
        }

        // Remove any stale entry for same userId on reconnect
        for (const [sid, p] of room.entries()) {
          if (p.userId === userId && sid !== socket.id) {
            room.delete(sid);
            socket.to(`video:${meetingId}`).emit("meeting:participant-left", {
              socketId: sid,
            });
          }
        }

        if (!room.has(socket.id) && room.size >= env.MAX_VIDEO_PARTICIPANTS) {
          ack?.({
            ok: false,
            error: `Meeting participant limit (${env.MAX_VIDEO_PARTICIPANTS}) reached.`,
          });
          return;
        }

        activeVideoMeetingId = meetingId;
        await socket.join(`video:${meetingId}`);
        await socket.join(`meeting:${meetingId}`);

        const participant: VideoParticipant = {
          socketId: socket.id,
          userId,
          displayName: displayName.trim(),
          isHost: Boolean(meeting.hostIdentity && meeting.hostIdentity === userId),
          muted: false,
          cameraOff: false,
        };

        const existingParticipants = Array.from(room.values());
        room.set(socket.id, participant);

        socket.to(`video:${meetingId}`).emit("meeting:participant-joined", {
          participant,
        });

        ack?.({
          ok: true,
          meetingId,
          self: participant,
          participants: existingParticipants,
        });
      } catch (err) {
        ack?.({
          ok: false,
          error: err instanceof Error ? err.message : "Failed to join video meeting",
        });
      }
    });

    socket.on("webrtc:offer", (rawPayload: unknown) => {
      if (!activeVideoMeetingId) return;
      const room = videoRooms.get(activeVideoMeetingId);
      if (!room) return;
      try {
        const { targetSocketId, sdp } = webrtcSignalSchema.parse(rawPayload);
        if (!room.has(targetSocketId)) return;
        io.to(targetSocketId).emit("webrtc:offer", {
          fromSocketId: socket.id,
          sdp,
        });
      } catch {
        // Ignore malformed offer
      }
    });

    socket.on("webrtc:answer", (rawPayload: unknown) => {
      if (!activeVideoMeetingId) return;
      const room = videoRooms.get(activeVideoMeetingId);
      if (!room) return;
      try {
        const { targetSocketId, sdp } = webrtcSignalSchema.parse(rawPayload);
        if (!room.has(targetSocketId)) return;
        io.to(targetSocketId).emit("webrtc:answer", {
          fromSocketId: socket.id,
          sdp,
        });
      } catch {
        // Ignore malformed answer
      }
    });

    socket.on("webrtc:ice-candidate", (rawPayload: unknown) => {
      if (!activeVideoMeetingId) return;
      const room = videoRooms.get(activeVideoMeetingId);
      if (!room) return;
      try {
        const { targetSocketId, candidate } = webrtcSignalSchema.parse(rawPayload);
        if (!room.has(targetSocketId)) return;
        io.to(targetSocketId).emit("webrtc:ice-candidate", {
          fromSocketId: socket.id,
          candidate,
        });
      } catch {
        // Ignore malformed ICE candidate
      }
    });

    socket.on("webrtc:media-state", (rawPayload: unknown) => {
      if (!activeVideoMeetingId) return;
      const room = videoRooms.get(activeVideoMeetingId);
      const participant = room?.get(socket.id);
      if (!participant) return;
      try {
        const { muted, cameraOff } = webrtcMediaStateSchema.parse(rawPayload);
        participant.muted = muted;
        participant.cameraOff = cameraOff;
        socket.to(`video:${activeVideoMeetingId}`).emit("webrtc:media-state", {
          socketId: socket.id,
          muted,
          cameraOff,
        });
      } catch {
        // Ignore malformed media state
      }
    });

    socket.on("meeting:leave", async () => {
      await leaveVideoRoom();
    });

    socket.on("disconnect", async (reason) => {
      await leaveVideoRoom();
      for (const [mId, entry] of activeGnaniSessions.entries()) {
        if (entry.hostSocketId === socket.id) {
          await entry.session.close();
          activeGnaniSessions.delete(mId);
          io.to(`meeting:${mId}`).emit("stt:closed", { meetingId: mId });
        }
      }
      console.log(`Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
}
