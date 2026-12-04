import { Router } from "express";
import * as meetingsController from "../controllers/meetings.controller";
import { rateLimit } from "../middleware/rateLimit";

const router = Router();

router.get("/", meetingsController.getMeetings);
router.get("/live", meetingsController.getLiveMeetings);
router.get(
  "/invite/:inviteToken/validate",
  rateLimit(30, 60_000),
  meetingsController.validateMeetingInvite
);
router.get("/ice-config", meetingsController.getIceConfig);
router.post("/", meetingsController.createMeeting);
router.get("/:meetingId", meetingsController.getMeeting);
router.patch("/:meetingId", meetingsController.updateMeeting);
router.delete("/:meetingId", meetingsController.deleteMeeting);
router.post("/:meetingId/stop", meetingsController.stopMeeting);
router.post("/:meetingId/share", meetingsController.shareMeeting);
router.get("/:meetingId/notes", meetingsController.getMeetingNotes);
router.get("/:meetingId/notes/pdf", meetingsController.downloadMeetingPdf);
router.get("/:meetingId/transcript", meetingsController.getMeetingTranscript);
router.get("/:meetingId/transcript/pdf", meetingsController.downloadTranscriptPdf);
router.get("/:meetingId/summary/pdf", meetingsController.downloadSummaryPdf);
router.post("/:meetingId/invite", meetingsController.createMeetingInvite);
router.delete("/:meetingId/invite", meetingsController.revokeMeetingInvite);

export default router;
