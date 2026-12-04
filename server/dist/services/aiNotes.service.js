"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generatedNotesSchema = void 0;
exports.generateMeetingNotesFromTranscript = generateMeetingNotesFromTranscript;
const genai_1 = require("@google/genai");
const zod_1 = require("zod");
const env_1 = require("../config/env");
const errorHandler_1 = require("../middleware/errorHandler");
exports.generatedNotesSchema = zod_1.z.object({
    summary: zod_1.z.string(),
    keyPoints: zod_1.z.array(zod_1.z.string()),
    decisions: zod_1.z.array(zod_1.z.string()),
    actionItems: zod_1.z.array(zod_1.z.object({
        text: zod_1.z.string(),
        assignee: zod_1.z.string().nullable().default(null),
        dueDate: zod_1.z.string().nullable().default(null),
        priority: zod_1.z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
    })),
});
const CHUNK_CHAR_LIMIT = 12000;
function chunkText(text, limit = CHUNK_CHAR_LIMIT) {
    if (text.length <= limit)
        return [text];
    const lines = text.split("\n");
    const chunks = [];
    let current = "";
    for (const line of lines) {
        if (current.length + line.length + 1 > limit && current.length > 0) {
            chunks.push(current);
            current = line;
        }
        else {
            current = current ? `${current}\n${line}` : line;
        }
    }
    if (current)
        chunks.push(current);
    return chunks;
}
async function callLlmForNotes(prompt) {
    if (!env_1.env.GEMINI_API_KEY) {
        throw new errorHandler_1.AppError("GEMINI_API_KEY is not configured on the server", 500);
    }
    const ai = new genai_1.GoogleGenAI({ apiKey: env_1.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
        model: env_1.env.LLM_MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
        },
    });
    const rawText = response.text;
    if (!rawText) {
        throw new errorHandler_1.AppError("Empty response from LLM provider", 502);
    }
    const parsedJson = JSON.parse(rawText);
    return exports.generatedNotesSchema.parse(parsedJson);
}
const SYSTEM_RULES = `You are Vinxa, an enterprise meeting intelligence assistant.
Extract structured meeting notes strictly from the provided transcript.
CRITICAL RULES:
- Do NOT invent decisions, names, assignees, or deadlines that are not explicitly supported by the transcript.
- Set assignee to null unless a person's name is explicitly stated.
- Set dueDate to null unless a deadline/date is explicitly stated.
- Priority must be one of: "LOW", "MEDIUM", "HIGH", "URGENT".
- Return ONLY valid JSON matching:
{
  "summary": "string",
  "keyPoints": ["string"],
  "decisions": ["string"],
  "actionItems": [{ "text": "string", "assignee": "string | null", "dueDate": "string | null", "priority": "LOW | MEDIUM | HIGH | URGENT" }]
}`;
async function generateMeetingNotesFromTranscript(transcriptText) {
    const chunks = chunkText(transcriptText);
    if (chunks.length === 1) {
        return callLlmForNotes(`${SYSTEM_RULES}\n\nTRANSCRIPT:\n${chunks[0]}`);
    }
    // Process each chunk then synthesize
    const partialNotes = [];
    for (let i = 0; i < chunks.length; i++) {
        const partial = await callLlmForNotes(`${SYSTEM_RULES}\n\nTRANSCRIPT PART ${i + 1} OF ${chunks.length}:\n${chunks[i]}`);
        partialNotes.push(partial);
    }
    return callLlmForNotes(`${SYSTEM_RULES}\n\nSynthesize these partial meeting notes into one cohesive, deduplicated final JSON object without inventing any details:\n${JSON.stringify(partialNotes, null, 2)}`);
}
