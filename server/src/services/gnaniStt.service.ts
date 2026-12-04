import WebSocket from "ws";
import { env } from "../config/env";

export interface GnaniTranscriptEvent {
  text: string;
  isFinal: boolean;
  speakerId?: string | null;
}

export interface GnaniStreamCallbacks {
  onReady: () => void;
  onTranscript: (event: GnaniTranscriptEvent) => void;
  onError: (message: string) => void;
  onClose: () => void;
}

export class GnaniSttSession {
  private ws: WebSocket | null = null;
  private isReady = false;

  constructor(private readonly callbacks: GnaniStreamCallbacks) {}

  connect(): void {
    if (!env.GNANI_API_KEY) {
      this.callbacks.onError("GNANI_API_KEY is not configured on the server");
      return;
    }

    const ws = new WebSocket(env.GNANI_WS_URL, {
      headers: {
        "x-api-key-id": env.GNANI_API_KEY,
        language_code: env.GNANI_LANGUAGE_CODE,
        model: env.GNANI_MODEL,
      },
    });

    this.ws = ws;

    ws.on("open", () => {
      this.isReady = true;
      this.callbacks.onReady();
    });

    ws.on("message", (data: WebSocket.RawData) => {
      try {
        const raw = data.toString("utf8");
        const msg = JSON.parse(raw) as Record<string, unknown>;

        const text =
          (typeof msg.transcript === "string" && msg.transcript) ||
          (typeof msg.text === "string" && msg.text) ||
          (typeof msg.asr === "string" && msg.asr) ||
          "";

        if (!text.trim()) return;

        const isFinal =
          msg.is_final === true ||
          msg.final === true ||
          msg.type === "final" ||
          msg.status === "final";

        const speakerId =
          typeof msg.speaker_id === "string" ? msg.speaker_id : null;

        this.callbacks.onTranscript({
          text: text.trim(),
          isFinal,
          speakerId,
        });
      } catch (err) {
        console.error(
          "GNANI message parse error:",
          err instanceof Error ? err.message : err
        );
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

  sendAudio(pcm16Buffer: Buffer): void {
    if (!this.isReady || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    this.ws.send(pcm16Buffer);
  }

  async close(): Promise<void> {
    this.isReady = false;
    if (!this.ws) return;

    const ws = this.ws;
    this.ws = null;

    if (ws.readyState === WebSocket.OPEN) {
      ws.close(1000, "Meeting stopped");
      await new Promise<void>((resolve) => setTimeout(resolve, 400));
    }
  }
}
