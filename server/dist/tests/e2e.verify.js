"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const assert_1 = __importDefault(require("assert"));
const aiNotes_service_1 = require("../services/aiNotes.service");
const pdf_service_1 = require("../services/pdf.service");
async function run() {
    const invalid = aiNotes_service_1.generatedNotesSchema.safeParse({
        summary: 123,
        keyPoints: [],
        decisions: [],
        actionItems: [{ text: "Test", priority: "CRITICAL" }],
    });
    assert_1.default.strictEqual(invalid.success, false, "Invalid AI output must fail Zod");
    console.log("PASS: Invalid AI output rejected by Zod");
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
    const tPath = (0, pdf_service_1.getTranscriptPdfPath)("test-id");
    const sPath = (0, pdf_service_1.getSummaryPdfPath)("test-id");
    assert_1.default.ok(tPath.endsWith("test-id-transcript.pdf"));
    assert_1.default.ok(sPath.endsWith("test-id-summary.pdf"));
    console.log("PASS: Separate transcript & summary PDF paths verified");
}
run().catch((err) => {
    console.error("E2E verification failed:", err);
    process.exit(1);
});
