import assert from "assert";
import { generatedNotesSchema } from "../services/aiNotes.service";
import { getSummaryPdfPath, getTranscriptPdfPath } from "../services/pdf.service";

async function run() {
  const invalid = generatedNotesSchema.safeParse({
    summary: 123,
    keyPoints: [],
    decisions: [],
    actionItems: [{ text: "Test", priority: "CRITICAL" }],
  });
  assert.strictEqual(invalid.success, false, "Invalid AI output must fail Zod");
  console.log("PASS: Invalid AI output rejected by Zod");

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

  const tPath = getTranscriptPdfPath("test-id");
  const sPath = getSummaryPdfPath("test-id");
  assert.ok(tPath.endsWith("test-id-transcript.pdf"));
  assert.ok(sPath.endsWith("test-id-summary.pdf"));
  console.log("PASS: Separate transcript & summary PDF paths verified");
}

run().catch((err) => {
  console.error("E2E verification failed:", err);
  process.exit(1);
});
