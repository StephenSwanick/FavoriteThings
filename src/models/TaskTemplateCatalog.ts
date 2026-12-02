import { Schema } from "mongoose";
import { registerModel } from "@/lib/register-model";
import type { ITaskTemplate, TaskTemplateStatus } from "@/lib/task-template-types";

export interface ITaskTemplateCatalogDocument {
  _id: string;
  templates: ITaskTemplate[];
}

export const TASK_TEMPLATES_DOC_ID = "taskTemplates";

const templateSchema = new Schema<ITaskTemplate>(
  {
    key: { type: String, required: true },
    title: { type: String, required: true },
    description: String,
    order: { type: Number, required: true },
    status: {
      type: String,
      enum: ["active", "deprecated"] as TaskTemplateStatus[],
      default: "active",
    },
  },
  { _id: false },
);

const catalogSchema = new Schema<ITaskTemplateCatalogDocument>(
  {
    _id: { type: String, required: true },
    templates: { type: [templateSchema], default: [] },
  },
  { collection: "admin", versionKey: false },
);

export const TaskTemplateCatalog = registerModel<ITaskTemplateCatalogDocument>(
  "TaskTemplateCatalog",
  catalogSchema,
);

export const DEFAULT_TASK_TEMPLATES: ITaskTemplate[] = [
  {
    key: "birthday_treat",
    title: "Birthday Treat",
    description: "Monthly birthday treats for selected staff.",
    order: 0,
    status: "active",
  },
];