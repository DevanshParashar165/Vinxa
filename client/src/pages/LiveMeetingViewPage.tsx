import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  FileText,
  Loader2,
  Radio,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useVinxaSocket } from "@/hooks/useVinxaSocket";
import type { FinalTranscriptSegment } from "@/hooks/useGeminiLiveStt";
import { getDevSocketIdentity } from "@/lib/devIdentity";
import api from "@/services/api";

interface MeetingInfo {
  _id: string;
  title: string;
  status: "scheduled" | "recording" | "processing" | "completed" | "failed";
  startedAt?: string | null;
}

export default function LiveMeetingViewPage() {
  const { meetingId } = useParams<{ meetingId: string }>();
  const [meeting, setMeeting] = useState<MeetingInfo | null>(null);
  const [persistedSegments, setPersistedSegments] = useState<
    FinalTranscriptSegment[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const devIdentity = useMemo(() => getDevSocketIdentity(), []);
  const vinxaSocket = useVinxaSocket({
    userId: devIdentity.userId,
    authToken: devIdentity.authToken,
  });

  useEffect(() => {
    if (!meetingId) return;
    let active = true;

    Promise.all([
      api.get<{ meeting: MeetingInfo }>(`/meetings/${meetingId}`),
      api.get<{ segments: FinalTranscriptSegment[] }>(
        `/meetings/${meetingId}/transcript`
      ),
    ])
      .then(([mRes, tRes]) => {
        if (!active) return;
        setMeeting(mRes.data.meeting);
        setPersistedSegments(tRes.data.segments ?? []);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err?.response?.data?.error ?? "Failed to load live meeting."
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [meetingId]);

  useEffect(() => {
    if (!meetingId) return;
    void vinxaSocket.connect().then(() => vinxaSocket.joinMeeting(meetingId));
    return () => {
      vinxaSocket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meetingId]);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const allSegments = useMemo(() => {
    const map = new Map<string, FinalTranscriptSegment>();
    for (const seg of persistedSegments) {
      map.set(seg.segmentId, seg);
    }
    for (const seg of vinxaSocket.finalSegments) {
      map.set(seg.segmentId, seg);
    }
    return Array.from(map.values()).sort(
      (a, b) => a.startTimeMs - b.startTimeMs
    );
  }, [persistedSegments, vinxaSocket.finalSegments]);

  const elapsed = useMemo(() => {
    if (!meeting?.startedAt) return "0m 0s";
    const sec = Math.max(
      0,
      Math.floor((Date.now() - new Date(meeting.startedAt).getTime()) / 1000)
    );
    return `${Math.floor(sec / 60)}m ${sec % 60}s`;
  }, [meeting?.startedAt]);

  const effectiveStatus =
    vinxaSocket.meetingStatus !== "idle"
      ? vinxaSocket.meetingStatus
      : meeting?.status ?? "recording";

  return (
    <AppShell
      title={meeting?.title ?? "Live Meeting"}
      subtitle="Real-time viewer (read-only transcript stream)."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/meetings/live"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E8EAF2] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#172033] hover:bg-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Live Meetings
          </Link>

          {effectiveStatus === "completed" && meetingId && (
            <Link
              to={`/meetings/${meetingId}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#15803d]"
            >
              <FileText className="h-4 w-4" />
              View Notes &amp; PDFs
            </Link>
          )}
        </div>

        {(error || vinxaSocket.error) && (
          <div className="flex items-center gap-2 rounded-xl border border-[#EF4444]/25 bg-[#EF4444]/5 p-4 text-sm text-[#EF4444]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error || vinxaSocket.error}</span>
          </div>
        )}

        <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6D5AE6]/25 bg-[#6D5AE6]/10 px-3 py-1 text-xs font-medium text-[#6D5AE6]">
                {effectiveStatus === "processing" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Radio className="h-3.5 w-3.5" />
                )}
                {effectiveStatus}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                <Clock className="h-3.5 w-3.5" />
                Elapsed: {elapsed}
              </span>
            </div>
            <span className="text-xs text-[#64748B]">
              Socket:{" "}
              <strong className="text-[#172033]">{vinxaSocket.status}</strong>
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-6 shadow-xs">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Live Transcript
          </h3>

          {loading ? (
            <p className="mt-4 text-sm text-[#64748B]">
              Loading transcript history...
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {allSegments.length === 0 && !vinxaSocket.interimText && (
                <p className="text-sm text-[#64748B]">
                  Waiting for finalized transcript segments...
                </p>
              )}

              {allSegments.map((seg) => (
                <div
                  key={seg.segmentId}
                  className="rounded-lg border border-[#E8EAF2] bg-[#F8FAFC] p-3.5 text-sm text-[#172033]"
                >
                  <p>{seg.text}</p>
                  <p className="mt-1 text-[11px] text-[#64748B]">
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
          )}
        </div>
      </div>
    </AppShell>
  );
}
