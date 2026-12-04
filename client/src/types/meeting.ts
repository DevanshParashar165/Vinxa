export type MeetingStatus = "completed" | "processing" | "scheduled" | "failed";

export interface Participant {
  id: string;
  name: string;
  role?: string;
  initials: string;
}

export interface Meeting {
  id: string;
  title: string;
  date: string;
  time: string;
  duration: string;
  participants: Participant[];
  status: MeetingStatus;
  actionItemsCount: number;
  hasSharedNotes: boolean;
  shareToken?: string;
}

export interface DashboardStat {
  id: string;
  label: string;
  value: string;
  change: string;
  trend: "up" | "down" | "neutral";
}
