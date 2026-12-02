import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getDataDbName } from "@/lib/data-db";
import {
  coordinatorGradeKeysForSchool,
  staffRosterVisibleToCoordinator,
} from "@/lib/coordinator-grade-scope";
import { resolveCoordinatorStaffScope } from "@/lib/coordinator-staff-auth";
import { ensureGradeLevelCatalog } from "@/lib/grade-level-catalog";
import { serializeSchoolRoster } from "@/lib/parse-school-roster-input";
import { sortedRosterEntries } from "@/lib/school-roster-on-school";
import { gradeLabelsForSchool } from "@/lib/school-template-keys";
import { School } from "@/models/School";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const schoolIdParam = url.searchParams.get("schoolId") ?? undefined;

  const authResult = await resolveCoordinatorStaffScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  await connectDb();
  const [school, platformLevels] = await Promise.all([
    School.findById(authResult.schoolId),
    ensureGradeLevelCatalog(),
  ]);

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const coordinatorGradeKeys = coordinatorGradeKeysForSchool(
    authResult.dbUser,
    school,
    authResult.schoolId,
  );

  const gradeOptions = gradeLabelsForSchool(school, platformLevels).filter(
    (g) => coordinatorGradeKeys.includes(g.key),
  );

  const visible = sortedRosterEntries(school.schoolRoster, {
    includeInactive: false,
  }).filter((row) =>
    staffRosterVisibleToCoordinator(row, coordinatorGradeKeys),
  );

  const schoolId = String(school._id);

  return NextResponse.json({
    database: getDataDbName(),
    school: {
      id: schoolId,
      name: school.name,
      slug: school.slug,
    },
    coordinatorGradeKeys,
    gradeOptions,
    entries: visible.map((r) => serializeSchoolRoster(r, schoolId)),
  });
}