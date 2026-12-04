import crypto from "crypto";
import { Meeting, type MeetingStatus } from "../models/Meeting";

export async function listMeetings() {
  return Meeting.find().sort({ createdAt: -1 }).lean();
}

export async function createMeeting(data: {
  title: string;
  hostId?: string;
  participants?: string[];
  status?: MeetingStatus;
}) {
  return Meeting.create(data);
}

export async function getMeetingById(meetingId: string) {
  return Meeting.findById(meetingId).lean();
}

export async function updateMeeting(
  meetingId: string,
  data: Record<string, unknown>
) {
  return Meeting.findByIdAndUpdate(meetingId, data, { new: true }).lean();
}

export async function deleteMeeting(meetingId: string) {
  return Meeting.findByIdAndDelete(meetingId).lean();
}

export async function stopMeeting(meetingId: string) {
  return Meeting.findByIdAndUpdate(
    meetingId,
    { status: "processing" },
    { new: true }
  ).lean();
}

export async function shareMeeting(meetingId: string) {
  const token = crypto.randomBytes(16).toString("hex");
  return Meeting.findByIdAndUpdate(
    meetingId,
    { shareToken: token },
    { new: true }
  ).lean();
}

export async function getMeetingByShareToken(token: string) {
  return Meeting.findOne({ shareToken: token }).lean();
}
