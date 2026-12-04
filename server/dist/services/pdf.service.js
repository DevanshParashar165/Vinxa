"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTranscriptPdfPath = getTranscriptPdfPath;
exports.getSummaryPdfPath = getSummaryPdfPath;
exports.getPdfFilePath = getPdfFilePath;
exports.generateTranscriptPdf = generateTranscriptPdf;
exports.generateSummaryPdf = generateSummaryPdf;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const pdfkit_1 = __importDefault(require("pdfkit"));
const env_1 = require("../config/env");
const Meeting_1 = require("../models/Meeting");
const MeetingNotes_1 = require("../models/MeetingNotes");
const TranscriptSegment_1 = require("../models/TranscriptSegment");
function ensureStorageDir() {
    const dir = path_1.default.resolve(process.cwd(), env_1.env.PDF_STORAGE_DIR);
    fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getTranscriptPdfPath(meetingId) {
    return path_1.default.join(ensureStorageDir(), `${meetingId}-transcript.pdf`);
}
function getSummaryPdfPath(meetingId) {
    return path_1.default.join(ensureStorageDir(), `${meetingId}-summary.pdf`);
}
function getPdfFilePath(meetingId) {
    return getSummaryPdfPath(meetingId);
}
function formatMs(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
function formatDurationSec(seconds) {
    if (!seconds || seconds <= 0)
        return "0m";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}
function addPageNumbers(doc) {
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
        doc.switchToPage(i);
        doc
            .fontSize(9)
            .fillColor("#64748b")
            .text(`Vinxa Meeting Intelligence • Page ${i + 1} of ${range.count}`, 50, doc.page.height - 40, {
            align: "center",
            width: doc.page.width - 100,
        });
    }
}
async function generateTranscriptPdf(meetingId) {
    const meeting = await Meeting_1.Meeting.findById(meetingId).lean();
    const segments = await TranscriptSegment_1.TranscriptSegment.find({ meetingId, status: "final" })
        .sort({ startTimeMs: 1 })
        .lean();
    const filePath = getTranscriptPdfPath(meetingId);
    await new Promise((resolve, reject) => {
        const doc = new pdfkit_1.default({
            margin: 50,
            size: "A4",
            bufferPages: true,
        });
        const stream = fs_1.default.createWriteStream(filePath);
        stream.on("finish", resolve);
        stream.on("error", reject);
        doc.on("error", reject);
        doc.pipe(stream);
        // Branding & Title
        doc.fontSize(10).fillColor("#6D5AE6").text("VINXA • FULL TRANSCRIPT");
        doc.moveDown(0.3);
        doc
            .fontSize(20)
            .fillColor("#172033")
            .text(meeting?.title ?? `Meeting ${meetingId}`);
        doc.moveDown(0.4);
        const dateStr = meeting?.createdAt
            ? new Date(meeting.createdAt).toLocaleDateString()
            : new Date().toLocaleDateString();
        const startStr = meeting?.startedAt
            ? new Date(meeting.startedAt).toLocaleTimeString()
            : "—";
        const endStr = meeting?.endedAt
            ? new Date(meeting.endedAt).toLocaleTimeString()
            : "—";
        const durationStr = formatDurationSec(meeting?.duration);
        doc
            .fontSize(10)
            .fillColor("#64748B")
            .text(`Date: ${dateStr}  |  Start: ${startStr}  |  End: ${endStr}  |  Duration: ${durationStr}`);
        doc.moveDown(1);
        if (segments.length === 0) {
            doc
                .fontSize(11)
                .fillColor("#64748B")
                .text("No finalized transcript segments were recorded for this meeting.");
        }
        else {
            for (const seg of segments) {
                const timeRange = `[${formatMs(seg.startTimeMs)} - ${formatMs(seg.endTimeMs)}]`;
                const speakerPrefix = seg.speakerId ? `${seg.speakerId}: ` : "";
                doc
                    .fontSize(9.5)
                    .fillColor("#6D5AE6")
                    .text(timeRange, { continued: true })
                    .fillColor("#172033")
                    .text(`  ${speakerPrefix}${seg.text}`);
                doc.moveDown(0.45);
            }
        }
        addPageNumbers(doc);
        doc.end();
    });
    return `/api/meetings/${meetingId}/transcript/pdf`;
}
async function generateSummaryPdf(meetingId) {
    const meeting = await Meeting_1.Meeting.findById(meetingId).lean();
    const notes = await MeetingNotes_1.MeetingNotes.findOne({ meetingId }).lean();
    const filePath = getSummaryPdfPath(meetingId);
    await new Promise((resolve, reject) => {
        const doc = new pdfkit_1.default({
            margin: 50,
            size: "A4",
            bufferPages: true,
        });
        const stream = fs_1.default.createWriteStream(filePath);
        stream.on("finish", resolve);
        stream.on("error", reject);
        doc.on("error", reject);
        doc.pipe(stream);
        // Branding & Title
        doc.fontSize(10).fillColor("#6D5AE6").text("VINXA • AI MEETING SUMMARY");
        doc.moveDown(0.3);
        doc
            .fontSize(20)
            .fillColor("#172033")
            .text(meeting?.title ?? `Meeting ${meetingId}`);
        doc.moveDown(0.4);
        doc
            .fontSize(10)
            .fillColor("#64748B")
            .text(`Date: ${meeting?.createdAt
            ? new Date(meeting.createdAt).toLocaleDateString()
            : new Date().toLocaleDateString()}  |  Duration: ${formatDurationSec(meeting?.duration)}`);
        doc.moveDown(1.2);
        // Executive Summary
        doc.fontSize(13).fillColor("#6D5AE6").text("Executive Summary");
        doc.moveDown(0.3);
        doc
            .fontSize(10.5)
            .fillColor("#172033")
            .text(notes?.summary || "No executive summary available.");
        doc.moveDown(1);
        // Key Discussion Points
        doc.fontSize(13).fillColor("#6D5AE6").text("Key Discussion Points");
        doc.moveDown(0.3);
        if (notes?.keyPoints && notes.keyPoints.length > 0) {
            for (const point of notes.keyPoints) {
                doc.fontSize(10.5).fillColor("#172033").text(`• ${point}`);
            }
        }
        else {
            doc.fontSize(10.5).fillColor("#64748B").text("No key points recorded.");
        }
        doc.moveDown(1);
        // Decisions Made
        doc.fontSize(13).fillColor("#16A34A").text("Decisions Made");
        doc.moveDown(0.3);
        if (notes?.decisions && notes.decisions.length > 0) {
            for (const decision of notes.decisions) {
                doc.fontSize(10.5).fillColor("#172033").text(`• ${decision}`);
            }
        }
        else {
            doc
                .fontSize(10.5)
                .fillColor("#64748B")
                .text("No explicit decisions were identified in the transcript.");
        }
        doc.moveDown(1);
        // Action Items
        doc.fontSize(13).fillColor("#F59E0B").text("Action Items");
        doc.moveDown(0.3);
        if (notes?.actionItems && notes.actionItems.length > 0) {
            for (const item of notes.actionItems) {
                const meta = [`Priority: ${item.priority}`];
                if (item.assignee)
                    meta.push(`Assignee: ${item.assignee}`);
                if (item.dueDate)
                    meta.push(`Due: ${item.dueDate}`);
                doc
                    .fontSize(10.5)
                    .fillColor("#172033")
                    .text(`• ${item.text} (${meta.join(" | ")})`);
            }
        }
        else {
            doc
                .fontSize(10.5)
                .fillColor("#64748B")
                .text("No action items were identified in the transcript.");
        }
        addPageNumbers(doc);
        doc.end();
    });
    return `/api/meetings/${meetingId}/summary/pdf`;
}
