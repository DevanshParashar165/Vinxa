import { useCallback, useRef, useState } from "react";
import api from "@/services/api";
import type { FinalTranscriptSegment } from "./useGeminiLiveStt";

const SAMPLE_RATE = 16000;
const CHUNK_BYTES_THRESHOLD = SAMPLE_RATE * 2 * 5; // 5 seconds of PCM16 mono

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function wrapPcm16AsWav(pcmBytes: Uint8Array, sampleRate = SAMPLE_RATE): Uint8Array {
  const wav = new Uint8Array(44 + pcmBytes.byteLength);
  const view = new DataView(wav.buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      wav[offset + i] = str.charCodeAt(i);
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcmBytes.byteLength, true);
  writeStr(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, pcmBytes.byteLength, true);
  wav.set(pcmBytes, 44);

  return wav;
}

export function useChunkedStt() {
  const [finalSegments, setFinalSegments] = useState<FinalTranscriptSegment[]>(
    []
  );
  const [processingChunks, setProcessingChunks] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const meetingIdRef = useRef<string>("");
  const bufferRef = useRef<Uint8Array[]>([]);
  const bufferBytesRef = useRef<number>(0);
  const sessionStartMsRef = useRef<number>(0);
  const segmentStartMsRef = useRef<number>(0);
  const inFlightRef = useRef<Promise<void>[]>([]);

  const startSession = useCallback((meetingId: string) => {
    meetingIdRef.current = meetingId;
    bufferRef.current = [];
    bufferBytesRef.current = 0;
    sessionStartMsRef.current = Date.now();
    segmentStartMsRef.current = 0;
    setFinalSegments([]);
    setError(null);
  }, []);

  const uploadChunk = useCallback((pcmChunks: Uint8Array[], totalBytes: number) => {
    const meetingId = meetingIdRef.current;
    if (!meetingId || totalBytes === 0) return;

    const merged = new Uint8Array(totalBytes);
    let offset = 0;
    for (const c of pcmChunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }

    const wavBytes = wrapPcm16AsWav(merged);
    const audioBase64 = bytesToBase64(wavBytes);
    const startTimeMs = segmentStartMsRef.current;
    const endTimeMs = Date.now() - sessionStartMsRef.current;
    segmentStartMsRef.current = endTimeMs;
    const segmentId = crypto.randomUUID();

    setProcessingChunks((n) => n + 1);

    const reqPromise = api
      .post<{ segment: FinalTranscriptSegment | null }>("/stt/transcribe", {
        meetingId,
        segmentId,
        audioBase64,
        mimeType: "audio/wav",
        startTimeMs,
        endTimeMs,
      })
      .then((res) => {
        if (res.data.segment) {
          setFinalSegments((prev) => [...prev, res.data.segment!]);
        }
      })
      .catch((err) => {
        setError(
          err?.response?.data?.error ??
            (err instanceof Error ? err.message : "Transcription request failed")
        );
      })
      .finally(() => {
        setProcessingChunks((n) => Math.max(0, n - 1));
      });

    inFlightRef.current.push(reqPromise);
  }, []);

  const pushAudioChunk = useCallback(
    (base64Pcm16: string) => {
      const bytes = base64ToBytes(base64Pcm16);
      bufferRef.current.push(bytes);
      bufferBytesRef.current += bytes.byteLength;

      if (bufferBytesRef.current >= CHUNK_BYTES_THRESHOLD) {
        const chunksToSend = bufferRef.current;
        const bytesToSend = bufferBytesRef.current;
        bufferRef.current = [];
        bufferBytesRef.current = 0;
        uploadChunk(chunksToSend, bytesToSend);
      }
    },
    [uploadChunk]
  );

  const flush = useCallback(async () => {
    if (bufferBytesRef.current > 0) {
      const chunksToSend = bufferRef.current;
      const bytesToSend = bufferBytesRef.current;
      bufferRef.current = [];
      bufferBytesRef.current = 0;
      uploadChunk(chunksToSend, bytesToSend);
    }
    await Promise.allSettled(inFlightRef.current);
    inFlightRef.current = [];
  }, [uploadChunk]);

  return {
    finalSegments,
    processingChunks,
    error,
    startSession,
    pushAudioChunk,
    flush,
  };
}
