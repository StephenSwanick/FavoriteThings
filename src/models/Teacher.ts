import { Schema, model, models, Types } from "mongoose";

export interface ITeacher {
  _id: Types.ObjectId;
  schoolId: Types.ObjectId;
  gradeId: Types.ObjectId;
  clerkUserId?: string;
  name: string;
  room?: string;
  giftEmail?: string;
  coffee?: string;
  sweetTreat?: string;
  lunchSpot?: string;
  favoriteStore?: string;
  favoriteColor?: string;
  dietaryNotes?: string;
  wishlistUrl?: string;
  funFact?: string;
  treatParentName?: string;
  treatDescription?: string;
  treatDelivered: boolean;
}

const teacherSchema = new Schema<ITeacher>(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    gradeId: { type: Schema.Types.ObjectId, ref: "Grade", required: true },
    clerkUserId: { type: String, index: true },
    name: { type: String, required: true },
    room: String,
    giftEmail: String,
    coffee: String,
    sweetTreat: String,
    lunchSpot: String,
    favoriteStore: String,
    favoriteColor: String,
    dietaryNotes: String,
    wishlistUrl: String,
    funFact: String,
    treatParentName: String,
    treatDescription: String,
    treatDelivered: { type: Boolean, default: false },
  },
  { timestamps: true },
);

teacherSchema.index({ gradeId: 1 });

export const Teacher =
  models.Teacher ?? model<ITeacher>("Teacher", teacherSchema);