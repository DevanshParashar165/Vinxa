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
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const meetingsController = __importStar(require("../controllers/meetings.controller"));
const rateLimit_1 = require("../middleware/rateLimit");
const router = (0, express_1.Router)();
router.get("/", meetingsController.getMeetings);
router.get("/live", meetingsController.getLiveMeetings);
router.get("/invite/:inviteToken/validate", (0, rateLimit_1.rateLimit)(30, 60_000), meetingsController.validateMeetingInvite);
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
exports.default = router;
