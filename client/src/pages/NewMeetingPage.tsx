import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mic, Square, Radio, AlertCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useGeminiLiveStt } from "@/hooks/useGeminiLiveStt";
import { useMicrophone } from "@/hooks/useMicrophone";
import { useVinxaSocket } from "@/hooks/useVinxaSocket";

export default function NewMeetingPage() {
  const [meetingId] = useState(() => `live-${Date.now()}`);
  const vinxaSocket = useVinxaSocket({
    userId: "demo-host",
    authToken: "demo-token",
  });
  const stt = useGeminiLiveStt(meetingId, (segment) => {
    void vinxaSocket.sendFinalTranscript(segment);
  });
  const mic = useMicrophone({
    onAudioChunk: stt.sendAudioChunk,
  });

  const isRecording = mic.status === "recording";

  const handleStart = async () => {
    try {
      vinxaSocket.connect();
      await vinxaSocket.startMeeting(meetingId);
      await stt.connect();
      await mic.start();
    } catch {
      mic.stop();
      stt.disconnect();
    }
  };

  const handleStop = async () => {
    mic.stop();
    stt.disconnect();
    await vinxaSocket.stopMeeting(meetingId);
  };

  const activeError = mic.error || stt.error || vinxaSocket.error;

  return (
    <AppShell
      title="New Live Meeting"
      subtitle="Real-time Gemini Live speech-to-text (PCM16 16kHz mono)."
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-sky-500/20 bg-sky-500/10 text-sky-400">
                <Mic className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">
                  Live Transcription Session
                </h2>
                <p className="text-xs text-slate-400">
                  Mic: <span className="text-slate-200">{mic.status}</span> ·
                  Gemini Live: <span className="text-slate-200">{stt.status}</span> ·
                  Vinxa Socket: <span className="text-slate-200">{vinxaSocket.status}</span>
                  {vinxaSocket.pendingCount > 0 && (
                    <span className="text-amber-300"> ({vinxaSocket.pendingCount} queued)</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={handleStart}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-sky-400"
                >
                  <Radio className="h-4 w-4" />
                  Start Live Transcription
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStop}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white hover:bg-rose-400"
                >
                  <Square className="h-4 w-4" />
                  Stop Recording
                </button>
              )}

              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Link>
            </div>
          </div>

          {activeError && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{activeError}</span>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Live Transcript
          </h3>

          <div className="mt-4 space-y-3">
            {stt.finalSegments.length === 0 && !stt.interimText && (
              <p className="text-sm text-slate-500">
                Click &ldquo;Start Live Transcription&rdquo; and speak into your
                microphone.
              </p>
            )}

            {stt.finalSegments.map((seg) => (
              <div
                key={seg.segmentId}
                className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-sm text-slate-100"
              >
                <p>{seg.text}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Segment {seg.segmentId.slice(0, 8)} ·{" "}
                  {(seg.startTimeMs / 1000).toFixed(1)}s –{" "}
                  {(seg.endTimeMs / 1000).toFixed(1)}s
                </p>
              </div>
            ))}

            {stt.interimText && (
              <div className="rounded-lg border border-sky-500/20 bg-sky-500/5 p-3 text-sm italic text-sky-200">
                {stt.interimText}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
