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
  title = "Overview",
  subtitle = "Your meeting intelligence workspace.",
  searchQuery = "",
  onSearchChange,
  onMenuClick,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-[#E8EAF2] bg-[#FFFFFF]/90 backdrop-blur-md">
      <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-start gap-3">
          {onMenuClick && (
            <button
              type="button"
              onClick={onMenuClick}
              className="mt-0.5 rounded-lg border border-[#E8EAF2] bg-[#FFFFFF] p-2 text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#172033] sm:text-2xl">
              {title}
            </h1>
            <p className="mt-0.5 text-sm text-[#64748B]">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onSearchChange && (
            <div className="relative flex-1 sm:w-64 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search meetings..."
                className="w-full rounded-lg border border-[#E8EAF2] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#172033] placeholder-[#64748B] outline-none transition focus:border-[#6D5AE6] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#6D5AE6]/15"
              />
            </div>
          )}

          <button
            type="button"
            className="rounded-lg border border-[#E8EAF2] bg-[#FFFFFF] p-2 text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#172033]"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
          </button>

          <Link
            to="/meetings/new"
            className="inline-flex items-center gap-2 rounded-lg bg-[#6D5AE6] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#5b48d6]"
          >
            <Mic className="h-4 w-4" />
            <span>Start Recording</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
