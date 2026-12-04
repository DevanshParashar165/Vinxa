import { Router } from "express";
import * as meetingsController from "../controllers/meetings.controller";

const router = Router();

router.get("/", meetingsController.getMeetings);
router.get("/live", meetingsController.getLiveMeetings);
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

export default router;
