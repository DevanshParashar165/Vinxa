import React from "react";
import { Video, Clock, CheckSquare, Share2 } from "lucide-react";
import type { DashboardStat } from "@/types/meeting";

export interface DashboardStatsProps {
  stats: DashboardStat[];
}

const STAT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "total-meetings": Video,
  "hours-recorded": Clock,
  "action-items": CheckSquare,
  "shared-notes": Share2,
};

export function DashboardStats({ stats }: DashboardStatsProps) {
  return (
    <section aria-label="Workspace statistics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = STAT_ICONS[stat.id] ?? Video;
          return (
            <div
              key={stat.id}
              className="group relative overflow-hidden rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-5 shadow-xs transition-all hover:border-[#8B7CF6]/50 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  {stat.label}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8EAF2] bg-[#F8FAFC] text-[#6D5AE6]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="text-2xl font-semibold tracking-tight text-[#172033] sm:text-3xl">
                  {stat.value}
                </p>
                <span className="text-xs font-medium text-[#64748B]">
                  {stat.change}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
