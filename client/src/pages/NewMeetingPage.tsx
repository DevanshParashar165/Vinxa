import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Mic,
  Square,
  Radio,
  AlertCircle,
  FileText,
  Loader2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useMicrophone } from "@/hooks/useMicrophone";
import { useVinxaSocket } from "@/hooks/useVinxaSocket";
import { getDevSocketIdentity } from "@/lib/devIdentity";
import api from "@/services/api";

export default function NewMeetingPage() {
  const [meetingId, setMeetingId] = useState<string>("");
  const activeMeetingIdRef = useRef<string>("");
  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const [stoppingMeeting, setStoppingMeeting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const devIdentity = useMemo(() => getDevSocketIdentity(), []);

  const vinxaSocket = useVinxaSocket({
    userId: devIdentity.userId,
    authToken: devIdentity.authToken,
  });

  const mic = useMicrophone({
    onAudioChunk: (base64Pcm16) => {
      if (activeMeetingIdRef.current) {
        vinxaSocket.sendAudioChunk(activeMeetingIdRef.current, base64Pcm16);
      }
    },
  });

  const isRecording = mic.status === "recording";

  const handleStart = async () => {
    setCreateError(null);
    setCreatingMeeting(true);
    try {
      let activeId = meetingId;
      if (!activeId) {
        const { data } = await api.post<{ meeting: { _id: string } }>(
          "/meetings",
          {
            title: `Live Meeting ${new Date().toLocaleTimeString()}`,
            status: "recording",
          }
        );
        activeId = data.meeting._id;
        setMeetingId(activeId);
      }
      activeMeetingIdRef.current = activeId;

      await vinxaSocket.connect();
      await vinxaSocket.startMeeting(activeId);
      await vinxaSocket.startStt(activeId);
      await mic.start();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Failed to start meeting."
      );
      mic.stop();
    } finally {
      setCreatingMeeting(false);
    }
  };

  const handleStop = async () => {
    setStoppingMeeting(true);
    try {
      mic.stop();
      if (activeMeetingIdRef.current) {
        await vinxaSocket.stopMeeting(activeMeetingIdRef.current);
      }
    } finally {
      setStoppingMeeting(false);
    }
  };

  const activeError = createError || mic.error || vinxaSocket.error;

  return (
    <AppShell
      title="New Live Meeting"
      subtitle="Real-time GNANI Prisma STT (PCM16 16kHz mono)."
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#6D5AE6]/20 bg-[#6D5AE6]/10 text-[#6D5AE6]">
                <Mic className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#172033]">
                  Live Transcription Session
                </h2>
                <p className="text-xs text-[#64748B]">
                  Mic:{" "}
                  <span className="font-medium text-[#172033]">
                    {mic.status}
                  </span>{" "}
                  · GNANI STT:{" "}
                  <span className="font-medium text-[#172033]">
                    {vinxaSocket.sttStatus}
                  </span>{" "}
                  · Socket:{" "}
                  <span className="font-medium text-[#172033]">
                    {vinxaSocket.status}
                  </span>
                  {vinxaSocket.meetingStatus === "processing" && (
                    <span className="ml-2 inline-flex items-center gap-1 text-[#F59E0B]">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Generating AI notes...
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!isRecording ? (
                <button
                  type="button"
                  disabled={creatingMeeting || stoppingMeeting}
                  onClick={handleStart}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#6D5AE6] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#5b48d6] disabled:opacity-60"
                >
                  <Radio className="h-4 w-4" />
                  {creatingMeeting ? "Starting..." : "Start Recording"}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={stoppingMeeting}
                  onClick={handleStop}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#EF4444] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#dc2626] disabled:opacity-60"
                >
                  <Square className="h-4 w-4" />
                  {stoppingMeeting ? "Finalizing..." : "Stop Recording"}
                </button>
              )}

              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E8EAF2] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#172033] hover:bg-[#F8FAFC]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Link>

              {vinxaSocket.meetingStatus === "completed" && meetingId && (
                <Link
                  to={`/meetings/${meetingId}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#15803d]"
                >
                  <FileText className="h-4 w-4" />
                  View Notes &amp; PDF
                </Link>
              )}
            </div>
          </div>

          {activeError && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#EF4444]/25 bg-[#EF4444]/5 px-4 py-3 text-sm text-[#EF4444]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{activeError}</span>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-6 shadow-xs">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Live Transcript
          </h3>

          <div className="mt-4 space-y-3">
            {vinxaSocket.finalSegments.length === 0 &&
              !vinxaSocket.interimText && (
                <p className="text-sm text-[#64748B]">
                  {isRecording
                    ? "Listening... Speak into your microphone."
                    : 'Click "Start Recording" and speak into your microphone.'}
                </p>
              )}

            {vinxaSocket.finalSegments.map((seg) => (
              <div
                key={seg.segmentId}
                className="rounded-lg border border-[#E8EAF2] bg-[#F8FAFC] p-3.5 text-sm text-[#172033]"
              >
                <p>{seg.text}</p>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Segment {seg.segmentId.slice(0, 8)} ·{" "}
                  {(seg.startTimeMs / 1000).toFixed(1)}s –{" "}
                  {(seg.endTimeMs / 1000).toFixed(1)}s
                </p>
              </div>
            ))}

            {vinxaSocket.interimText && (
              <div className="rounded-lg border border-[#8B7CF6]/30 bg-[#6D5AE6]/5 p-3.5 text-sm italic text-[#6D5AE6]">
                {vinxaSocket.interimText}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
