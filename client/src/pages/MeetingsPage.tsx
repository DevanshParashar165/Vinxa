import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mic, Video } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  MeetingCard,
  type MeetingListItem,
} from "@/components/dashboard/MeetingCard";
import { CreateVideoMeetingModal } from "@/components/meeting/CreateVideoMeetingModal";
import api from "@/services/api";

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  useEffect(() => {
    api
      .get<{ meetings: MeetingListItem[] }>("/meetings")
      .then((res) => setMeetings(res.data.meetings ?? []))
      .catch(() => setMeetings([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = meetings.filter((m) =>
    m.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <AppShell
      title="All Meetings"
      subtitle="Browse and manage your recorded meetings and transcripts."
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E8EAF2] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#172033] hover:bg-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Overview
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setVideoModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#6D5AE6]/30 bg-[#6D5AE6]/5 px-4 py-2 text-sm font-medium text-[#6D5AE6] hover:bg-[#6D5AE6]/10"
            >
              <Video className="h-4 w-4" />
              Create Video Meeting
            </button>

            <Link
              to="/meetings/new"
              className="inline-flex items-center gap-2 rounded-lg bg-[#6D5AE6] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#5b48d6]"
            >
              <Mic className="h-4 w-4" />
              Start Recording
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-5"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E8EAF2] bg-[#FFFFFF] p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#6D5AE6]/10 text-[#6D5AE6]">
              <Video className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#172033]">
              No meetings found
            </h3>
            <p className="mt-1 text-sm text-[#64748B]">
              Start a new recording to see your meetings here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((m) => (
              <MeetingCard key={m._id} meeting={m} />
            ))}
          </div>
        )}
      </div>

      <CreateVideoMeetingModal
        isOpen={videoModalOpen}
        onClose={() => setVideoModalOpen(false)}
      />
    </AppShell>
  );
}
