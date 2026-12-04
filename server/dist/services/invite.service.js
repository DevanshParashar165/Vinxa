"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashInviteToken = hashInviteToken;
exports.createOrRotateInvite = createOrRotateInvite;
exports.validateInviteToken = validateInviteToken;
exports.revokeInvite = revokeInvite;
const crypto_1 = __importDefault(require("crypto"));
const env_1 = require("../config/env");
const Meeting_1 = require("../models/Meeting");
const errorHandler_1 = require("../middleware/errorHandler");
function hashInviteToken(token) {
    return crypto_1.default.createHash("sha256").update(token).digest("hex");
}
async function createOrRotateInvite(meetingId, hostIdentity) {
    const meeting = await Meeting_1.Meeting.findById(meetingId);
    if (!meeting) {
        throw new errorHandler_1.AppError("Meeting not found", 404);
    }
    if (meeting.hostIdentity &&
        hostIdentity &&
        meeting.hostIdentity !== hostIdentity) {
        throw new errorHandler_1.AppError("Forbidden: only the host can manage invites", 403);
    }
    const rawToken = crypto_1.default.randomBytes(24).toString("hex");
    const tokenHash = hashInviteToken(rawToken);
    const expiresAt = new Date(Date.now() + env_1.env.INVITE_EXPIRY_HOURS * 60 * 60 * 1000);
    meeting.inviteTokenHash = tokenHash;
    meeting.inviteExpiresAt = expiresAt;
    meeting.inviteRevoked = false;
    if (!meeting.hostIdentity && hostIdentity) {
        meeting.hostIdentity = hostIdentity;
    }
    await meeting.save();
    const inviteUrl = `${env_1.env.CLIENT_URL}/meet/${rawToken}`;
    return {
        inviteToken: rawToken,
        inviteUrl,
        expiresAt,
    };
}
async function validateInviteToken(rawToken) {
    const tokenHash = hashInviteToken(rawToken);
    const meeting = await Meeting_1.Meeting.findOne({ inviteTokenHash: tokenHash }).lean();
    if (!meeting) {
        throw new errorHandler_1.AppError("Invalid invitation link", 404);
    }
    if (meeting.inviteRevoked) {
        throw new errorHandler_1.AppError("This invitation link has been revoked", 403);
    }
    if (meeting.inviteExpiresAt && new Date(meeting.inviteExpiresAt) < new Date()) {
        throw new errorHandler_1.AppError("This invitation link has expired", 410);
    }
    if (meeting.status === "completed") {
        throw new errorHandler_1.AppError("This meeting has already ended", 410);
    }
    return meeting;
}
async function revokeInvite(meetingId, hostIdentity) {
    const meeting = await Meeting_1.Meeting.findById(meetingId);
    if (!meeting) {
        throw new errorHandler_1.AppError("Meeting not found", 404);
    }
    if (meeting.hostIdentity &&
        hostIdentity &&
        meeting.hostIdentity !== hostIdentity) {
        throw new errorHandler_1.AppError("Forbidden: only the host can revoke invites", 403);
    }
    meeting.inviteRevoked = true;
    await meeting.save();
    return { revoked: true };
}
