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
import type { FinalTranscriptSegment } from "@/hooks/useGeminiLiveStt";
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
  summaryPdfUrl?: string | null;
}

const PRIORITY_STYLES: Record<ActionItem["priority"], string> = {
  LOW: "border-[#E8EAF2] bg-[#F8FAFC] text-[#64748B]",
  MEDIUM: "border-[#6D5AE6]/25 bg-[#6D5AE6]/10 text-[#6D5AE6]",
  HIGH: "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]",
  URGENT: "border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]",
};

export default function MeetingDetailPage() {
  const { meetingId } = useParams<{ meetingId: string }>();
  const [notes, setNotes] = useState<MeetingNotesData | null>(null);
  const [segments, setSegments] = useState<FinalTranscriptSegment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!meetingId) return;
    let active = true;

    Promise.allSettled([
      api.get<{ notes: MeetingNotesData }>(`/meetings/${meetingId}/notes`),
      api.get<{ segments: FinalTranscriptSegment[] }>(
        `/meetings/${meetingId}/transcript`
      ),
    ]).then(([notesRes, transcriptRes]) => {
      if (!active) return;

      if (notesRes.status === "fulfilled") {
        setNotes(notesRes.value.data.notes);
      } else {
        setError("Notes not generated yet for this meeting.");
      }

      if (transcriptRes.status === "fulfilled") {
        setSegments(transcriptRes.value.data.segments ?? []);
      }

      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [meetingId]);

  return (
    <AppShell
      title={`Meeting: ${meetingId ?? ""}`}
      subtitle="Full transcript, AI summary, key points, decisions, action items, and PDFs."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/meetings"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E8EAF2] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#172033] hover:bg-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Meetings
          </Link>

          {meetingId && (
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={`/api/meetings/${meetingId}/transcript/pdf`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-[#6D5AE6]/30 bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#6D5AE6] shadow-xs hover:bg-[#6D5AE6]/5"
              >
                <Download className="h-4 w-4" />
                Download Full Transcript
              </a>

              {notes && (
                <a
                  href={`/api/meetings/${meetingId}/summary/pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#6D5AE6] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#5b48d6]"
                >
                  <Download className="h-4 w-4" />
                  Download AI Summary
                </a>
              )}
            </div>
          )}
        </div>

        {loading && (
          <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-8 text-sm text-[#64748B]">
            Loading meeting intelligence...
          </div>
        )}

        {!loading && error && !notes && (
          <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-8 shadow-xs">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-[#6D5AE6]" />
              <p className="text-sm text-[#64748B]">{error}</p>
            </div>
          </div>
        )}

        {!loading && notes && (
          <div className="space-y-6">
            <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-6 shadow-xs">
              <div className="flex items-center gap-2 text-[#6D5AE6]">
                <Sparkles className="h-4 w-4" />
                <h2 className="text-xs font-semibold uppercase tracking-wider">
                  Executive Summary
                </h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#172033]">
                {notes.summary}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-6 shadow-xs">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Key Points
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-[#172033]">
                  {notes.keyPoints.map((kp, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6D5AE6]" />
                      <span>{kp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-6 shadow-xs">
                <div className="flex items-center gap-2 text-[#16A34A]">
                  <CheckCircle2 className="h-4 w-4" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider">
                    Decisions
                  </h3>
                </div>
                <ul className="mt-3 space-y-2 text-sm text-[#172033]">
                  {notes.decisions.map((d, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#16A34A]" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-6 shadow-xs">
              <div className="flex items-center gap-2 text-[#F59E0B]">
                <ListChecks className="h-4 w-4" />
                <h3 className="text-xs font-semibold uppercase tracking-wider">
                  Action Items
                </h3>
              </div>
              <div className="mt-4 space-y-3">
                {notes.actionItems.map((item, i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E8EAF2] bg-[#F8FAFC] p-3.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#172033]">
                        {item.text}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {item.assignee
                          ? `Assignee: ${item.assignee}`
                          : "Unassigned"}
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

        {!loading && (
          <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-6 shadow-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Full Transcript ({segments.length} segments)
            </h3>
            <div className="mt-4 space-y-3">
              {segments.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No finalized transcript segments recorded.
                </p>
              ) : (
                segments.map((seg) => (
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
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
