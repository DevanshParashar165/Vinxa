import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const envSchema = z.object({
  NODE_ENV: z.string().default("development"),
  PORT: z.string().default("5000"),
  MONGODB_URI: z.string().default("mongodb://localhost:27017/vinxa"),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  GEMINI_API_KEY: z.string().optional(),
  GNANI_API_KEY: z.string().optional(),
  GNANI_WS_URL: z.string().default("wss://api.vachana.ai/stt/v3/stream"),
  GNANI_LANGUAGE_CODE: z.string().default("en-IN"),
  GNANI_MODEL: z.string().default("prisma-v3.0"),
  LLM_PROVIDER: z.enum(["gemini"]).default("gemini"),
  LLM_MODEL: z.string().default("gemini-3.5-flash-lite"),
  PDF_STORAGE_DIR: z.string().default("storage/pdfs"),
  MAX_VIDEO_PARTICIPANTS: z.coerce.number().int().min(2).max(20).default(6),
  INVITE_EXPIRY_HOURS: z.coerce.number().min(1).default(24),
  STUN_SERVERS: z
    .string()
    .default("stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302"),
  TURN_URL: z.string().optional(),
  TURN_USERNAME: z.string().optional(),
  TURN_CREDENTIAL: z.string().optional(),
});

export const env = envSchema.parse(process.env);
