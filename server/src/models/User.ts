import mongoose, { Schema, type Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: "host" | "participant" | "admin";
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    avatarUrl: { type: String, default: null },
    role: {
      type: String,
      enum: ["host", "participant", "admin"],
      default: "host",
    },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", userSchema);
