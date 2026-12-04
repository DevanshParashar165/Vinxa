import mongoose, { Schema, type Document } from "mongoose";

export type MeetingStatus = "scheduled" | "recording" | "processing" | "completed";

export interface IMeeting extends Document {
  title: string;
  hostId?: mongoose.Types.ObjectId | null;
  participants: mongoose.Types.ObjectId[];
  status: MeetingStatus;
  startedAt?: Date | null;
  endedAt?: Date | null;
  duration: number;
  shareToken?: string | null;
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
      enum: ["scheduled", "recording", "processing", "completed"],
      default: "scheduled",
      index: true,
    },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    duration: { type: Number, default: 0, min: 0 },
    shareToken: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

meetingSchema.index({ createdAt: -1 });

export const Meeting = mongoose.model<IMeeting>("Meeting", meetingSchema);
