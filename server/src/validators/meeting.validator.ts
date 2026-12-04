import { z } from "zod";

export const meetingStatusSchema = z.enum([
  "scheduled",
  "recording",
  "processing",
  "completed",
]);

export const createMeetingSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  hostId: z.string().optional(),
  participants: z.array(z.string()).optional(),
  status: meetingStatusSchema.optional(),
});

export const updateMeetingSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  duration: z.number().min(0).optional(),
  participants: z.array(z.string()).optional(),
  status: meetingStatusSchema.optional(),
  startedAt: z.string().datetime().optional(),
  endedAt: z.string().datetime().optional(),
});
