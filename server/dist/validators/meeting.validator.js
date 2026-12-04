"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateMeetingSchema = exports.createMeetingSchema = exports.meetingStatusSchema = void 0;
const zod_1 = require("zod");
exports.meetingStatusSchema = zod_1.z.enum([
    "scheduled",
    "recording",
    "processing",
    "completed",
]);
exports.createMeetingSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, "Title is required").max(200),
    hostId: zod_1.z.string().optional(),
    participants: zod_1.z.array(zod_1.z.string()).optional(),
    status: exports.meetingStatusSchema.optional(),
});
exports.updateMeetingSchema = zod_1.z.object({
    title: zod_1.z.string().min(1).max(200).optional(),
    duration: zod_1.z.number().min(0).optional(),
    participants: zod_1.z.array(zod_1.z.string()).optional(),
    status: exports.meetingStatusSchema.optional(),
    startedAt: zod_1.z.string().datetime().optional(),
    endedAt: zod_1.z.string().datetime().optional(),
});
