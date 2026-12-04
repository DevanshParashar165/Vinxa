import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Video } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

export default function MeetingsPage() {
  return (
    <AppShell
      title="All Meetings"
      subtitle="Browse and manage your recorded meetings and transcripts."
    >
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-sky-400">
            <Video className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-white">
            Meeting History
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-400">
            Your full searchable archive of recorded meetings will appear here.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Overview
            </Link>
            <Link
              to="/meetings/new"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-400"
            >
              Start Recording
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
