import { Schema, model, models, Types } from "mongoose";

export type AppRole = "teacher" | "coordinator" | "parent";

export interface IUser {
  _id: Types.ObjectId;
  clerkUserId: string;
  email: string;
  name?: string;
  role: AppRole;
  schoolIds: Types.ObjectId[];
}

const userSchema = new Schema<IUser>({
  clerkUserId: { type: String, required: true, unique: true },
  email: { type: String, required: true },
  name: String,
  role: {
    type: String,
    enum: ["teacher", "coordinator", "parent"],
    default: "teacher",
  },
  schoolIds: [{ type: Schema.Types.ObjectId, ref: "School" }],
});

export const User = models.User ?? model<IUser>("User", userSchema);