import fs from "fs";
import type { NextFunction, Request, Response } from "express";
import { Meeting } from "../models/Meeting";
import { MeetingNotes } from "../models/MeetingNotes";
import { TranscriptSegment } from "../models/TranscriptSegment";
import {
  generateSummaryPdf,
  generateTranscriptPdf,
  getPdfFilePath,
  getSummaryPdfPath,
  getTranscriptPdfPath,
} from "../services/pdf.service";
import { env } from "../config/env";
import * as inviteService from "../services/invite.service";
import * as meetingService from "../services/meeting.service";
import {
  createMeetingSchema,
  updateMeetingSchema,
} from "../validators/meeting.validator";

export async function getMeetings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetings = await meetingService.listMeetings();
    res.json({ meetings });
  } catch (err) {
    next(err);
  }
}

export async function createMeeting(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createMeetingSchema.parse(req.body);
    const meeting = await meetingService.createMeeting(parsed);
    res.status(201).json({ meeting });
  } catch (err) {
    next(err);
  }
}

export async function getMeeting(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const meeting = await meetingService.getMeetingById(meetingId);
    if (!meeting) {
      res.status(404).json({ error: "Meeting not found" });
      return;
    }
    res.json({ meeting });
  } catch (err) {
    next(err);
  }
}

export async function updateMeeting(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const parsed = updateMeetingSchema.parse(req.body);
    const meeting = await meetingService.updateMeeting(meetingId, parsed);
    if (!meeting) {
      res.status(404).json({ error: "Meeting not found" });
      return;
    }
    res.json({ meeting });
  } catch (err) {
    next(err);
  }
}

export async function deleteMeeting(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const meeting = await meetingService.deleteMeeting(meetingId);
    if (!meeting) {
      res.status(404).json({ error: "Meeting not found" });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
}

export async function stopMeeting(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const meeting = await meetingService.stopMeeting(meetingId);
    if (!meeting) {
      res.status(404).json({ error: "Meeting not found" });
      return;
    }
    res.json({ meeting });
  } catch (err) {
    next(err);
  }
}

export async function shareMeeting(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const meeting = await meetingService.shareMeeting(meetingId);
    if (!meeting) {
      res.status(404).json({ error: "Meeting not found" });
      return;
    }
    res.json({ shareToken: meeting.shareToken, meeting });
  } catch (err) {
    next(err);
  }
}

export async function getMeetingNotes(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const notes = await MeetingNotes.findOne({ meetingId }).lean();
    if (!notes) {
      res.status(404).json({ error: "Meeting notes not found" });
      return;
    }
    res.json({ notes });
  } catch (err) {
    next(err);
  }
}

export async function downloadMeetingPdf(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const filePath = getPdfFilePath(meetingId);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: "PDF not found" });
      return;
    }
    res.download(filePath, `vinxa-meeting-${meetingId}.pdf`);
  } catch (err) {
    next(err);
  }
}

export async function getLiveMeetings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const live = await Meeting.find({
      status: { $in: ["recording", "processing"] },
    })
      .sort({ startedAt: -1, createdAt: -1 })
      .lean();

    const meetings = await Promise.all(
      live.map(async (m) => {
        const segmentCount = await TranscriptSegment.countDocuments({
          meetingId: m._id,
          status: "final",
        });
        return { ...m, segmentCount };
      })
    );

    res.json({ meetings });
  } catch (err) {
    next(err);
  }
}

export async function getMeetingTranscript(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const segments = await TranscriptSegment.find({
      meetingId,
      status: "final",
    })
      .sort({ startTimeMs: 1 })
      .lean();

    res.json({ segments });
  } catch (err) {
    next(err);
  }
}

export async function downloadTranscriptPdf(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const meeting = await Meeting.findById(meetingId).lean();
    if (!meeting) {
      res.status(404).json({ error: "Meeting not found" });
      return;
    }

    const filePath = getTranscriptPdfPath(meetingId);
    if (!fs.existsSync(filePath)) {
      await generateTranscriptPdf(meetingId);
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="vinxa-transcript-${meetingId}.pdf"`
    );
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    next(err);
  }
}

export async function downloadSummaryPdf(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const meeting = await Meeting.findById(meetingId).lean();
    if (!meeting) {
      res.status(404).json({ error: "Meeting not found" });
      return;
    }

    const filePath = getSummaryPdfPath(meetingId);
    if (!fs.existsSync(filePath)) {
      const notes = await MeetingNotes.findOne({ meetingId }).lean();
      if (!notes) {
        res.status(404).json({ error: "AI summary notes not generated yet" });
        return;
      }
      await generateSummaryPdf(meetingId);
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="vinxa-summary-${meetingId}.pdf"`
    );
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    next(err);
  }
}

export async function createMeetingInvite(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const hostIdentity = req.headers["x-vinxa-user"] as string | undefined;
    const invite = await inviteService.createOrRotateInvite(
      meetingId,
      hostIdentity
    );
    res.json(invite);
  } catch (err) {
    next(err);
  }
}

export async function revokeMeetingInvite(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meetingId = String(req.params.meetingId);
    const hostIdentity = req.headers["x-vinxa-user"] as string | undefined;
    const result = await inviteService.revokeInvite(meetingId, hostIdentity);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function validateMeetingInvite(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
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
      maxParticipants: env.MAX_VIDEO_PARTICIPANTS,
    });
  } catch (err) {
    next(err);
  }
}

export async function getIceConfig(
  _req: Request,
  res: Response
): Promise<void> {
  const stunUrls = env.STUN_SERVERS.split(",")
    .map((u) => u.trim())
    .filter(Boolean);

  const iceServers: Array<{
    urls: string | string[];
    username?: string;
    credential?: string;
  }> = [{ urls: stunUrls }];

  if (env.TURN_URL) {
    iceServers.push({
      urls: env.TURN_URL,
      ...(env.TURN_USERNAME ? { username: env.TURN_USERNAME } : {}),
      ...(env.TURN_CREDENTIAL ? { credential: env.TURN_CREDENTIAL } : {}),
    });
  }

  res.json({
    iceServers,
    turnConfigured: Boolean(env.TURN_URL),
  });
}
