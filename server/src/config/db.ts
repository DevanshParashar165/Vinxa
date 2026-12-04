import mongoose from "mongoose";
import { env } from "./env";

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log("MongoDB connected:", mongoose.connection.host);
  } catch (error) {
    console.warn(
      "MongoDB connection failed (continuing without DB):",
      error instanceof Error ? error.message : error
    );
  }
}
