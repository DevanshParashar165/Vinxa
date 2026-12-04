"use client";

import React from "react";
import { Link } from "react-router-dom";
import { Bell, Menu, Mic, Search } from "lucide-react";

export interface HeaderProps {
  title?: string;
  subtitle?: string;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  onMenuClick?: () => void;
}

export function Header({
  title = "Good morning, Devansh",
  subtitle = "Your meeting intelligence workspace.",
  searchQuery = "",
  onSearchChange,
  onMenuClick,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#080d1a]/90 backdrop-blur-md">
      <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        {/* Left: Mobile menu + Greeting */}
        <div className="flex items-start gap-3">
          {onMenuClick && (
            <button
              type="button"
              onClick={onMenuClick}
              className="mt-0.5 rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              {title}
            </h1>
            <p className="mt-0.5 text-sm text-slate-400">{subtitle}</p>
          </div>
        </div>

        {/* Right: Search, Notification, Start Recording */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search meetings or notes..."
              aria-label="Search meetings or notes"
              className="w-full rounded-lg border border-slate-800 bg-slate-900/80 py-2 pl-9 pr-3 text-sm text-slate-200 placeholder-slate-500 transition-colors focus:border-sky-500/50 focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <button
            type="button"
            aria-label="Notifications"
            className="relative rounded-lg border border-slate-800 bg-slate-900/80 p-2 text-slate-400 transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-slate-200"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-sky-400" />
          </button>

          <Link
            to="/meetings/new"
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-sky-500/20 transition-all hover:from-sky-400 hover:to-indigo-400 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
          >
            <Mic className="h-4 w-4" />
            <span>Start Recording</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
