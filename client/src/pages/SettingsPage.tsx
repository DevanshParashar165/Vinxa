import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Settings } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

export default function SettingsPage() {
  return (
    <AppShell
      title="Settings"
      subtitle="Configure your Vinxa workspace, audio defaults, and integrations."
    >
      <div className="mx-auto max-w-4xl">
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Workspace Preferences
              </h2>
              <p className="text-xs text-slate-400">
                Audio source defaults, transcription language, and sharing
                policies.
              </p>
            </div>
          </div>

          <div className="mt-6">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Overview
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
