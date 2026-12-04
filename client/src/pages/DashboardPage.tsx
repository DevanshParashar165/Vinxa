"use client";

import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Mic,
  History,
  Share2,
  ArrowRight,
  SearchX,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { MeetingCard } from "@/components/dashboard/MeetingCard";
import type { DashboardStat, Meeting } from "@/types/meeting";

const SAMPLE_STATS: DashboardStat[] = [
  {
    id: "total-meetings",
    label: "Total Meetings",
    value: "48",
    change: "+12% this month",
    trend: "up",
  },
  {
    id: "hours-recorded",
    label: "Hours Recorded",
    value: "34.5h",
    change: "+4.2h this week",
    trend: "up",
  },
  {
    id: "action-items",
    label: "Action Items",
    value: "126",
    change: "18 open",
    trend: "neutral",
  },
  {
    id: "shared-notes",
    label: "Shared Notes",
    value: "19",
    change: "6 active links",
    trend: "up",
  },
];

const SAMPLE_MEETINGS: Meeting[] = [
  {
    id: "mtg-q4-product-roadmap",
    title: "Q4 Product Roadmap & Architecture Sync",
    date: "Dec 4, 2026",
    time: "10:00 AM",
    duration: "48m",
    status: "completed",
    actionItemsCount: 6,
    hasSharedNotes: true,
    shareToken: "q4-roadmap-2026",
    participants: [
      { id: "1", name: "Devansh", initials: "DV" },
      { id: "2", name: "Elena Rostova", initials: "ER" },
      { id: "3", name: "Marcus Chen", initials: "MC" },
      { id: "4", name: "Priya Nair", initials: "PN" },
    ],
  },
  {
    id: "mtg-enterprise-security-review",
    title: "Enterprise Security & SOC2 Readiness Review",
    date: "Dec 3, 2026",
    time: "3:30 PM",
    duration: "54m",
    status: "completed",
    actionItemsCount: 4,
    hasSharedNotes: true,
    shareToken: "soc2-readiness",
    participants: [
      { id: "1", name: "Devansh", initials: "DV" },
      { id: "5", name: "Hannah Abbott", initials: "HA" },
      { id: "6", name: "Liam O'Connor", initials: "LO" },
    ],
  },
  {
    id: "mtg-customer-onboarding-retro",
    title: "Acme Corp Enterprise Onboarding Retrospective",
    date: "Dec 3, 2026",
    time: "11:15 AM",
    duration: "32m",
    status: "processing",
    actionItemsCount: 3,
    hasSharedNotes: false,
    participants: [
      { id: "1", name: "Devansh", initials: "DV" },
      { id: "7", name: "Sofia Alvarez", initials: "SA" },
    ],
  },
  {
    id: "mtg-weekly-eng-standup",
    title: "Weekly Platform Engineering Leadership Sync",
    date: "Dec 2, 2026",
    time: "9:30 AM",
    duration: "29m",
    status: "completed",
    actionItemsCount: 5,
    hasSharedNotes: true,
    shareToken: "eng-leadership-dec2",
    participants: [
      { id: "1", name: "Devansh", initials: "DV" },
      { id: "3", name: "Marcus Chen", initials: "MC" },
      { id: "4", name: "Priya Nair", initials: "PN" },
      { id: "8", name: "Noah Patel", initials: "NP" },
      { id: "9", name: "Clara Jensen", initials: "CJ" },
    ],
  },
];

const QUICK_ACTIONS = [
  {
    title: "Start a Meeting",
    description:
      "Capture microphone or browser-tab audio with live speaker transcription.",
    href: "/meetings/new",
    icon: Mic,
    accent: "text-sky-400 bg-sky-500/10 border-sky-500/20",
  },
  {
    title: "View Meeting History",
    description:
      "Browse all recorded sessions, transcripts, and AI-generated summaries.",
    href: "/meetings",
    icon: History,
    accent: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
  },
  {
    title: "Shared Notes",
    description:
      "Manage read-only intelligence links shared with external stakeholders.",
    href: "/notes",
    icon: Share2,
    accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  },
];

export default function DashboardPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredMeetings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SAMPLE_MEETINGS;
    return SAMPLE_MEETINGS.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.participants.some((p) => p.name.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  return (
    <AppShell
      title="Good morning, Devansh"
      subtitle="Your meeting intelligence workspace."
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Statistics */}
        <DashboardStats stats={SAMPLE_STATS} />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Recent Meetings (2/3 width on xl) */}
          <section
            aria-label="Recent meetings"
            className="space-y-4 xl:col-span-2"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Recent Meetings
                </h2>
                <p className="text-xs text-slate-400">
                  Latest recordings, transcripts, and structured summaries
                </p>
              </div>
              <Link
                to="/meetings"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 transition-colors hover:text-sky-300"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {filteredMeetings.length > 0 ? (
              <div className="space-y-3">
                {filteredMeetings.map((meeting) => (
                  <MeetingCard key={meeting.id} meeting={meeting} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-14 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-slate-400">
                  <SearchX className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-white">
                  No matching meetings found
                </h3>
                <p className="mt-1 max-w-sm text-xs text-slate-400">
                  No meetings matched &ldquo;{searchQuery}&rdquo;. Try a
                  different title or participant name, or start a new recording.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="mt-4 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
                >
                  Clear search
                </button>
              </div>
            )}
          </section>

          {/* Quick Actions (1/3 width on xl) */}
          <section aria-label="Quick actions" className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Quick Actions
              </h2>
              <p className="text-xs text-slate-400">
                Jump straight into your workflow
              </p>
            </div>

            <div className="space-y-3">
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.title}
                    to={action.href}
                    className="group flex items-start gap-3.5 rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 transition-all hover:border-slate-700 hover:bg-slate-900"
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${action.accent}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-medium text-white group-hover:text-sky-300">
                          {action.title}
                        </h3>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-300" />
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {action.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Subtle workspace tip */}
            <div className="rounded-xl border border-slate-800/80 bg-gradient-to-br from-slate-900/90 to-sky-950/20 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Intelligence Tip</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Share any completed meeting via a read-only link so stakeholders
                can review decisions and action items without an account.
              </p>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
