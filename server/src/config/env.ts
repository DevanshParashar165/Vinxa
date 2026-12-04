import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default("5000"),
  MONGODB_URI: z.string().default("mongodb://localhost:27017/vinxa"),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  GEMINI_API_KEY: z.string().optional(),
  LLM_PROVIDER: z.enum(["gemini"]).default("gemini"),
  LLM_MODEL: z.string().default("gemini-2.5-flash"),
  PDF_STORAGE_DIR: z.string().default("storage/pdfs"),
});

export const env = envSchema.parse(process.env);
