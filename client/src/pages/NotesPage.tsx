import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Share2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

export default function SharedNotesIndexPage() {
  return (
    <AppShell
      title="Shared Notes"
      subtitle="Manage read-only meeting intelligence links."
    >
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-emerald-400">
            <Share2 className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-white">
            Shared Meeting Notes
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-400">
            Read-only links you generate for stakeholders will be listed here.
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Overview
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
