"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listMeetings = listMeetings;
exports.createMeeting = createMeeting;
exports.getMeetingById = getMeetingById;
exports.updateMeeting = updateMeeting;
exports.deleteMeeting = deleteMeeting;
exports.stopMeeting = stopMeeting;
exports.shareMeeting = shareMeeting;
exports.getMeetingByShareToken = getMeetingByShareToken;
const crypto_1 = __importDefault(require("crypto"));
const Meeting_1 = require("../models/Meeting");
async function listMeetings() {
    return Meeting_1.Meeting.find().sort({ createdAt: -1 }).lean();
}
async function createMeeting(data) {
    return Meeting_1.Meeting.create(data);
}
async function getMeetingById(meetingId) {
    return Meeting_1.Meeting.findById(meetingId).lean();
}
async function updateMeeting(meetingId, data) {
    return Meeting_1.Meeting.findByIdAndUpdate(meetingId, data, { new: true }).lean();
}
async function deleteMeeting(meetingId) {
    return Meeting_1.Meeting.findByIdAndDelete(meetingId).lean();
}
async function stopMeeting(meetingId) {
    return Meeting_1.Meeting.findByIdAndUpdate(meetingId, { status: "processing" }, { new: true }).lean();
}
async function shareMeeting(meetingId) {
    const token = crypto_1.default.randomBytes(16).toString("hex");
    return Meeting_1.Meeting.findByIdAndUpdate(meetingId, { shareToken: token }, { new: true }).lean();
}
async function getMeetingByShareToken(token) {
    return Meeting_1.Meeting.findOne({ shareToken: token }).lean();
}
