import mongoose, { Schema, type Document } from "mongoose";

export type MeetingStatus =
  | "scheduled"
  | "recording"
  | "processing"
  | "completed"
  | "failed";

export interface IMeeting extends Document {
  title: string;
  hostId?: mongoose.Types.ObjectId | null;
  participants: mongoose.Types.ObjectId[];
  status: MeetingStatus;
  startedAt?: Date | null;
  endedAt?: Date | null;
  duration: number;
  shareToken?: string | null;
  transcriptPdfUrl?: string | null;
  summaryPdfUrl?: string | null;
  inviteTokenHash?: string | null;
  inviteExpiresAt?: Date | null;
  inviteRevoked?: boolean;
  hostIdentity?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const meetingSchema = new Schema<IMeeting>(
  {
    title: { type: String, required: true, trim: true },
    hostId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    participants: [{ type: Schema.Types.ObjectId, ref: "User" }],
    status: {
      type: String,
      enum: ["scheduled", "recording", "processing", "completed", "failed"],
      default: "scheduled",
      index: true,
    },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    duration: { type: Number, default: 0, min: 0 },
    shareToken: { type: String, unique: true, sparse: true },
    transcriptPdfUrl: { type: String, default: null },
    summaryPdfUrl: { type: String, default: null },
    inviteTokenHash: { type: String, unique: true, sparse: true },
    inviteExpiresAt: { type: Date, default: null },
    inviteRevoked: { type: Boolean, default: false },
    hostIdentity: { type: String, default: null },
  },
  { timestamps: true }
);

meetingSchema.index({ createdAt: -1 });

export const Meeting = mongoose.model<IMeeting>("Meeting", meetingSchema);
