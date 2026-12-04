import React from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  FileText,
  Users,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type { Meeting, MeetingStatus } from "@/types/meeting";

export interface MeetingCardProps {
  meeting: Meeting;
}

const STATUS_CONFIG: Record<
  MeetingStatus,
  {
    label: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  completed: {
    label: "Completed",
    badgeClass:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
    icon: CheckCircle2,
  },
  processing: {
    label: "Processing",
    badgeClass: "border-sky-500/20 bg-sky-500/10 text-sky-300",
    icon: Loader2,
  },
  scheduled: {
    label: "Scheduled",
    badgeClass: "border-slate-700 bg-slate-800/80 text-slate-300",
    icon: Calendar,
  },
  failed: {
    label: "Attention",
    badgeClass: "border-rose-500/20 bg-rose-500/10 text-rose-300",
    icon: AlertCircle,
  },
};

export function MeetingCard({ meeting }: MeetingCardProps) {
  const status = STATUS_CONFIG[meeting.status];
  const StatusIcon = status.icon;
  const visibleParticipants = meeting.participants.slice(0, 3);
  const extraCount = meeting.participants.length - visibleParticipants.length;

  return (
    <Link
      to={`/meetings/${meeting.id}`}
      className="group flex flex-col justify-between gap-4 rounded-xl border border-slate-800/80 bg-slate-900/60 p-5 transition-all hover:border-slate-700 hover:bg-slate-900/90 sm:flex-row sm:items-center"
    >
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="truncate text-base font-semibold text-white transition-colors group-hover:text-sky-300">
            {meeting.title}
          </h3>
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
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            {meeting.date} · {meeting.time}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            {meeting.duration}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-slate-500" />
            {meeting.participants.length} participants
          </span>
        </div>
      </div>

      {/* Right: Participants + View Notes */}
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <div className="flex -space-x-2">
          {visibleParticipants.map((p) => (
            <div
              key={p.id}
              title={p.name}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-900 bg-slate-800 text-[10px] font-semibold text-slate-200 ring-1 ring-slate-700/70"
            >
              {p.initials}
            </div>
          ))}
          {extraCount > 0 && (
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-900 bg-slate-800/90 text-[10px] font-medium text-slate-400 ring-1 ring-slate-700/70">
              +{extraCount}
            </div>
          )}
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors group-hover:border-sky-500/40 group-hover:bg-sky-500/10 group-hover:text-sky-300">
          <FileText className="h-3.5 w-3.5" />
          View Notes
          <ArrowUpRight className="h-3.5 w-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-300" />
        </span>
      </div>
    </Link>
  );
}
