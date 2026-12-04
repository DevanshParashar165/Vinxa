import mongoose, { Schema, type Document } from "mongoose";

export type ActionItemPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface IActionItem {
  text: string;
  assignee?: string | null;
  dueDate?: string | null;
  priority: ActionItemPriority;
  completed: boolean;
}

export interface IMeetingNotes extends Document {
  meetingId: mongoose.Types.ObjectId;
  summary: string;
  keyPoints: string[];
  decisions: string[];
  actionItems: IActionItem[];
  pdfUrl?: string | null;
  summaryPdfUrl?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const actionItemSchema = new Schema<IActionItem>(
  {
    text: { type: String, required: true, trim: true },
    assignee: { type: String, default: null },
    dueDate: { type: String, default: null },
    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
      default: "MEDIUM",
    },
    completed: { type: Boolean, default: false },
  },
  { _id: false }
);

const meetingNotesSchema = new Schema<IMeetingNotes>(
  {
    meetingId: {
      type: Schema.Types.ObjectId,
      ref: "Meeting",
      required: true,
      unique: true,
    },
    summary: { type: String, default: "" },
    keyPoints: [{ type: String }],
    decisions: [{ type: String }],
    actionItems: [actionItemSchema],
    pdfUrl: { type: String, default: null },
    summaryPdfUrl: { type: String, default: null },
  },
  { timestamps: true }
);

export const MeetingNotes = mongoose.model<IMeetingNotes>(
  "MeetingNotes",
  meetingNotesSchema
);
