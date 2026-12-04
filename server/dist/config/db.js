"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = connectDB;
const mongoose_1 = __importDefault(require("mongoose"));
const env_1 = require("./env");
async function connectDB() {
    try {
        await mongoose_1.default.connect(env_1.env.MONGODB_URI);
        console.log("MongoDB connected:", mongoose_1.default.connection.host);
    }
    catch (error) {
        console.warn("MongoDB connection failed (continuing without DB):", error instanceof Error ? error.message : error);
    }
}
