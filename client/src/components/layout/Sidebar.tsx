import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Radio,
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
  { label: "Live Meetings", href: "/meetings/live", icon: Radio },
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
    <aside className="flex h-full w-64 flex-col border-r border-[#E8EAF2] bg-[#FFFFFF] text-[#64748B]">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-[#E8EAF2] px-5">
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
            className="rounded-lg shadow-sm"
          />
          <div className="flex flex-col">
            <span className="text-base font-semibold tracking-tight text-[#172033]">
              Vinxa
            </span>
            <span className="text-[11px] font-medium text-[#64748B]">
              Meeting Intelligence
            </span>
          </div>
        </Link>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-5">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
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
              className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? "bg-[#6D5AE6]/10 text-[#6D5AE6]"
                  : "text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 ${
                    active
                      ? "text-[#6D5AE6]"
                      : "text-[#64748B] group-hover:text-[#172033]"
                  }`}
                />
                {item.label}
              </span>
              {active && <ChevronRight className="h-3.5 w-3.5 text-[#6D5AE6]" />}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Workspace Card */}
      <div className="border-t border-[#E8EAF2] p-4">
        <div className="rounded-xl border border-[#E8EAF2] bg-[#F8FAFC] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#172033]">
              Vinxa Workspace
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A]/10 px-2 py-0.5 text-[10px] font-semibold text-[#16A34A]">
              Live
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
            Real-time transcription &amp; AI meeting intelligence.
          </p>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">
        {sidebarContent}
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-50 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
