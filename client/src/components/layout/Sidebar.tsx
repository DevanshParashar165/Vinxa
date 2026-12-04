"use client";

import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Video,
  Share2,
  Settings,
  X,
  ChevronRight,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "All Meetings", href: "/meetings", icon: Video },
  { label: "Shared Notes", href: "/notes", icon: Share2 },
  { label: "Settings", href: "/settings", icon: Settings },
];

export interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  const { pathname } = useLocation();

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard" || pathname === "/";
    }
    return pathname.startsWith(href);
  };

  const sidebarContent = (
    <aside className="flex h-full w-64 flex-col border-r border-slate-800/80 bg-[#0b1120] text-slate-300">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
        <Link
          to="/dashboard"
          className="flex items-center gap-3 transition-opacity hover:opacity-90"
          onClick={onClose}
        >
          <img
            src="/logo.svg"
            alt="Vinxa logo"
            width={30}
            height={30}
            className="rounded-lg shadow-sm shadow-sky-500/10"
          />
          <div className="flex flex-col">
            <span className="text-base font-semibold tracking-tight text-white">
              Vinxa
            </span>
            <span className="text-[10px] font-medium uppercase tracking-widest text-slate-500">
              Intelligence
            </span>
          </div>
        </Link>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800/70 hover:text-slate-200 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Main navigation">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              to={item.href}
              onClick={onClose}
              className={`group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? "bg-slate-800/90 text-white shadow-sm ring-1 ring-slate-700/80"
                  : "text-slate-400 hover:bg-slate-800/40 hover:text-slate-200"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 transition-colors ${
                    active
                      ? "text-sky-400"
                      : "text-slate-500 group-hover:text-slate-300"
                  }`}
                />
                {item.label}
              </span>
              {active && (
                <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User profile */}
      <div className="border-t border-slate-800/80 p-4">
        <div className="flex items-center gap-3 rounded-xl border border-slate-800/70 bg-slate-900/60 px-3 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500/25 to-indigo-500/25 text-xs font-semibold text-sky-300 ring-1 ring-sky-400/30">
            DV
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-100">
              Devansh
            </p>
            <p className="truncate text-xs text-slate-500">
              Enterprise Plan
            </p>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex">
        {sidebarContent}
      </div>

      {/* Mobile drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
