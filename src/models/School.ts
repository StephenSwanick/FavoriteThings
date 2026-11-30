import { Schema, model, models, Types } from "mongoose";

export interface ISchool {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  createdAt: Date;
}

const schoolSchema = new Schema<ISchool>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const School = models.School ?? model<ISchool>("School", schoolSchema);