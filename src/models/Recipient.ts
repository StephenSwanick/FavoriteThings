import { Schema, model, models, Types } from "mongoose";

export type RecipientType = "teacher" | "bus" | "aide" | "office" | "other";

export interface IRecipient {
  schoolId: Types.ObjectId;
  gradeIds: Types.ObjectId[];
  clerkUserId?: string;
  recipientType: RecipientType;
  displayName: string;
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
}

const recipientSchema = new Schema<IRecipient>(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    gradeIds: [{ type: Schema.Types.ObjectId, ref: "Grade" }],
    clerkUserId: { type: String, index: true },
    recipientType: {
      type: String,
      enum: ["teacher", "bus", "aide", "office", "other"],
      default: "teacher",
    },
    displayName: { type: String, required: true },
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
  },
  { timestamps: true },
);

export const Recipient =
  models.Recipient ?? model<IRecipient>("Recipient", recipientSchema);
export type RecipientDoc = IRecipient & { _id: Types.ObjectId };