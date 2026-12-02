import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getDataDbName } from "@/lib/data-db";
import { coordinatorGradeKeysForSchool } from "@/lib/coordinator-grade-scope";
import { resolveCoordinatorStaffScope } from "@/lib/coordinator-staff-auth";
import { resolveSchoolAdminScope } from "@/lib/school-admin-auth";
import { linkedCoordinatorsOnSchool, validateMemberClerkUserIds } from "@/lib/school-task-invites";
import {
  buildSubtasksFromRosterIds,
  resolveTaskTitle,
} from "@/lib/parse-school-task-create";
import { sortedSchoolTasks } from "@/lib/school-task-on-school";
import { isSchoolTaskMember, type ISchoolTask } from "@/lib/school-task-types";
import { serializeSchoolTask } from "@/lib/serialize-school-task";
import { ensureTaskTemplateCatalog } from "@/lib/task-template-catalog";
import { School } from "@/models/School";

function parseIncludeArchived(url: URL): boolean {
  return url.searchParams.get("includeArchived") === "1";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const schoolIdParam = url.searchParams.get("schoolId") ?? undefined;
  const view = url.searchParams.get("view") ?? "coordinator";

  await connectDb();

  if (view === "school_admin") {
    const authResult = await resolveSchoolAdminScope(schoolIdParam);
    if (authResult instanceof NextResponse) return authResult;

    const school = await School.findById(authResult.schoolId);
    if (!school) {
      return NextResponse.json({ error: "School not found" }, { status: 404 });
    }

    let tasks = sortedSchoolTasks(school.schoolTasks);
    if (!parseIncludeArchived(url)) {
      tasks = tasks.filter((t) => t.status !== "archived");
    }

    const schoolId = String(school._id);
    return NextResponse.json({
      database: getDataDbName(),
      view: "school_admin",
      school: { id: schoolId, name: school.name, slug: school.slug },
      tasks: tasks.map((t) =>
        serializeSchoolTask(t, schoolId, { canManage: false }),
      ),
    });
  }

  const authResult = await resolveCoordinatorStaffScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  const school = await School.findById(authResult.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const clerkUserId = authResult.userId;
  let tasks = sortedSchoolTasks(school.schoolTasks).filter((t) =>
    isSchoolTaskMember(t, clerkUserId),
  );
  if (!parseIncludeArchived(url)) {
    tasks = tasks.filter((t) => t.status !== "archived");
  }

  const inviteOptions = linkedCoordinatorsOnSchool(
    school.schoolCoordinators,
    clerkUserId,
  );

  const schoolId = String(school._id);
  return NextResponse.json({
    database: getDataDbName(),
    view: "coordinator",
    school: { id: schoolId, name: school.name, slug: school.slug },
    tasks: tasks.map((t) =>
      serializeSchoolTask(t, schoolId, { canManage: true }),
    ),
    inviteOptions,
  });
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const schoolIdParam = url.searchParams.get("schoolId") ?? undefined;

  const authResult = await resolveCoordinatorStaffScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = body as Record<string, unknown>;
  const rosterEntryIds = Array.isArray(raw.rosterEntryIds)
    ? raw.rosterEntryIds.map((x) => String(x))
    : [];
  const templateKey =
    typeof raw.templateKey === "string" ? raw.templateKey : undefined;
  const customTitle =
    typeof raw.customTitle === "string" ? raw.customTitle : undefined;
  const extraMembers = Array.isArray(raw.memberClerkUserIds)
    ? raw.memberClerkUserIds.map((x) => String(x).trim()).filter(Boolean)
    : [];

  await connectDb();
  const school = await School.findById(authResult.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const templates = await ensureTaskTemplateCatalog();
  const titleResult = resolveTaskTitle(templates, { templateKey, customTitle });
  if (!titleResult.ok) {
    return NextResponse.json({ error: titleResult.error }, { status: 400 });
  }

  const coordinatorGradeKeys = coordinatorGradeKeysForSchool(
    authResult.dbUser,
    school,
    authResult.schoolId,
  );

  const subtaskResult = buildSubtasksFromRosterIds(
    school,
    rosterEntryIds,
    coordinatorGradeKeys,
  );
  if (!subtaskResult.ok) {
    return NextResponse.json({ error: subtaskResult.error }, { status: 400 });
  }

  const clerkUserId = authResult.userId;
  const memberClerkUserIds = [clerkUserId, ...extraMembers];
  const memberErr = validateMemberClerkUserIds(
    memberClerkUserIds,
    school.schoolCoordinators,
  );
  if (memberErr) {
    return NextResponse.json({ error: memberErr }, { status: 400 });
  }

  const uniqueMembers = [...new Set(memberClerkUserIds)];

  const task: ISchoolTask = {
    ...(titleResult.templateKey
      ? { templateKey: titleResult.templateKey }
      : { customTitle: titleResult.customTitle }),
    title: titleResult.title,
    coordinatorGradeKeys: [...coordinatorGradeKeys],
    createdByClerkUserId: clerkUserId,
    memberClerkUserIds: uniqueMembers,
    subtasks: subtaskResult.subtasks,
    status: "active",
  };

  if (!school.schoolTasks) school.schoolTasks = [];
  school.schoolTasks.push(task);
  school.markModified("schoolTasks");
  await school.save();

  const created = school.schoolTasks[school.schoolTasks.length - 1]!;
  const schoolId = String(school._id);
  return NextResponse.json(
    {
      task: serializeSchoolTask(created, schoolId, { canManage: true }),
    },
    { status: 201 },
  );
}