import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import DashboardPage from "@/pages/DashboardPage";
import MeetingsPage from "@/pages/MeetingsPage";
import LiveMeetingsPage from "@/pages/LiveMeetingsPage";
import LiveMeetingViewPage from "@/pages/LiveMeetingViewPage";
import NewMeetingPage from "@/pages/NewMeetingPage";
import VideoMeetingPage from "@/pages/VideoMeetingPage";
import MeetingDetailPage from "@/pages/MeetingDetailPage";
import NotesPage from "@/pages/NotesPage";
import SharedNotesPage from "@/pages/SharedNotesPage";
import SettingsPage from "@/pages/SettingsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/meetings" element={<MeetingsPage />} />
        <Route path="/meetings/live" element={<LiveMeetingsPage />} />
        <Route path="/meetings/live/:meetingId" element={<LiveMeetingViewPage />} />
        <Route path="/meetings/new" element={<NewMeetingPage />} />
        <Route path="/meet/:inviteToken" element={<VideoMeetingPage />} />
        <Route path="/meetings/:meetingId" element={<MeetingDetailPage />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/notes/:token" element={<SharedNotesPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
