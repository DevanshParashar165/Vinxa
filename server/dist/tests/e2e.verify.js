"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const assert_1 = __importDefault(require("assert"));
const fs_1 = __importDefault(require("fs"));
const aiNotes_service_1 = require("../services/aiNotes.service");
const pdf_service_1 = require("../services/pdf.service");
async function run() {
    // 1. Zod rejects invalid AI output
    const invalid = aiNotes_service_1.generatedNotesSchema.safeParse({
        summary: 123,
        keyPoints: [],
        decisions: [],
        actionItems: [{ text: "Test", priority: "CRITICAL" }],
    });
    assert_1.default.strictEqual(invalid.success, false, "Invalid AI output must fail Zod");
    console.log("PASS: Invalid AI output rejected by Zod");
    // 2. Zod accepts valid AI output
    const valid = aiNotes_service_1.generatedNotesSchema.safeParse({
        summary: "Discussed Q3 launch.",
        keyPoints: ["API ready"],
        decisions: ["Ship Friday"],
        actionItems: [
            {
                text: "Deploy backend",
                assignee: "Kartikey",
                dueDate: "Friday",
                priority: "HIGH",
            },
        ],
    });
    assert_1.default.strictEqual(valid.success, true, "Valid AI output must pass Zod");
    console.log("PASS: Valid AI output accepted by Zod");
    // 3. PDF generation creates real non-empty PDF
    const testId = "e2e-test-meeting";
    const url = await (0, pdf_service_1.generateMeetingPdf)(testId, "E2E Test Meeting", valid.data);
    assert_1.default.strictEqual(url, `/api/meetings/${testId}/notes/pdf`);
    const pdfPath = (0, pdf_service_1.getPdfFilePath)(testId);
    assert_1.default.strictEqual(fs_1.default.existsSync(pdfPath), true, "PDF file must exist");
    const stat = fs_1.default.statSync(pdfPath);
    assert_1.default.ok(stat.size > 500, "PDF file must be non-empty");
    fs_1.default.unlinkSync(pdfPath);
    console.log("PASS: PDF generated and verified on disk");
}
run().catch((err) => {
    console.error("E2E verification failed:", err);
    process.exit(1);
});
