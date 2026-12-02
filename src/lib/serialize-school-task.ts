import type {
  SerializedSchoolTask,
  SerializedSchoolTaskSubtask,
} from "@/lib/school-task-types";
import type { SchoolTaskSubdoc } from "@/lib/school-task-on-school";

function toIso(value: unknown): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return undefined;
}

function serializeSubtask(
  s: SchoolTaskSubdoc["subtasks"][number] & {
    _id?: { toString(): string };
  },
): SerializedSchoolTaskSubtask {
  return {
    id: s._id ? String(s._id) : "",
    rosterEntryId: String(s.rosterEntryId),
    label: s.label ?? "",
    done: Boolean(s.done),
    ...(toIso(s.doneAt) ? { doneAt: toIso(s.doneAt) } : {}),
    ...(s.doneByClerkUserId ? { doneByClerkUserId: s.doneByClerkUserId } : {}),
  };
}

export function serializeSchoolTask(
  task: SchoolTaskSubdoc,
  schoolId: string,
  opts?: { canManage?: boolean },
): SerializedSchoolTask {
  const raw = task as SchoolTaskSubdoc & {
    toObject?: () => SchoolTaskSubdoc;
  };
  const t = typeof raw.toObject === "function" ? raw.toObject() : task;
  return {
    id: task._id ? String(task._id) : "",
    schoolId,
    ...(t.templateKey ? { templateKey: t.templateKey } : {}),
    ...(t.customTitle ? { customTitle: t.customTitle } : {}),
    title: t.title,
    coordinatorGradeKeys: [...(t.coordinatorGradeKeys ?? [])],
    createdByClerkUserId: t.createdByClerkUserId,
    memberClerkUserIds: [...(t.memberClerkUserIds ?? [])],
    subtasks: (t.subtasks ?? []).map((s) =>
      serializeSubtask(s as SchoolTaskSubdoc["subtasks"][number] & { _id?: { toString(): string } }),
    ),
    status: t.status,
    ...(toIso(t.completedAt) ? { completedAt: toIso(t.completedAt) } : {}),
    ...(toIso(t.archivedAt) ? { archivedAt: toIso(t.archivedAt) } : {}),
    ...(toIso(task.createdAt) ? { createdAt: toIso(task.createdAt) } : {}),
    ...(toIso(task.updatedAt) ? { updatedAt: toIso(task.updatedAt) } : {}),
    ...(opts?.canManage !== undefined ? { canManage: opts.canManage } : {}),
  };
}