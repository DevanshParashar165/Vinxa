import assert from "assert";
import fs from "fs";
import { generatedNotesSchema } from "../services/aiNotes.service";
import { generateMeetingPdf, getPdfFilePath } from "../services/pdf.service";

async function run() {
  // 1. Zod rejects invalid AI output
  const invalid = generatedNotesSchema.safeParse({
    summary: 123,
    keyPoints: [],
    decisions: [],
    actionItems: [{ text: "Test", priority: "CRITICAL" }],
  });
  assert.strictEqual(invalid.success, false, "Invalid AI output must fail Zod");
  console.log("PASS: Invalid AI output rejected by Zod");

  // 2. Zod accepts valid AI output
  const valid = generatedNotesSchema.safeParse({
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
  assert.strictEqual(valid.success, true, "Valid AI output must pass Zod");
  console.log("PASS: Valid AI output accepted by Zod");

  // 3. PDF generation creates real non-empty PDF
  const testId = "e2e-test-meeting";
  const url = await generateMeetingPdf(testId, "E2E Test Meeting", valid.data);
  assert.strictEqual(url, `/api/meetings/${testId}/notes/pdf`);
  const pdfPath = getPdfFilePath(testId);
  assert.strictEqual(fs.existsSync(pdfPath), true, "PDF file must exist");
  const stat = fs.statSync(pdfPath);
  assert.ok(stat.size > 500, "PDF file must be non-empty");
  fs.unlinkSync(pdfPath);
  console.log("PASS: PDF generated and verified on disk");
}

run().catch((err) => {
  console.error("E2E verification failed:", err);
  process.exit(1);
});
