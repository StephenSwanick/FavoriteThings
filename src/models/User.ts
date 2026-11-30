import { Schema, model, models } from "mongoose";
import type { AppRole } from "@/lib/roles";

export interface IUser {
  clerkUserId: string;
  email: string;
  name?: string;
  roles: AppRole[];
}

const userSchema = new Schema<IUser>(
  {
    clerkUserId: { type: String, required: true, unique: true },
    email: { type: String, required: true, index: true },
    name: String,
    roles: {
      type: [String],
      default: [],
      enum: ["ft_admin", "school_admin", "coordinator", "parent", "recipient"],
    },
  },
  { timestamps: true },
);

export const User = models.User ?? model<IUser>("User", userSchema);
