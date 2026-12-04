import mongoose, { Schema, type Document } from "mongoose";

export interface ITranscriptSegment extends Document {
  meetingId: mongoose.Types.ObjectId;
  segmentId: string;
  text: string;
  speakerId?: string | null;
  startTimeMs: number;
  endTimeMs: number;
  status: "final";
  createdAt: Date;
  updatedAt: Date;
}

const transcriptSegmentSchema = new Schema<ITranscriptSegment>(
  {
    meetingId: {
      type: Schema.Types.ObjectId,
      ref: "Meeting",
      required: true,
      index: true,
    },
    segmentId: { type: String, required: true, trim: true },
    text: { type: String, required: true },
    speakerId: { type: String, default: null },
    startTimeMs: { type: Number, required: true, min: 0 },
    endTimeMs: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["final"],
      default: "final",
    },
  },
  { timestamps: true }
);

transcriptSegmentSchema.index({ meetingId: 1, segmentId: 1 }, { unique: true });
transcriptSegmentSchema.index({ meetingId: 1, startTimeMs: 1 });

export const TranscriptSegment = mongoose.model<ITranscriptSegment>(
  "TranscriptSegment",
  transcriptSegmentSchema
);
