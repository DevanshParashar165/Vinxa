"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const path_1 = __importDefault(require("path"));
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("zod");
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, "../../.env") });
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.string().default("development"),
    PORT: zod_1.z.string().default("5000"),
    MONGODB_URI: zod_1.z.string().default("mongodb://localhost:27017/vinxa"),
    CLIENT_URL: zod_1.z.string().default("http://localhost:5173"),
    GEMINI_API_KEY: zod_1.z.string().optional(),
    GNANI_API_KEY: zod_1.z.string().optional(),
    GNANI_WS_URL: zod_1.z.string().default("wss://api.vachana.ai/stt/v3/stream"),
    GNANI_LANGUAGE_CODE: zod_1.z.string().default("en-IN"),
    GNANI_MODEL: zod_1.z.string().default("prisma-v3.0"),
    LLM_PROVIDER: zod_1.z.enum(["gemini"]).default("gemini"),
    LLM_MODEL: zod_1.z.string().default("gemini-3.5-flash-lite"),
    PDF_STORAGE_DIR: zod_1.z.string().default("storage/pdfs"),
});
exports.env = envSchema.parse(process.env);
