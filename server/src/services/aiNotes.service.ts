import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { env } from "../config/env";
import { AppError } from "../middleware/errorHandler";

export const generatedNotesSchema = z.object({
  summary: z.string(),
  keyPoints: z.array(z.string()),
  decisions: z.array(z.string()),
  actionItems: z.array(
    z.object({
      text: z.string(),
      assignee: z.string().nullable().default(null),
      dueDate: z.string().nullable().default(null),
      priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
    })
  ),
});

export type GeneratedNotes = z.infer<typeof generatedNotesSchema>;

const CHUNK_CHAR_LIMIT = 12000;

function chunkText(text: string, limit = CHUNK_CHAR_LIMIT): string[] {
  if (text.length <= limit) return [text];

  const lines = text.split("\n");
  const chunks: string[] = [];
  let current = "";

  for (const line of lines) {
    if (current.length + line.length + 1 > limit && current.length > 0) {
      chunks.push(current);
      current = line;
    } else {
      current = current ? `${current}\n${line}` : line;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function callLlmForNotes(prompt: string): Promise<GeneratedNotes> {
  if (!env.GEMINI_API_KEY) {
    throw new AppError("GEMINI_API_KEY is not configured on the server", 500);
  }

  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: env.LLM_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new AppError("Empty response from LLM provider", 502);
  }

  const parsedJson = JSON.parse(rawText);
  return generatedNotesSchema.parse(parsedJson);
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

export async function generateMeetingNotesFromTranscript(
  transcriptText: string
): Promise<GeneratedNotes> {
  const chunks = chunkText(transcriptText);

  if (chunks.length === 1) {
    return callLlmForNotes(
      `${SYSTEM_RULES}\n\nTRANSCRIPT:\n${chunks[0]}`
    );
  }

  // Process each chunk then synthesize
  const partialNotes: GeneratedNotes[] = [];
  for (let i = 0; i < chunks.length; i++) {
    const partial = await callLlmForNotes(
      `${SYSTEM_RULES}\n\nTRANSCRIPT PART ${i + 1} OF ${chunks.length}:\n${chunks[i]}`
    );
    partialNotes.push(partial);
  }

  return callLlmForNotes(
    `${SYSTEM_RULES}\n\nSynthesize these partial meeting notes into one cohesive, deduplicated final JSON object without inventing any details:\n${JSON.stringify(partialNotes, null, 2)}`
  );
}
