import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getDataDbName } from "@/lib/data-db";
import { ensureGradeLevelCatalog } from "@/lib/grade-level-catalog";
import {
  parseSchoolCoordinatorRecord,
  serializeSchoolCoordinator,
} from "@/lib/parse-school-coordinator-input";
import { sortedCoordinatorEntries } from "@/lib/school-coordinator-on-school";
import { gradeLabelsForSchool } from "@/lib/school-template-keys";
import { resolveSchoolCoordinatorReadScope } from "@/lib/school-coordinator-read-auth";
import { resolveSchoolAdminScope } from "@/lib/school-admin-auth";
import { School } from "@/models/School";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const schoolIdParam = url.searchParams.get("schoolId") ?? undefined;
  const includeInactive = url.searchParams.get("includeInactive") === "1";

  const authResult = await resolveSchoolCoordinatorReadScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  await connectDb();
  const [school, platformLevels] = await Promise.all([
    School.findById(authResult.schoolId),
    ensureGradeLevelCatalog(),
  ]);

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const gradeOptions = gradeLabelsForSchool(school, platformLevels);
  const schoolId = String(school._id);
  const rows = sortedCoordinatorEntries(school.schoolCoordinators, {
    includeInactive,
  });

  return NextResponse.json({
    database: getDataDbName(),
    school: {
      id: schoolId,
      name: school.name,
      slug: school.slug,
    },
    gradeOptions,
    entries: rows.map((r) => serializeSchoolCoordinator(r, schoolId)),
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = body as Record<string, unknown>;
  const schoolIdParam =
    typeof raw.schoolId === "string" ? raw.schoolId : undefined;

  const authResult = await resolveSchoolAdminScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  await connectDb();
  const school = await School.findById(authResult.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const platformLevels = await ensureGradeLevelCatalog();
  const parsed = parseSchoolCoordinatorRecord(school, raw, {
    platformGradeLevels: platformLevels,
  });
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  if (!school.schoolCoordinators) school.schoolCoordinators = [];
  school.schoolCoordinators.push({
    ...parsed.value,
    linkStatus: "unlinked",
  });
  school.markModified("schoolCoordinators");
  try {
    await school.save();
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not save coordinators";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const schoolId = String(school._id);
  const created = school.schoolCoordinators[school.schoolCoordinators.length - 1]!;

  return NextResponse.json({
    database: getDataDbName(),
    entry: serializeSchoolCoordinator(created, schoolId),
  });
}