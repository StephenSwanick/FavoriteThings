import { Schema, Types } from "mongoose";
import { registerModel } from "@/lib/register-model";
import {
  LINK_STATUSES,
  RECIPIENT_TYPES,
  SCHOOL_ROSTER_STATUSES,
  type ISchoolRoster,
} from "@/lib/school-roster-types";

const schoolRosterSchema = new Schema<ISchoolRoster>(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    birthMonth: { type: Number, required: true, min: 1, max: 12 },
    birthDay: { type: Number, required: true, min: 1, max: 31 },
    birthYear: { type: Number, min: 1900, max: 2100 },
    recipientType: {
      type: String,
      enum: RECIPIENT_TYPES,
      required: true,
    },
    schoolWide: { type: Boolean, default: false },
    gradeCatalogKeys: { type: [String], default: [] },
    workEmail: String,
    giftEmail: String,
    locationLabel: String,
    favoriteAnswers: { type: Schema.Types.Mixed, default: {} },
    linkStatus: {
      type: String,
      enum: LINK_STATUSES,
      default: "unlinked",
    },
    linkedProfileId: { type: Schema.Types.ObjectId },
    clerkUserId: String,
    status: {
      type: String,
      enum: SCHOOL_ROSTER_STATUSES,
      default: "active",
    },
  },
  { timestamps: true, collection: "schoolRoster" },
);

schoolRosterSchema.index({ schoolId: 1, status: 1 });
schoolRosterSchema.index({ schoolId: 1, lastName: 1, firstName: 1 });

export const SchoolRoster = registerModel<ISchoolRoster>(
  "SchoolRoster",
  schoolRosterSchema,
);

export type SchoolRosterDocument = ISchoolRoster & {
  _id: Types.ObjectId;
};