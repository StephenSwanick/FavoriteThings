import { Schema } from "mongoose";
import { registerModel } from "@/lib/register-model";
import type {
  GradeLevelStatus,
  IPlatformGradeLevel,
} from "@/lib/grade-catalog-types";

export interface IGradeLevelCatalogDocument {
  _id: string;
  levels: IPlatformGradeLevel[];
}

export const GRADE_LEVELS_DOC_ID = "gradeLevels";

const levelSchema = new Schema<IPlatformGradeLevel>(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    order: { type: Number, required: true },
    status: {
      type: String,
      enum: ["active", "deprecated"] as GradeLevelStatus[],
      default: "active",
    },
  },
  { _id: false },
);

const catalogSchema = new Schema<IGradeLevelCatalogDocument>(
  {
    _id: { type: String, required: true },
    levels: { type: [levelSchema], default: [] },
  },
  { collection: "admin", versionKey: false },
);

export const GradeLevelCatalog = registerModel<IGradeLevelCatalogDocument>(
  "GradeLevelCatalog",
  catalogSchema,
);

const ORDINALS = [
  "1st",
  "2nd",
  "3rd",
  "4th",
  "5th",
  "6th",
  "7th",
  "8th",
  "9th",
  "10th",
  "11th",
  "12th",
] as const;

export const DEFAULT_PLATFORM_GRADE_LEVELS: IPlatformGradeLevel[] = [
  { key: "pk", label: "Pre-K (PK)", order: 0, status: "active" },
  { key: "k", label: "Kindergarten (K)", order: 1, status: "active" },
  ...ORDINALS.map((ord, i) => ({
    key: String(i + 1),
    label: `${ord} Grade`,
    order: i + 2,
    status: "active" as const,
  })),
];