import fs from "fs";
import type { NextFunction, Request, Response } from "express";
import { MeetingNotes } from "../models/MeetingNotes";
import { getPdfFilePath } from "../services/pdf.service";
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
