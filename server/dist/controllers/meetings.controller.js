"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMeetings = getMeetings;
exports.createMeeting = createMeeting;
exports.getMeeting = getMeeting;
exports.updateMeeting = updateMeeting;
exports.deleteMeeting = deleteMeeting;
exports.stopMeeting = stopMeeting;
exports.shareMeeting = shareMeeting;
exports.getMeetingNotes = getMeetingNotes;
exports.downloadMeetingPdf = downloadMeetingPdf;
exports.getLiveMeetings = getLiveMeetings;
exports.getMeetingTranscript = getMeetingTranscript;
exports.downloadTranscriptPdf = downloadTranscriptPdf;
exports.downloadSummaryPdf = downloadSummaryPdf;
exports.createMeetingInvite = createMeetingInvite;
exports.revokeMeetingInvite = revokeMeetingInvite;
exports.validateMeetingInvite = validateMeetingInvite;
exports.getIceConfig = getIceConfig;
const fs_1 = __importDefault(require("fs"));
const Meeting_1 = require("../models/Meeting");
const MeetingNotes_1 = require("../models/MeetingNotes");
const TranscriptSegment_1 = require("../models/TranscriptSegment");
const pdf_service_1 = require("../services/pdf.service");
const env_1 = require("../config/env");
const inviteService = __importStar(require("../services/invite.service"));
const meetingService = __importStar(require("../services/meeting.service"));
const meeting_validator_1 = require("../validators/meeting.validator");
async function getMeetings(_req, res, next) {
    try {
        const meetings = await meetingService.listMeetings();
        res.json({ meetings });
    }
    catch (err) {
        next(err);
    }
}
async function createMeeting(req, res, next) {
    try {
        const parsed = meeting_validator_1.createMeetingSchema.parse(req.body);
        const meeting = await meetingService.createMeeting(parsed);
        res.status(201).json({ meeting });
    }
    catch (err) {
        next(err);
    }
}
async function getMeeting(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const meeting = await meetingService.getMeetingById(meetingId);
        if (!meeting) {
            res.status(404).json({ error: "Meeting not found" });
            return;
        }
        res.json({ meeting });
    }
    catch (err) {
        next(err);
    }
}
async function updateMeeting(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const parsed = meeting_validator_1.updateMeetingSchema.parse(req.body);
        const meeting = await meetingService.updateMeeting(meetingId, parsed);
        if (!meeting) {
            res.status(404).json({ error: "Meeting not found" });
            return;
        }
        res.json({ meeting });
    }
    catch (err) {
        next(err);
    }
}
async function deleteMeeting(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const meeting = await meetingService.deleteMeeting(meetingId);
        if (!meeting) {
            res.status(404).json({ error: "Meeting not found" });
            return;
        }
        res.json({ deleted: true });
    }
    catch (err) {
        next(err);
    }
}
async function stopMeeting(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const meeting = await meetingService.stopMeeting(meetingId);
        if (!meeting) {
            res.status(404).json({ error: "Meeting not found" });
            return;
        }
        res.json({ meeting });
    }
    catch (err) {
        next(err);
    }
}
async function shareMeeting(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const meeting = await meetingService.shareMeeting(meetingId);
        if (!meeting) {
            res.status(404).json({ error: "Meeting not found" });
            return;
        }
        res.json({ shareToken: meeting.shareToken, meeting });
    }
    catch (err) {
        next(err);
    }
}
async function getMeetingNotes(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const notes = await MeetingNotes_1.MeetingNotes.findOne({ meetingId }).lean();
        if (!notes) {
            res.status(404).json({ error: "Meeting notes not found" });
            return;
        }
        res.json({ notes });
    }
    catch (err) {
        next(err);
    }
}
async function downloadMeetingPdf(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const filePath = (0, pdf_service_1.getPdfFilePath)(meetingId);
        if (!fs_1.default.existsSync(filePath)) {
            res.status(404).json({ error: "PDF not found" });
            return;
        }
        res.download(filePath, `vinxa-meeting-${meetingId}.pdf`);
    }
    catch (err) {
        next(err);
    }
}
async function getLiveMeetings(_req, res, next) {
    try {
        const live = await Meeting_1.Meeting.find({
            status: { $in: ["recording", "processing"] },
        })
            .sort({ startedAt: -1, createdAt: -1 })
            .lean();
        const meetings = await Promise.all(live.map(async (m) => {
            const segmentCount = await TranscriptSegment_1.TranscriptSegment.countDocuments({
                meetingId: m._id,
                status: "final",
            });
            return { ...m, segmentCount };
        }));
        res.json({ meetings });
    }
    catch (err) {
        next(err);
    }
}
async function getMeetingTranscript(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const segments = await TranscriptSegment_1.TranscriptSegment.find({
            meetingId,
            status: "final",
        })
            .sort({ startTimeMs: 1 })
            .lean();
        res.json({ segments });
    }
    catch (err) {
        next(err);
    }
}
async function downloadTranscriptPdf(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const meeting = await Meeting_1.Meeting.findById(meetingId).lean();
        if (!meeting) {
            res.status(404).json({ error: "Meeting not found" });
            return;
        }
        const filePath = (0, pdf_service_1.getTranscriptPdfPath)(meetingId);
        if (!fs_1.default.existsSync(filePath)) {
            await (0, pdf_service_1.generateTranscriptPdf)(meetingId);
        }
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="vinxa-transcript-${meetingId}.pdf"`);
        fs_1.default.createReadStream(filePath).pipe(res);
    }
    catch (err) {
        next(err);
    }
}
async function downloadSummaryPdf(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const meeting = await Meeting_1.Meeting.findById(meetingId).lean();
        if (!meeting) {
            res.status(404).json({ error: "Meeting not found" });
            return;
        }
        const filePath = (0, pdf_service_1.getSummaryPdfPath)(meetingId);
        if (!fs_1.default.existsSync(filePath)) {
            const notes = await MeetingNotes_1.MeetingNotes.findOne({ meetingId }).lean();
            if (!notes) {
                res.status(404).json({ error: "AI summary notes not generated yet" });
                return;
            }
            await (0, pdf_service_1.generateSummaryPdf)(meetingId);
        }
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="vinxa-summary-${meetingId}.pdf"`);
        fs_1.default.createReadStream(filePath).pipe(res);
    }
    catch (err) {
        next(err);
    }
}
async function createMeetingInvite(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const hostIdentity = req.headers["x-vinxa-user"];
        const invite = await inviteService.createOrRotateInvite(meetingId, hostIdentity);
        res.json(invite);
    }
    catch (err) {
        next(err);
    }
}
async function revokeMeetingInvite(req, res, next) {
    try {
        const meetingId = String(req.params.meetingId);
        const hostIdentity = req.headers["x-vinxa-user"];
        const result = await inviteService.revokeInvite(meetingId, hostIdentity);
        res.json(result);
    }
    catch (err) {
        next(err);
    }
}
async function validateMeetingInvite(req, res, next) {
    try {
        const inviteToken = String(req.params.inviteToken);
        const meeting = await inviteService.validateInviteToken(inviteToken);
        res.json({
            meeting: {
                _id: meeting._id,
                title: meeting.title,
                status: meeting.status,
                startedAt: meeting.startedAt,
                hostIdentity: meeting.hostIdentity ?? null,
            },
            maxParticipants: env_1.env.MAX_VIDEO_PARTICIPANTS,
        });
    }
    catch (err) {
        next(err);
    }
}
async function getIceConfig(_req, res) {
    const stunUrls = env_1.env.STUN_SERVERS.split(",")
        .map((u) => u.trim())
        .filter(Boolean);
    const iceServers = [{ urls: stunUrls }];
    if (env_1.env.TURN_URL) {
        iceServers.push({
            urls: env_1.env.TURN_URL,
            ...(env_1.env.TURN_USERNAME ? { username: env_1.env.TURN_USERNAME } : {}),
            ...(env_1.env.TURN_CREDENTIAL ? { credential: env_1.env.TURN_CREDENTIAL } : {}),
        });
    }
    res.json({
        iceServers,
        turnConfigured: Boolean(env_1.env.TURN_URL),
    });
}
