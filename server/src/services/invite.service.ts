import crypto from "crypto";
import { env } from "../config/env";
import { Meeting } from "../models/Meeting";
import { AppError } from "../middleware/errorHandler";

export function hashInviteToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createOrRotateInvite(
  meetingId: string,
  hostIdentity?: string
) {
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) {
    throw new AppError("Meeting not found", 404);
  }

  if (
    meeting.hostIdentity &&
    hostIdentity &&
    meeting.hostIdentity !== hostIdentity
  ) {
    throw new AppError("Forbidden: only the host can manage invites", 403);
  }

  const rawToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = hashInviteToken(rawToken);
  const expiresAt = new Date(
    Date.now() + env.INVITE_EXPIRY_HOURS * 60 * 60 * 1000
  );

  meeting.inviteTokenHash = tokenHash;
  meeting.inviteExpiresAt = expiresAt;
  meeting.inviteRevoked = false;
  if (!meeting.hostIdentity && hostIdentity) {
    meeting.hostIdentity = hostIdentity;
  }
  await meeting.save();

  const inviteUrl = `${env.CLIENT_URL}/meet/${rawToken}`;

  return {
    inviteToken: rawToken,
    inviteUrl,
    expiresAt,
  };
}

export async function validateInviteToken(rawToken: string) {
  const tokenHash = hashInviteToken(rawToken);
  const meeting = await Meeting.findOne({ inviteTokenHash: tokenHash }).lean();

  if (!meeting) {
    throw new AppError("Invalid invitation link", 404);
  }
  if (meeting.inviteRevoked) {
    throw new AppError("This invitation link has been revoked", 403);
  }
  if (meeting.inviteExpiresAt && new Date(meeting.inviteExpiresAt) < new Date()) {
    throw new AppError("This invitation link has expired", 410);
  }
  if (meeting.status === "completed") {
    throw new AppError("This meeting has already ended", 410);
  }

  return meeting;
}

export async function revokeInvite(meetingId: string, hostIdentity?: string) {
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) {
    throw new AppError("Meeting not found", 404);
  }
  if (
    meeting.hostIdentity &&
    hostIdentity &&
    meeting.hostIdentity !== hostIdentity
  ) {
    throw new AppError("Forbidden: only the host can revoke invites", 403);
  }

  meeting.inviteRevoked = true;
  await meeting.save();
  return { revoked: true };
}
