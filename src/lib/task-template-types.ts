export const TASK_TEMPLATE_STATUSES = ["active", "deprecated"] as const;
export type TaskTemplateStatus = (typeof TASK_TEMPLATE_STATUSES)[number];

export interface ITaskTemplate {
  key: string;
  title: string;
  description?: string;
  order: number;
  status: TaskTemplateStatus;
}

export function normalizeTaskTemplateKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}