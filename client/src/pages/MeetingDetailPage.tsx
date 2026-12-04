import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  ListChecks,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import api from "@/services/api";

interface ActionItem {
  text: string;
  assignee?: string | null;
  dueDate?: string | null;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  completed: boolean;
}

interface MeetingNotesData {
  summary: string;
  keyPoints: string[];
  decisions: string[];
  actionItems: ActionItem[];
  pdfUrl?: string | null;
}

const PRIORITY_STYLES: Record<ActionItem["priority"], string> = {
  LOW: "border-slate-700 bg-slate-800/80 text-slate-300",
  MEDIUM: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  HIGH: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  URGENT: "border-rose-500/30 bg-rose-500/10 text-rose-300",
};

export default function MeetingDetailPage() {
  const { meetingId } = useParams<{ meetingId: string }>();
  const [notes, setNotes] = useState<MeetingNotesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!meetingId) return;
    let active = true;

    api
      .get<{ notes: MeetingNotesData }>(`/meetings/${meetingId}/notes`)
      .then((res) => {
        if (active) {
          setNotes(res.data.notes);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err?.response?.data?.error ?? "Notes not generated yet for this meeting."
          );
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [meetingId]);

  return (
    <AppShell
      title={`Meeting: ${meetingId ?? ""}`}
      subtitle="AI-generated summary, key points, decisions, action items, and PDF."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/meetings"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Meetings
          </Link>

          {notes?.pdfUrl && (
            <a
              href={notes.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-sky-400"
            >
              <Download className="h-4 w-4" />
              Download PDF
            </a>
          )}
        </div>

        {loading && (
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-8 text-sm text-slate-400">
            Loading meeting intelligence...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-8">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-sky-400" />
              <p className="text-sm text-slate-300">{error}</p>
            </div>
          </div>
        )}

        {!loading && notes && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-6">
              <div className="flex items-center gap-2 text-sky-400">
                <Sparkles className="h-4 w-4" />
                <h2 className="text-sm font-semibold uppercase tracking-wider">
                  Summary
                </h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                {notes.summary}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-6">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                  Key Points
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-200">
                  {notes.keyPoints.map((kp, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                      <span>{kp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-6">
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <h3 className="text-sm font-semibold uppercase tracking-wider">
                    Decisions
                  </h3>
                </div>
                <ul className="mt-3 space-y-2 text-sm text-slate-200">
                  {notes.decisions.map((d, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-6">
              <div className="flex items-center gap-2 text-amber-400">
                <ListChecks className="h-4 w-4" />
                <h3 className="text-sm font-semibold uppercase tracking-wider">
                  Action Items
                </h3>
              </div>
              <div className="mt-4 space-y-3">
                {notes.actionItems.map((item, i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3"
                  >
                    <div>
                      <p className="text-sm text-slate-100">{item.text}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {item.assignee ? `Assignee: ${item.assignee}` : "Unassigned"}
                        {item.dueDate ? ` · Due: ${item.dueDate}` : ""}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${PRIORITY_STYLES[item.priority]}`}
                    >
                      {item.priority}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
