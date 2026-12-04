import { Link } from "react-router-dom";
import { ArrowLeft, Share2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

export default function NotesPage() {
  return (
    <AppShell
      title="Shared Notes"
      subtitle="Publicly shared meeting summaries and action items."
    >
      <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E8EAF2] bg-[#6D5AE6]/10 text-[#6D5AE6]">
            <Share2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#172033]">
              Shared Meeting Notes
            </h2>
            <p className="text-xs text-[#64748B]">
              Public share links and read-only meeting intelligence
            </p>
          </div>
        </div>

        <p className="mt-4 max-w-xl text-sm text-[#64748B]">
          Shareable meeting notes links will appear here once generated from a
          completed meeting.
        </p>

        <div className="mt-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E8EAF2] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#172033] hover:bg-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Overview
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
