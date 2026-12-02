import { connectDb } from "@/lib/db";
import type { ITaskTemplate } from "@/lib/task-template-types";
import {
  DEFAULT_TASK_TEMPLATES,
  TASK_TEMPLATES_DOC_ID,
  TaskTemplateCatalog,
} from "@/models/TaskTemplateCatalog";

/** Brief mistaken id; folded into `taskTemplates` if present. */
const MISTAKEN_TASK_TEMPLATES_DOC_ID = "tasks";

export const TASK_TEMPLATES_MONGO_COLLECTION = "admin";

function mergeMissingDefaultTemplates(
  templates: ITaskTemplate[],
): { templates: ITaskTemplate[]; changed: boolean } {
  const out = [...templates];
  let changed = false;
  for (const def of DEFAULT_TASK_TEMPLATES) {
    if (out.some((t) => t.key === def.key)) continue;
    out.push({ ...def });
    changed = true;
  }
  return { templates: out, changed };
}

export async function ensureTaskTemplateCatalog(): Promise<ITaskTemplate[]> {
  await connectDb();
  let doc = await TaskTemplateCatalog.findById(TASK_TEMPLATES_DOC_ID);
  if (!doc) {
    const mistaken = await TaskTemplateCatalog.findById(MISTAKEN_TASK_TEMPLATES_DOC_ID);
    const base = mistaken?.templates?.length ? [...mistaken.templates] : [];
    const { templates } = mergeMissingDefaultTemplates(base);
    doc = await TaskTemplateCatalog.create({
      _id: TASK_TEMPLATES_DOC_ID,
      templates,
    });
    if (mistaken) {
      await TaskTemplateCatalog.deleteOne({ _id: MISTAKEN_TASK_TEMPLATES_DOC_ID });
    }
  } else {
    const { templates, changed } = mergeMissingDefaultTemplates(doc.templates ?? []);
    if (changed) {
      doc.templates = templates;
      doc.markModified("templates");
      await doc.save();
    }
  }
  return [...doc.templates].sort(
    (a, b) => a.order - b.order || a.title.localeCompare(b.title),
  );
}

export function activeTaskTemplates(templates: ITaskTemplate[]): ITaskTemplate[] {
  return templates.filter((t) => t.status === "active");
}

export function findTaskTemplateByKey(
  templates: ITaskTemplate[],
  key: string,
): ITaskTemplate | undefined {
  const k = key.trim();
  return templates.find((t) => t.key === k);
}