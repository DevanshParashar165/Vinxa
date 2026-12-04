import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type { FinalTranscriptSegment } from "./useGeminiLiveStt";

export type VinxaSocketStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "error";

export type GnaniSttStatus = "idle" | "connecting" | "ready" | "error";

export type MeetingLifecycleStatus =
  | "idle"
  | "recording"
  | "processing"
  | "completed"
  | "error";

function getSocketOrigin(): string {
  const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (apiUrl && apiUrl.startsWith("http")) {
    return new URL(apiUrl).origin;
  }
  return "http://localhost:5000";
}

export interface UseVinxaSocketOptions {
  userId: string;
  authToken: string;
}

export function useVinxaSocket({ userId, authToken }: UseVinxaSocketOptions) {
  const [status, setStatus] = useState<VinxaSocketStatus>("disconnected");
  const [sttStatus, setSttStatus] = useState<GnaniSttStatus>("idle");
  const [interimText, setInterimText] = useState("");
  const [finalSegments, setFinalSegments] = useState<FinalTranscriptSegment[]>(
    []
  );
  const [meetingStatus, setMeetingStatus] =
    useState<MeetingLifecycleStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  const socketRef = useRef<Socket | null>(null);
  const retryQueueRef = useRef<FinalTranscriptSegment[]>([]);
  const flushingRef = useRef(false);

  const emitWithAck = useCallback(
    (event: string, payload: unknown): Promise<{ ok: boolean; error?: string }> => {
      return new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket || !socket.connected) {
          resolve({ ok: false, error: "Socket not connected" });
          return;
        }
        socket
          .timeout(5000)
          .emit(
            event,
            payload,
            (err: Error | null, res?: { ok: boolean; error?: string }) => {
              if (err) {
                resolve({ ok: false, error: err.message });
                return;
              }
              resolve(res ?? { ok: false, error: "No acknowledgement" });
            }
          );
      });
    },
    []
  );

  const flushRetryQueue = useCallback(async () => {
    if (flushingRef.current || !socketRef.current?.connected) return;
    flushingRef.current = true;

    try {
      while (retryQueueRef.current.length > 0 && socketRef.current?.connected) {
        const nextSeg = retryQueueRef.current[0];
        const ack = await emitWithAck("transcript:final", nextSeg);
        if (ack.ok) {
          retryQueueRef.current.shift();
          setPendingCount(retryQueueRef.current.length);
        } else {
          break;
        }
      }
    } finally {
      flushingRef.current = false;
    }
  }, [emitWithAck]);

  const connect = useCallback((): Promise<void> => {
    if (socketRef.current?.connected) return Promise.resolve();

    setError(null);
    setStatus("connecting");

    return new Promise((resolve, reject) => {
      const socket = io(getSocketOrigin(), {
        transports: ["websocket", "polling"],
        auth: { token: authToken, userId },
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
      });

      const onInitialConnect = () => {
        setStatus("connected");
        setError(null);
        void flushRetryQueue();
        resolve();
      };

      const onInitialError = (err: Error) => {
        setStatus("error");
        setError(err.message);
        reject(err);
      };

      socket.once("connect", onInitialConnect);
      socket.once("connect_error", onInitialError);

      socket.on("connect", () => {
        setStatus("connected");
        setError(null);
        void flushRetryQueue();
      });

      socket.on("disconnect", () => {
        setStatus("disconnected");
      });

      socket.io.on("reconnect_attempt", () => {
        setStatus("reconnecting");
      });

      socket.on("connect_error", (err) => {
        setStatus("error");
        setError(err.message);
      });

      socket.on("meeting:processing", () => {
        setMeetingStatus("processing");
      });

      socket.on("meeting:completed", () => {
        setMeetingStatus("completed");
      });

      socket.on("meeting:error", (payload: { error?: string }) => {
        setMeetingStatus("error");
        if (payload?.error) {
          setError(payload.error);
        }
      });

      socket.on("stt:ready", () => {
        setSttStatus("ready");
      });

      socket.on("stt:interim", (payload: { text?: string }) => {
        if (payload?.text) {
          setInterimText(payload.text);
        }
      });

      socket.on("transcript:final", (segment: FinalTranscriptSegment) => {
        setInterimText("");
        setFinalSegments((prev) =>
          prev.some((s) => s.segmentId === segment.segmentId)
            ? prev
            : [...prev, segment]
        );
      });

      socket.on("stt:error", (payload: { error?: string }) => {
        setSttStatus("error");
        if (payload?.error) {
          setError(payload.error);
        }
      });

      socket.on("stt:closed", () => {
        setSttStatus("idle");
      });

      socketRef.current = socket;
    });
  }, [authToken, flushRetryQueue, userId]);

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setStatus("disconnected");
  }, []);

  const joinMeeting = useCallback(
    async (meetingId: string) => {
      return emitWithAck("meeting:join", { meetingId });
    },
    [emitWithAck]
  );

  const startMeeting = useCallback(
    async (meetingId: string) => {
      const ack = await emitWithAck("meeting:start", { meetingId });
      if (ack.ok) {
        setMeetingStatus("recording");
      } else if (ack.error) {
        setError(ack.error);
      }
      return ack;
    },
    [emitWithAck]
  );

  const stopMeeting = useCallback(
    async (meetingId: string) => {
      await flushRetryQueue();
      const ack = await emitWithAck("meeting:stop", { meetingId });
      if (!ack.ok && ack.error) {
        setError(ack.error);
      }
      return ack;
    },
    [emitWithAck, flushRetryQueue]
  );

  const sendFinalTranscript = useCallback(
    async (segment: FinalTranscriptSegment) => {
      const ack = await emitWithAck("transcript:final", segment);
      if (!ack.ok) {
        retryQueueRef.current.push(segment);
        setPendingCount(retryQueueRef.current.length);
      }
      return ack;
    },
    [emitWithAck]
  );

  const startStt = useCallback(
    async (meetingId: string) => {
      setSttStatus("connecting");
      setInterimText("");
      setFinalSegments([]);
      const ack = await emitWithAck("stt:start", { meetingId });
      if (!ack.ok && ack.error) {
        setSttStatus("error");
        setError(ack.error);
      }
      return ack;
    },
    [emitWithAck]
  );

  const sendAudioChunk = useCallback(
    (meetingId: string, audioBase64: string) => {
      const socket = socketRef.current;
      if (!socket || !socket.connected) return;
      socket.emit("stt:audio", { meetingId, audioBase64 });
    },
    []
  );

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    status,
    sttStatus,
    interimText,
    finalSegments,
    meetingStatus,
    error,
    pendingCount,
    connect,
    disconnect,
    joinMeeting,
    startMeeting,
    stopMeeting,
    startStt,
    sendAudioChunk,
    sendFinalTranscript,
  };
}
