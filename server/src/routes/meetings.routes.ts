import { Router } from "express";
import * as meetingsController from "../controllers/meetings.controller";

const router = Router();

router.get("/", meetingsController.getMeetings);
router.post("/", meetingsController.createMeeting);
router.get("/:meetingId", meetingsController.getMeeting);
router.patch("/:meetingId", meetingsController.updateMeeting);
router.delete("/:meetingId", meetingsController.deleteMeeting);
router.post("/:meetingId/stop", meetingsController.stopMeeting);
router.post("/:meetingId/share", meetingsController.shareMeeting);
router.get("/:meetingId/notes", meetingsController.getMeetingNotes);
router.get("/:meetingId/notes/pdf", meetingsController.downloadMeetingPdf);

export default router;
