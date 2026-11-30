import { Schema, model, models } from "mongoose";

export interface IUser {
  clerkUserId: string;
  email: string;
  name?: string;
  imageUrl?: string;
  lastSeenAt?: Date;
}

const userSchema = new Schema<IUser>(
  {
    clerkUserId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, index: true },
    name: String,
    imageUrl: String,
    lastSeenAt: Date,
  },
  { timestamps: true },
);

export const User = models.User ?? model<IUser>("User", userSchema);