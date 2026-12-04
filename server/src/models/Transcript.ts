import mongoose, { Schema, type Document } from "mongoose";

export interface ITranscript extends Document {
  meetingId: mongoose.Types.ObjectId;
  speaker: string;
  text: string;
  timestamp: string;
  createdAt: Date;
}

const transcriptSchema = new Schema<ITranscript>(
  {
    meetingId: {
      type: Schema.Types.ObjectId,
      ref: "Meeting",
      required: true,
      index: true,
    },
    speaker: { type: String, required: true, default: "Speaker" },
    text: { type: String, required: true },
    timestamp: { type: String, required: true },
  },
  { timestamps: true }
);

export const Transcript = mongoose.model<ITranscript>(
  "Transcript",
  transcriptSchema
);
