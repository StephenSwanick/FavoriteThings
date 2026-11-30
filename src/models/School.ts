import { Schema, model, models, Types } from "mongoose";

export interface ISchool {
  name: string;
  slug: string;
  invitePolicy: "email_or_code";
}

const schoolSchema = new Schema<ISchool>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    invitePolicy: {
      type: String,
      enum: ["email_or_code"],
      default: "email_or_code",
    },
  },
  { timestamps: true },
);

export const School = models.School ?? model<ISchool>("School", schoolSchema);
export type SchoolDoc = ISchool & { _id: Types.ObjectId };
