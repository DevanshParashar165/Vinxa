"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("zod");
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    PORT: zod_1.z.string().default("5000"),
    MONGODB_URI: zod_1.z.string().default("mongodb://localhost:27017/vinxa"),
    CLIENT_URL: zod_1.z.string().default("http://localhost:5173"),
    GEMINI_API_KEY: zod_1.z.string().optional(),
    LLM_PROVIDER: zod_1.z.enum(["gemini"]).default("gemini"),
    LLM_MODEL: zod_1.z.string().default("gemini-2.5-flash"),
    PDF_STORAGE_DIR: zod_1.z.string().default("storage/pdfs"),
});
exports.env = envSchema.parse(process.env);
