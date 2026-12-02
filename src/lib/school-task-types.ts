export const SCHOOL_TASK_STATUSES = ["active", "complete", "archived"] as const;
export type SchoolTaskStatus = (typeof SCHOOL_TASK_STATUSES)[number];

export interface ISchoolTaskSubtask {
  rosterEntryId: string;
  label?: string;
  done: boolean;
  doneAt?: Date;
  doneByClerkUserId?: string;
}

export interface ISchoolTask {
  templateKey?: string;
  customTitle?: string;
  title: string;
  coordinatorGradeKeys: string[];
  createdByClerkUserId: string;
  memberClerkUserIds: string[];
  subtasks: ISchoolTaskSubtask[];
  status: SchoolTaskStatus;
  completedAt?: Date;
  archivedAt?: Date;
}

export type SerializedSchoolTaskSubtask = {
  id: string;
  rosterEntryId: string;
  label: string;
  done: boolean;
  doneAt?: string;
  doneByClerkUserId?: string;
};

export type SerializedSchoolTask = {
  id: string;
  schoolId: string;
  templateKey?: string;
  customTitle?: string;
  title: string;
  coordinatorGradeKeys: string[];
  createdByClerkUserId: string;
  memberClerkUserIds: string[];
  subtasks: SerializedSchoolTaskSubtask[];
  status: SchoolTaskStatus;
  completedAt?: string;
  archivedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  canManage?: boolean;
};

export function taskMemberClerkIds(task: Pick<ISchoolTask, "memberClerkUserIds" | "createdByClerkUserId">): string[] {
  const set = new Set<string>();
  set.add(task.createdByClerkUserId);
  for (const id of task.memberClerkUserIds ?? []) {
    if (id?.trim()) set.add(id.trim());
  }
  return [...set];
}

export function isSchoolTaskMember(
  task: Pick<ISchoolTask, "memberClerkUserIds" | "createdByClerkUserId">,
  clerkUserId: string,
): boolean {
  return taskMemberClerkIds(task).includes(clerkUserId);
}

export function recomputeSchoolTaskStatus(
  task: Pick<ISchoolTask, "subtasks" | "status">,
): SchoolTaskStatus {
  if (task.status === "archived") return "archived";
  const subs = task.subtasks ?? [];
  if (subs.length === 0) return "active";
  const allDone = subs.every((s) => s.done);
  return allDone ? "complete" : "active";
}