import type { NextFunction, Request, Response } from "express";
import { GoogleGenAI, Modality } from "@google/genai";
import { z } from "zod";
import { env } from "../config/env";
import { AppError } from "../middleware/errorHandler";
import { TranscriptSegment } from "../models/TranscriptSegment";

const transcribeChunkSchema = z.object({
  meetingId: z.string().min(1),
  segmentId: z.string().min(1),
  audioBase64: z.string().min(1),
  mimeType: z.string().default("audio/wav"),
  startTimeMs: z.number().min(0),
  endTimeMs: z.number().min(0),
});

export async function createEphemeralSttToken(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!env.GEMINI_API_KEY) {
      throw new AppError(
        "GEMINI_API_KEY is not configured on the server",
        503
      );
    }

    const ai = new GoogleGenAI({
      apiKey: env.GEMINI_API_KEY,
      httpOptions: { apiVersion: "v1alpha" },
    });

    const now = Date.now();
    const expireTime = new Date(now + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(now + 60 * 1000).toISOString();

    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        liveConnectConstraints: {
          model: "models/gemini-3.5-transcribe-live",
          config: {
            responseModalities: [Modality.TEXT],
          },
        },
        httpOptions: { apiVersion: "v1alpha" },
      },
    });

    res.json({
      token: token.name,
      model: "models/gemini-3.5-transcribe-live",
      expiresAt: expireTime,
    });
  } catch (err) {
    next(err);
  }
}

export async function transcribeAudioChunk(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!env.GEMINI_API_KEY) {
      throw new AppError(
        "GEMINI_API_KEY is not configured on the server",
        503
      );
    }

    const payload = transcribeChunkSchema.parse(req.body);
    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

    const response = await ai.models.generateContent({
      model: env.LLM_MODEL,
      contents: [
        {
          inlineData: {
            mimeType: payload.mimeType,
            data: payload.audioBase64,
          },
        },
        {
          text: "Transcribe the spoken words in this audio accurately. Return ONLY the transcript text. If there is no intelligible speech or only silence, return an empty string.",
        },
      ],
    });

    const text = (response.text ?? "").trim();
    if (!text) {
      res.json({ segment: null });
      return;
    }

    const segment = await TranscriptSegment.findOneAndUpdate(
      { meetingId: payload.meetingId, segmentId: payload.segmentId },
      {
        $setOnInsert: {
          meetingId: payload.meetingId,
          segmentId: payload.segmentId,
          text,
          speakerId: null,
          startTimeMs: payload.startTimeMs,
          endTimeMs: payload.endTimeMs,
          status: "final",
        },
      },
      { upsert: true, new: true }
    ).lean();

    res.json({ segment });
  } catch (err) {
    next(err);
  }
}
