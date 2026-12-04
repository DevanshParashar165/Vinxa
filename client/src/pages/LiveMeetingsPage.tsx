import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  Clock,
  FileText,
  Loader2,
  Mic,
  Radio,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import api from "@/services/api";

interface LiveMeetingItem {
  _id: string;
  title: string;
  status: "recording" | "processing";
  startedAt?: string | null;
  hostId?: string | null;
  segmentCount?: number;
}

function formatElapsed(startedAt?: string | null): string {
  if (!startedAt) return "0m 0s";
  const sec = Math.max(
    0,
    Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)
  );
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}m ${rem}s`;
}

export default function LiveMeetingsPage() {
  const [meetings, setMeetings] = useState<LiveMeetingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const fetchLive = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ meetings: LiveMeetingItem[] }>(
        "/meetings/live"
      );
      setMeetings(data.meetings ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load live meetings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLive();
  }, [fetchLive]);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <AppShell
      title="Live Meetings"
      subtitle="Active recording and processing sessions."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => void fetchLive()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E8EAF2] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#172033] hover:bg-[#F8FAFC]"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>

          <Link
            to="/meetings/new"
            className="inline-flex items-center gap-2 rounded-lg bg-[#6D5AE6] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#5b48d6]"
          >
            <Mic className="h-4 w-4" />
            Start New Recording
          </Link>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-[#EF4444]/25 bg-[#EF4444]/5 p-5 text-sm text-[#EF4444]">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && !error && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-5"
              />
            ))}
          </div>
        )}

        {!loading && !error && meetings.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#E8EAF2] bg-[#FFFFFF] p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#6D5AE6]/10 text-[#6D5AE6]">
              <Radio className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#172033]">
              No live meetings right now
            </h3>
            <p className="mt-1 text-sm text-[#64748B]">
              Start a recording to see active meetings here in real time.
            </p>
          </div>
        )}

        {!loading && !error && meetings.length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {meetings.map((m) => (
              <div
                key={m._id}
                className="flex flex-col justify-between rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        m.status === "recording"
                          ? "border-[#EF4444]/25 bg-[#EF4444]/10 text-[#EF4444]"
                          : "border-[#F59E0B]/25 bg-[#F59E0B]/10 text-[#F59E0B]"
                      }`}
                    >
                      {m.status === "recording" ? (
                        <Radio className="h-3 w-3" />
                      ) : (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      )}
                      {m.status === "recording" ? "Recording" : "Processing"}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B]">
                      {m._id.slice(-8)}
                    </span>
                  </div>

                  <h3 className="mt-3 line-clamp-1 text-base font-semibold text-[#172033]">
                    {m.title}
                  </h3>
                </div>

                <div className="mt-4 space-y-2 border-t border-[#E8EAF2] pt-3 text-xs text-[#64748B]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Elapsed: {formatElapsed(m.startedAt)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" />
                      {m.segmentCount ?? 0} segments
                    </span>
                  </div>

                  <Link
                    to={`/meetings/live/${m._id}`}
                    className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#6D5AE6] px-3 py-2 text-xs font-medium text-white hover:bg-[#5b48d6]"
                  >
                    <span>Open Live Meeting</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
