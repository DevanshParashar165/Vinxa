import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/services/api";

export interface FinalTranscriptSegment {
  meetingId: string;
  segmentId: string;
  text: string;
  speakerId: string | null;
  startTimeMs: number;
  endTimeMs: number;
  status: "final";
}

export type SttConnectionStatus =
  | "disconnected"
  | "connecting"
  | "ready"
  | "error";

const GEMINI_WS_BASE =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained";

export function useGeminiLiveStt(
  meetingId: string,
  onFinalSegment?: (segment: FinalTranscriptSegment) => void
) {
  const [status, setStatus] = useState<SttConnectionStatus>("disconnected");
  const [error, setError] = useState<string | null>(null);
  const [interimText, setInterimText] = useState<string>("");
  const [finalSegments, setFinalSegments] = useState<FinalTranscriptSegment[]>(
    []
  );

  const wsRef = useRef<WebSocket | null>(null);
  const onFinalSegmentRef = useRef(onFinalSegment);
  onFinalSegmentRef.current = onFinalSegment;
  const activeMeetingIdRef = useRef(meetingId);
  activeMeetingIdRef.current = meetingId;
  const isReadyRef = useRef(false);
  const sessionStartMsRef = useRef<number>(0);
  const segmentStartMsRef = useRef<number>(0);
  const interimBufferRef = useRef<string>("");

  const disconnect = useCallback(() => {
    isReadyRef.current = false;
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setStatus("disconnected");
  }, []);

  const connect = useCallback(
    async (overrideMeetingId?: string) => {
      if (overrideMeetingId) {
        activeMeetingIdRef.current = overrideMeetingId;
      }
      setError(null);
      setStatus("connecting");
      isReadyRef.current = false;
      interimBufferRef.current = "";
      setInterimText("");

    try {
      const { data } = await api.post<{ token: string; model: string }>(
        "/stt/token"
      );

      const ws = new WebSocket(`${GEMINI_WS_BASE}?access_token=${data.token}`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            setup: {
              model: data.model || "models/gemini-3.5-transcribe-live",
              generationConfig: {
                responseModalities: ["TEXT"],
              },
            },
          })
        );
      };

      ws.onmessage = async (event) => {
        try {
          const raw =
            event.data instanceof Blob ? await event.data.text() : event.data;
          const msg = JSON.parse(raw as string);

          if (msg.setupComplete) {
            isReadyRef.current = true;
            sessionStartMsRef.current = Date.now();
            segmentStartMsRef.current = 0;
            setStatus("ready");
            return;
          }

          const parts = msg.serverContent?.modelTurn?.parts;
          const modelText = Array.isArray(parts)
            ? parts.map((p: { text?: string }) => p.text ?? "").join("")
            : "";
          const inputText =
            msg.serverContent?.inputTranscription?.text ??
            msg.serverContent?.outputTranscription?.text ??
            "";
          const chunkText = modelText || inputText;

          if (chunkText) {
            interimBufferRef.current += chunkText;
            setInterimText(interimBufferRef.current);
          }

          if (msg.serverContent?.turnComplete) {
            const finalizedText = interimBufferRef.current.trim();
            if (finalizedText) {
              const nowOffset = Date.now() - sessionStartMsRef.current;
              const segment: FinalTranscriptSegment = {
                meetingId: activeMeetingIdRef.current,
                segmentId: crypto.randomUUID(),
                text: finalizedText,
                speakerId: null,
                startTimeMs: segmentStartMsRef.current,
                endTimeMs: nowOffset,
                status: "final",
              };
              segmentStartMsRef.current = nowOffset;

              setFinalSegments((prev) => [...prev, segment]);
              onFinalSegmentRef.current?.(segment);
            }
            interimBufferRef.current = "";
            setInterimText("");
          }
        } catch (parseErr) {
          console.error("Failed to parse Gemini Live message:", parseErr);
        }
      };

      ws.onerror = () => {
        setError("Gemini Live WebSocket connection error.");
        setStatus("error");
      };

      ws.onclose = (ev) => {
        isReadyRef.current = false;
        if (ev.code !== 1000 && ev.code !== 1005) {
          setError(`Gemini Live closed (${ev.code}): ${ev.reason || "Session ended"}`);
          setStatus("error");
        } else {
          setStatus("disconnected");
        }
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to start live transcription.";
      setError(message);
      setStatus("error");
      throw err;
    }
  }, [meetingId]);

  const sendAudioChunk = useCallback((base64Pcm16: string) => {
    if (
      !isReadyRef.current ||
      !wsRef.current ||
      wsRef.current.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    wsRef.current.send(
      JSON.stringify({
        realtimeInput: {
          mediaChunks: [
            {
              mimeType: "audio/pcm;rate=16000",
              data: base64Pcm16,
            },
          ],
        },
      })
    );
  }, []);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    status,
    error,
    interimText,
    finalSegments,
    connect,
    disconnect,
    sendAudioChunk,
  };
}
