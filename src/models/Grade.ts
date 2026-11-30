import { Schema, model, models, Types } from "mongoose";

export interface IGrade {
  schoolId: Types.ObjectId;
  name: string;
  slug: string;
  joinCode: string;
}

const gradeSchema = new Schema<IGrade>(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    name: { type: String, required: true },
    slug: { type: String, required: true, lowercase: true },
    joinCode: { type: String, required: true },
  },
  { timestamps: true },
);

gradeSchema.index({ schoolId: 1, slug: 1 }, { unique: true });

export const Grade = models.Grade ?? model<IGrade>("Grade", gradeSchema);
export type GradeDoc = IGrade & { _id: Types.ObjectId };
