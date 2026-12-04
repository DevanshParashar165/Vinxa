import type { NextFunction, Request, Response } from "express";
import { GoogleGenAI, Modality } from "@google/genai";
import { env } from "../config/env";
import { AppError } from "../middleware/errorHandler";

export async function createEphemeralSttToken(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!env.GEMINI_API_KEY) {
      throw new AppError("GEMINI_API_KEY is not configured on the server", 500);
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
