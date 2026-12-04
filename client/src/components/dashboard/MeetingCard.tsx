import React from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  Users,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Radio,
} from "lucide-react";

export interface MeetingListItem {
  _id: string;
  title: string;
  status: "scheduled" | "recording" | "processing" | "completed" | "failed";
  duration?: number;
  participants?: string[];
  createdAt?: string;
  shareToken?: string | null;
}

export interface MeetingCardProps {
  meeting: MeetingListItem;
}

const STATUS_CONFIG: Record<
  MeetingListItem["status"],
  {
    label: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  completed: {
    label: "Completed",
    badgeClass: "border-[#16A34A]/20 bg-[#16A34A]/10 text-[#16A34A]",
    icon: CheckCircle2,
  },
  recording: {
    label: "Recording",
    badgeClass: "border-[#EF4444]/20 bg-[#EF4444]/10 text-[#EF4444]",
    icon: Radio,
  },
  processing: {
    label: "Processing",
    badgeClass: "border-[#F59E0B]/20 bg-[#F59E0B]/10 text-[#F59E0B]",
    icon: Loader2,
  },
  scheduled: {
    label: "Scheduled",
    badgeClass: "border-[#E8EAF2] bg-[#F8FAFC] text-[#64748B]",
    icon: Calendar,
  },
  failed: {
    label: "Attention",
    badgeClass: "border-[#EF4444]/20 bg-[#EF4444]/10 text-[#EF4444]",
    icon: AlertCircle,
  },
};

function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return "0m";
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function MeetingCard({ meeting }: MeetingCardProps) {
  const status = STATUS_CONFIG[meeting.status] ?? STATUS_CONFIG.scheduled;
  const StatusIcon = status.icon;
  const dateLabel = meeting.createdAt
    ? new Date(meeting.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Recent";

  return (
    <Link
      to={`/meetings/${meeting._id}`}
      className="group flex flex-col justify-between rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-5 shadow-xs transition-all hover:border-[#8B7CF6]/50 hover:shadow-sm"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${status.badgeClass}`}
          >
            <StatusIcon
              className={`h-3 w-3 ${
                meeting.status === "processing" ? "animate-spin" : ""
              }`}
            />
            {status.label}
          </span>
          <ArrowUpRight className="h-4 w-4 text-[#64748B] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#6D5AE6]" />
        </div>

        <h3 className="mt-3 line-clamp-1 text-base font-semibold text-[#172033] group-hover:text-[#6D5AE6]">
          {meeting.title}
        </h3>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#E8EAF2] pt-3 text-xs text-[#64748B]">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5" />
          {dateLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          {formatDuration(meeting.duration)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" />
          {meeting.participants?.length ?? 0}
        </span>
      </div>
    </Link>
  );
}
