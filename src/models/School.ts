import { Schema } from "mongoose";
import { registerModel } from "@/lib/register-model";
import type {
  ISchoolCustomGrade,
  ISchoolGradesTemplate,
} from "@/lib/grade-catalog-types";
import type {
  ISchoolCustomFavoriteField,
  ISchoolFavoritesTemplate,
  ISchoolFieldOverride,
} from "@/lib/favorite-field-types";
import {
  LINK_STATUSES,
  SCHOOL_COORDINATOR_STATUSES,
  type ISchoolCoordinatorEntry,
} from "@/lib/school-coordinator-types";
import {
  LINK_STATUSES as ROSTER_LINK_STATUSES,
  RECIPIENT_TYPES,
  SCHOOL_ROSTER_STATUSES,
  type ISchoolRosterEntry,
} from "@/lib/school-roster-types";
import {
  SCHOOL_TASK_STATUSES,
  type ISchoolTask,
  type ISchoolTaskSubtask,
} from "@/lib/school-task-types";

export interface ISchool {
  name: string;
  slug: string;
  timezone: string;
  status: "active" | "disabled";
  favoritesTemplate?: ISchoolFavoritesTemplate;
  gradesTemplate?: ISchoolGradesTemplate;
  schoolRoster?: ISchoolRosterEntry[];
  schoolCoordinators?: ISchoolCoordinatorEntry[];
  schoolTasks?: ISchoolTask[];
}

const selectConfigSchema = new Schema(
  {
    options: { type: [String], default: [] },
    otherOptionKey: { type: String, default: "other" },
  },
  { _id: false },
);

const schoolFieldOverrideSchema = new Schema<ISchoolFieldOverride>(
  {
    label: String,
    required: Boolean,
    helpText: String,
  },
  { _id: false },
);

const schoolCustomFieldSchema = new Schema<ISchoolCustomFavoriteField>(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    fieldType: {
      type: String,
      enum: [
        "short_text",
        "long_text",
        "url",
        "single_select",
        "single_select_with_other",
      ],
      required: true,
    },
    required: { type: Boolean, default: false },
    helpText: String,
    select: selectConfigSchema,
  },
  { _id: false },
);

const schoolCustomGradeSchema = new Schema<ISchoolCustomGrade>(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
  },
  { _id: false },
);

const gradesTemplateSchema = new Schema<ISchoolGradesTemplate>(
  {
    enabledPlatformGradeKeys: { type: [String], default: [] },
    customGrades: { type: [schoolCustomGradeSchema], default: [] },
  },
  { _id: false },
);

const favoritesTemplateSchema = new Schema<ISchoolFavoritesTemplate>(
  {
    enabledPlatformFieldKeys: { type: [String], default: [] },
    overrides: { type: Schema.Types.Mixed, default: {} },
    customFields: { type: [schoolCustomFieldSchema], default: [] },
  },
  { _id: false },
);

const schoolRosterEntrySchema = new Schema<ISchoolRosterEntry>(
  {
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
    gradeCatalogKeys: { type: [String], default: [] },
    workEmail: String,
    giftEmail: String,
    locationLabel: String,
    favoriteAnswers: { type: Schema.Types.Mixed, default: {} },
    linkStatus: {
      type: String,
      enum: ROSTER_LINK_STATUSES,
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
  { _id: true },
);

const schoolTaskSubtaskSchema = new Schema<ISchoolTaskSubtask>(
  {
    rosterEntryId: { type: String, required: true },
    label: String,
    done: { type: Boolean, default: false },
    doneAt: Date,
    doneByClerkUserId: String,
  },
  { _id: true },
);

const schoolTaskSchema = new Schema<ISchoolTask>(
  {
    templateKey: String,
    customTitle: String,
    title: { type: String, required: true },
    coordinatorGradeKeys: { type: [String], default: [] },
    createdByClerkUserId: { type: String, required: true },
    memberClerkUserIds: { type: [String], default: [] },
    subtasks: { type: [schoolTaskSubtaskSchema], default: [] },
    status: {
      type: String,
      enum: SCHOOL_TASK_STATUSES,
      default: "active",
    },
    completedAt: Date,
    archivedAt: Date,
  },
  { _id: true, timestamps: true },
);

const schoolCoordinatorEntrySchema = new Schema<ISchoolCoordinatorEntry>(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    workEmail: { type: String, required: true },
    gradeCatalogKeys: { type: [String], default: [] },
    linkStatus: {
      type: String,
      enum: LINK_STATUSES,
      default: "unlinked",
    },
    linkedProfileId: { type: Schema.Types.ObjectId },
    clerkUserId: String,
    status: {
      type: String,
      enum: SCHOOL_COORDINATOR_STATUSES,
      default: "active",
    },
  },
  { _id: true },
);

const schoolSchema = new Schema<ISchool>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    timezone: { type: String, required: true, default: "America/New_York" },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
    favoritesTemplate: {
      type: favoritesTemplateSchema,
      default: () => ({
        enabledPlatformFieldKeys: [],
        overrides: {},
        customFields: [],
      }),
    },
    gradesTemplate: {
      type: gradesTemplateSchema,
      default: () => ({
        enabledPlatformGradeKeys: [],
        customGrades: [],
      }),
    },
    schoolRoster: {
      type: [schoolRosterEntrySchema],
      default: [],
    },
    schoolCoordinators: {
      type: [schoolCoordinatorEntrySchema],
      default: [],
    },
    schoolTasks: {
      type: [schoolTaskSchema],
      default: [],
    },
  },
  { timestamps: true },
);

export const School = registerModel<ISchool>("School", schoolSchema);

export function emptyGradesTemplate(): ISchoolGradesTemplate {
  return { enabledPlatformGradeKeys: [], customGrades: [] };
}

export function serializeGradesTemplate(
  template: ISchoolGradesTemplate | undefined,
): ISchoolGradesTemplate {
  const t = template ?? emptyGradesTemplate();
  return {
    enabledPlatformGradeKeys: [...(t.enabledPlatformGradeKeys ?? [])],
    customGrades: (t.customGrades ?? []).map((g) => ({
      key: g.key,
      label: g.label,
    })),
  };
}

export function emptyFavoritesTemplate(): ISchoolFavoritesTemplate {
  return {
    enabledPlatformFieldKeys: [],
    overrides: {},
    customFields: [],
  };
}

function plainCustomField(
  c: ISchoolCustomFavoriteField,
): ISchoolCustomFavoriteField {
  const raw = c as ISchoolCustomFavoriteField & {
    toObject?: () => ISchoolCustomFavoriteField;
  };
  const field = typeof raw.toObject === "function" ? raw.toObject() : c;
  return {
    key: field.key,
    label: field.label,
    fieldType: field.fieldType,
    required: Boolean(field.required),
    ...(field.helpText ? { helpText: field.helpText } : {}),
    ...(field.select?.options?.length
      ? {
          select: {
            options: [...field.select.options],
            ...(field.select.otherOptionKey
              ? { otherOptionKey: field.select.otherOptionKey }
              : {}),
          },
        }
      : {}),
  };
}

export function serializeFavoritesTemplate(
  template: ISchoolFavoritesTemplate | undefined,
): ISchoolFavoritesTemplate {
  const t = template ?? emptyFavoritesTemplate();
  const overrides: Record<string, ISchoolFieldOverride> = {};
  if (t.overrides instanceof Map) {
    for (const [k, v] of t.overrides.entries()) {
      overrides[k] = v as ISchoolFieldOverride;
    }
  } else {
    Object.assign(overrides, t.overrides ?? {});
  }
  return {
    enabledPlatformFieldKeys: [...(t.enabledPlatformFieldKeys ?? [])],
    overrides,
    customFields: (t.customFields ?? []).map(plainCustomField),
  };
}