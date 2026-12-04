import { Link } from "react-router-dom";
import { ArrowLeft, Settings } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

export default function SettingsPage() {
  return (
    <AppShell
      title="Settings"
      subtitle="Manage your workspace, audio preferences, and integrations."
    >
      <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E8EAF2] bg-[#6D5AE6]/10 text-[#6D5AE6]">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#172033]">
              Workspace Settings
            </h2>
            <p className="text-xs text-[#64748B]">
              Audio capture, transcription language, and API configuration
            </p>
          </div>
        </div>

        <p className="mt-4 max-w-xl text-sm text-[#64748B]">
          Audio devices, Gemini Live STT, and Express backend settings are
          configured via environment variables.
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
