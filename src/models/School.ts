import { Schema } from "mongoose";
import { registerModel } from "@/lib/register-model";

export interface ISchool {
  name: string;
  slug: string;
  timezone: string;
  status: "active" | "disabled";
}

const schoolSchema = new Schema<ISchool>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    timezone: { type: String, required: true, default: "America/New_York" },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
  },
  { timestamps: true },
);

export const School = registerModel<ISchool>("School", schoolSchema);