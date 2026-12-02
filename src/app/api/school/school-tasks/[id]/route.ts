import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { coordinatorGradeKeysForSchool } from "@/lib/coordinator-grade-scope";
import { resolveCoordinatorStaffScope } from "@/lib/coordinator-staff-auth";
import { buildSubtasksFromRosterIds } from "@/lib/parse-school-task-create";
import { findSchoolTaskById } from "@/lib/school-task-on-school";
import { validateMemberClerkUserIds } from "@/lib/school-task-invites";
import {
  isSchoolTaskMember,
  recomputeSchoolTaskStatus,
} from "@/lib/school-task-types";
import { serializeSchoolTask } from "@/lib/serialize-school-task";
import { School } from "@/models/School";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const url = new URL(request.url);
  const schoolIdParam = url.searchParams.get("schoolId") ?? undefined;
  const { id: taskId } = await context.params;

  const authResult = await resolveCoordinatorStaffScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = body as Record<string, unknown>;

  await connectDb();
  const school = await School.findById(authResult.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const task = findSchoolTaskById(school.schoolTasks, taskId);
  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  if (!isSchoolTaskMember(task, authResult.userId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const clerkUserId = authResult.userId;
  const coordinatorGradeKeys = coordinatorGradeKeysForSchool(
    authResult.dbUser,
    school,
    authResult.schoolId,
  );

  if (typeof raw.customTitle === "string" && raw.customTitle.trim()) {
    task.customTitle = raw.customTitle.trim();
    task.title = task.customTitle;
    task.templateKey = undefined;
  }

  if (Array.isArray(raw.memberClerkUserIds)) {
    const ids = raw.memberClerkUserIds.map((x) => String(x).trim()).filter(Boolean);
    const withCreator = [...new Set([task.createdByClerkUserId, ...ids])];
    const memberErr = validateMemberClerkUserIds(
      withCreator,
      school.schoolCoordinators,
    );
    if (memberErr) {
      return NextResponse.json({ error: memberErr }, { status: 400 });
    }
    task.memberClerkUserIds = withCreator;
  }

  if (Array.isArray(raw.rosterEntryIds)) {
    const built = buildSubtasksFromRosterIds(
      school,
      raw.rosterEntryIds.map((x) => String(x)),
      coordinatorGradeKeys,
    );
    if (!built.ok) {
      return NextResponse.json({ error: built.error }, { status: 400 });
    }
    const doneByRoster = new Map<string, boolean>();
    for (const s of task.subtasks ?? []) {
      doneByRoster.set(String(s.rosterEntryId), Boolean(s.done));
    }
    task.subtasks = built.subtasks.map((s) => ({
      ...s,
      done: doneByRoster.get(String(s.rosterEntryId)) ?? false,
    }));
  }

  if (raw.archive === true) {
    task.status = "archived";
    task.archivedAt = new Date();
  }

  if (raw.subtaskId && typeof raw.done === "boolean") {
    const subId = String(raw.subtaskId);
    const sub = task.subtasks?.find((s) => {
      const sid = (s as { _id?: { toString(): string } })._id;
      return sid && String(sid) === subId;
    });
    if (!sub) {
      return NextResponse.json({ error: "Subtask not found" }, { status: 404 });
    }
    sub.done = raw.done;
    if (raw.done) {
      sub.doneAt = new Date();
      sub.doneByClerkUserId = clerkUserId;
    } else {
      sub.doneAt = undefined;
      sub.doneByClerkUserId = undefined;
    }
  }

  if (task.status !== "archived") {
    const next = recomputeSchoolTaskStatus(task);
    task.status = next;
    if (next === "complete") {
      task.completedAt = task.completedAt ?? new Date();
    } else {
      task.completedAt = undefined;
    }
  }

  school.markModified("schoolTasks");
  await school.save();

  const schoolId = String(school._id);
  return NextResponse.json({
    task: serializeSchoolTask(task, schoolId, { canManage: true }),
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  const url = new URL(request.url);
  const schoolIdParam = url.searchParams.get("schoolId") ?? undefined;
  const { id: taskId } = await context.params;

  const authResult = await resolveCoordinatorStaffScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  await connectDb();
  const school = await School.findById(authResult.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const task = findSchoolTaskById(school.schoolTasks, taskId);
  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  if (!isSchoolTaskMember(task, authResult.userId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  school.schoolTasks = (school.schoolTasks ?? []).filter((t) => {
    const id = (t as { _id?: { toString(): string } })._id;
    return !id || String(id) !== taskId;
  });
  school.markModified("schoolTasks");
  await school.save();

  return NextResponse.json({ ok: true });
}