import type { NextFunction, Request, Response } from "express";
import * as meetingService from "../services/meeting.service";

export async function getPublicNotes(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = String(req.params.token);
    const meeting = await meetingService.getMeetingByShareToken(token);
    if (!meeting) {
      res.status(404).json({ error: "Shared notes not found" });
      return;
    }
    res.json({ meeting });
  } catch (err) {
    next(err);
  }
}
