import type { ISchoolTask } from "@/lib/school-task-types";

export type SchoolTaskSubdoc = ISchoolTask & {
  _id?: { toString(): string };
  createdAt?: Date;
  updatedAt?: Date;
};

export function findSchoolTaskById(
  tasks: SchoolTaskSubdoc[] | undefined,
  taskId: string,
): SchoolTaskSubdoc | undefined {
  return tasks?.find((t) => t._id && String(t._id) === taskId);
}

function taskCreatedAtMs(value: unknown): number {
  if (!value) return 0;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string") {
    const ms = Date.parse(value);
    return Number.isNaN(ms) ? 0 : ms;
  }
  return 0;
}

export function sortedSchoolTasks(tasks: SchoolTaskSubdoc[] | undefined): SchoolTaskSubdoc[] {
  const list = Array.isArray(tasks) ? tasks : [];
  return [...list].sort(
    (a, b) => taskCreatedAtMs(b.createdAt) - taskCreatedAtMs(a.createdAt),
  );
}