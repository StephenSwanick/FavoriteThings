import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { coordinatorGradeKeysForSchool } from "@/lib/coordinator-grade-scope";
import { resolveCoordinatorStaffScope } from "@/lib/coordinator-staff-auth";
import { resolveTaskTitle } from "@/lib/parse-school-task-create";
import {
  planBirthMonthTasks,
  taskTitleForMonth,
  validateBulkGroupSubtasks,
  type BulkByBirthMonthFilter,
} from "@/lib/school-task-bulk-by-month";
import { validateMemberClerkUserIds } from "@/lib/school-task-invites";
import type { ISchoolTask } from "@/lib/school-task-types";
import { serializeSchoolTask } from "@/lib/serialize-school-task";
import { ensureTaskTemplateCatalog } from "@/lib/task-template-catalog";
import { RECIPIENT_TYPES, type RecipientType } from "@/lib/school-roster-types";
import { School } from "@/models/School";

function parseFilter(raw: unknown): BulkByBirthMonthFilter {
  if (!raw || typeof raw !== "object") return {};
  const o = raw as Record<string, unknown>;
  const gradeCatalogKeys = Array.isArray(o.gradeCatalogKeys)
    ? o.gradeCatalogKeys.map((x) => String(x).trim()).filter(Boolean)
    : undefined;
  const recipientTypes = Array.isArray(o.recipientTypes)
    ? o.recipientTypes
        .map((x) => String(x).trim())
        .filter((t): t is RecipientType =>
          (RECIPIENT_TYPES as readonly string[]).includes(t),
        )
    : undefined;
  return {
    ...(gradeCatalogKeys?.length ? { gradeCatalogKeys } : {}),
    ...(recipientTypes?.length ? { recipientTypes } : {}),
  };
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
  const splitBy = typeof raw.splitBy === "string" ? raw.splitBy : "";
  if (splitBy !== "birth_month") {
    return NextResponse.json(
      { error: 'splitBy must be "birth_month"' },
      { status: 400 },
    );
  }

  const dryRun = raw.dryRun === true;
  const templateKey =
    typeof raw.templateKey === "string" && raw.templateKey.trim()
      ? raw.templateKey.trim()
      : "birthday_treat";
  const filter = parseFilter(raw.filter);
  const extraMembers = Array.isArray(raw.memberClerkUserIds)
    ? raw.memberClerkUserIds.map((x) => String(x).trim()).filter(Boolean)
    : [];

  await connectDb();
  const school = await School.findById(authResult.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const templates = await ensureTaskTemplateCatalog();
  const titleResult = resolveTaskTitle(templates, { templateKey });
  if (!titleResult.ok) {
    return NextResponse.json({ error: titleResult.error }, { status: 400 });
  }

  const coordinatorGradeKeys = coordinatorGradeKeysForSchool(
    authResult.dbUser,
    school,
    authResult.schoolId,
  );

  const plan = planBirthMonthTasks(
    school,
    coordinatorGradeKeys,
    titleResult.title,
    { templateKey: titleResult.templateKey, filter },
  );

  if (plan.groups.length === 0) {
    return NextResponse.json(
      {
        error: "No staff match this plan (check birth months and filters)",
        plan,
      },
      { status: 400 },
    );
  }

  if (dryRun) {
    return NextResponse.json({
      dryRun: true,
      plan: {
        ...plan,
        tasks: plan.groups.map((g) => ({
          title: taskTitleForMonth(plan.templateTitle, g.monthLabel),
          month: g.month,
          staffCount: g.rosterEntryIds.length,
          staffPreview: g.staffPreview,
        })),
      },
    });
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

  const createdTasks: ISchoolTask[] = [];

  for (const group of plan.groups) {
    const subtaskResult = validateBulkGroupSubtasks(
      school,
      group.rosterEntryIds,
      coordinatorGradeKeys,
    );
    if (!subtaskResult.ok) {
      return NextResponse.json({ error: subtaskResult.error }, { status: 400 });
    }

    const task: ISchoolTask = {
      ...(titleResult.templateKey
        ? { templateKey: titleResult.templateKey }
        : {}),
      title: taskTitleForMonth(plan.templateTitle, group.monthLabel),
      coordinatorGradeKeys: [...coordinatorGradeKeys],
      createdByClerkUserId: clerkUserId,
      memberClerkUserIds: uniqueMembers,
      subtasks: subtaskResult.subtasks,
      status: "active",
    };
    createdTasks.push(task);
  }

  if (!school.schoolTasks) school.schoolTasks = [];
  for (const task of createdTasks) {
    school.schoolTasks.push(task);
  }
  school.markModified("schoolTasks");
  await school.save();

  const schoolId = String(school._id);
  const saved = school.schoolTasks.slice(-createdTasks.length);
  return NextResponse.json(
    {
      createdCount: createdTasks.length,
      tasks: saved.map((t) => serializeSchoolTask(t, schoolId, { canManage: true })),
      plan: {
        skippedNoBirthMonth: plan.skippedNoBirthMonth,
        skippedByFilter: plan.skippedByFilter,
      },
    },
    { status: 201 },
  );
}