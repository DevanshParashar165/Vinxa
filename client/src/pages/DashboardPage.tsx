import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Link2,
  Mic,
  RefreshCw,
  Video,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import {
  MeetingCard,
  type MeetingListItem,
} from "@/components/dashboard/MeetingCard";
import { CreateVideoMeetingModal } from "@/components/meeting/CreateVideoMeetingModal";
import api from "@/services/api";
import type { DashboardStat } from "@/types/meeting";

export default function DashboardPage() {
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [inviteInput, setInviteInput] = useState("");

  const handleJoinByInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = inviteInput.trim();
    if (!raw) return;
    const token = raw.includes("/meet/") ? raw.split("/meet/").pop() ?? raw : raw;
    if (token) {
      navigate(`/meet/${token}`);
    }
  };

  const fetchMeetings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ meetings: MeetingListItem[] }>(
        "/meetings"
      );
      setMeetings(data.meetings ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load meetings from the server."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMeetings();
  }, [fetchMeetings]);

  const filteredMeetings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return meetings;
    return meetings.filter((m) => m.title.toLowerCase().includes(q));
  }, [meetings, searchQuery]);

  const stats: DashboardStat[] = useMemo(() => {
    const total = meetings.length;
    const completed = meetings.filter((m) => m.status === "completed").length;
    const active = meetings.filter(
      (m) => m.status === "recording" || m.status === "processing"
    ).length;
    const totalSeconds = meetings.reduce(
      (acc, m) => acc + (m.duration ?? 0),
      0
    );
    const hours = (totalSeconds / 3600).toFixed(1);
    const shared = meetings.filter((m) => Boolean(m.shareToken)).length;

    return [
      {
        id: "total-meetings",
        label: "Total Meetings",
        value: String(total),
        change: `${completed} completed`,
        trend: "neutral",
      },
      {
        id: "hours-recorded",
        label: "Hours Recorded",
        value: `${hours}h`,
        change: `${active} active`,
        trend: "neutral",
      },
      {
        id: "action-items",
        label: "Completed",
        value: String(completed),
        change: total > 0 ? `${Math.round((completed / total) * 100)}%` : "0%",
        trend: "up",
      },
      {
        id: "shared-notes",
        label: "Shared Notes",
        value: String(shared),
        change: "Public links",
        trend: "neutral",
      },
    ];
  }, [meetings]);

  return (
    <AppShell
      title="Overview"
      subtitle="Your real-time meeting intelligence workspace."
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="space-y-8">
        {/* Video Meeting Quick Actions */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-5 shadow-xs">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setVideoModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#6D5AE6] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#5b48d6]"
            >
              <Video className="h-4 w-4" />
              Create Video Meeting
            </button>

            <Link
              to="/meetings/live"
              className="inline-flex items-center gap-2 rounded-lg border border-[#E8EAF2] bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#E8EAF2]/60"
            >
              Live Meetings
            </Link>
          </div>

          <form
            onSubmit={handleJoinByInvite}
            className="flex w-full items-center gap-2 sm:w-auto"
          >
            <div className="relative flex-1 sm:w-64">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                placeholder="Paste invite link or token..."
                className="w-full rounded-lg border border-[#E8EAF2] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#172033] placeholder-[#64748B] outline-none focus:border-[#6D5AE6] focus:bg-[#FFFFFF]"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg border border-[#6D5AE6]/30 bg-[#6D5AE6]/5 px-3.5 py-2 text-sm font-medium text-[#6D5AE6] hover:bg-[#6D5AE6]/10"
            >
              Join
            </button>
          </form>
        </section>

        {/* Stats */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-5"
              />
            ))}
          </div>
        ) : (
          <DashboardStats stats={stats} />
        )}

        {/* Recent Meetings */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#172033]">
                Recent Meetings
              </h2>
              <p className="text-sm text-[#64748B]">
                Live recordings, transcripts, and AI-generated notes.
              </p>
            </div>
            <Link
              to="/meetings"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6D5AE6] hover:text-[#5b48d6]"
            >
              <span>View all</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {error && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#EF4444]/25 bg-[#EF4444]/5 p-5 text-sm text-[#EF4444]">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => void fetchMeetings()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/30 bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#EF4444] hover:bg-[#EF4444]/10"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}

          {loading && !error && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-36 animate-pulse rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-5"
                />
              ))}
            </div>
          )}

          {!loading && !error && filteredMeetings.length === 0 && (
            <div className="rounded-xl border border-dashed border-[#E8EAF2] bg-[#FFFFFF] p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#6D5AE6]/10 text-[#6D5AE6]">
                <Video className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#172033]">
                {searchQuery
                  ? "No matching meetings"
                  : "No meetings recorded yet"}
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                {searchQuery
                  ? "Try adjusting your search query."
                  : "Start a live meeting to capture real-time transcripts and AI notes."}
              </p>
              {!searchQuery && (
                <Link
                  to="/meetings/new"
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#6D5AE6] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#5b48d6]"
                >
                  <Mic className="h-4 w-4" />
                  Start Recording
                </Link>
              )}
            </div>
          )}

          {!loading && !error && filteredMeetings.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredMeetings.slice(0, 6).map((meeting) => (
                <MeetingCard key={meeting._id} meeting={meeting} />
              ))}
            </div>
          )}
        </section>
      </div>

      <CreateVideoMeetingModal
        isOpen={videoModalOpen}
        onClose={() => setVideoModalOpen(false)}
      />
    </AppShell>
  );
}
