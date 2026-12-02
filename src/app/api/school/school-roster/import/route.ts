import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getDataDbName } from "@/lib/data-db";
import { parseCsv } from "@/lib/parse-csv";
import {
  parseSchoolRosterRecord,
  type SchoolRosterInput,
} from "@/lib/parse-school-roster-input";
import { ensureGradeLevelCatalog } from "@/lib/grade-level-catalog";
import { resolveSchoolAdminScope } from "@/lib/school-admin-auth";
import { School } from "@/models/School";

export async function POST(request: Request) {
  try {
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

  let rows: Record<string, unknown>[] = [];
  if (typeof raw.csv === "string" && raw.csv.trim()) {
    const parsed = parseCsv(raw.csv);
    if (parsed.headers.length === 0) {
      return NextResponse.json({ error: "CSV is empty" }, { status: 400 });
    }
    rows = parsed.rows;
  } else if (Array.isArray(raw.rows)) {
    rows = raw.rows.filter(
      (r): r is Record<string, unknown> =>
        Boolean(r) && typeof r === "object",
    );
  } else {
    return NextResponse.json(
      { error: "Provide csv (string) or rows (array)" },
      { status: 400 },
    );
  }

  if (rows.length === 0) {
    return NextResponse.json({ error: "No data rows to import" }, { status: 400 });
  }

  if (rows.length > 500) {
    return NextResponse.json(
      { error: "Import limited to 500 rows per request" },
      { status: 400 },
    );
  }

  await connectDb();
  const [school, platformLevels] = await Promise.all([
    School.findById(authResult.schoolId),
    ensureGradeLevelCatalog(),
  ]);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const errors: { row: number; error: string }[] = [];
  const toCreate: SchoolRosterInput[] = [];

  for (let i = 0; i < rows.length; i++) {
    const parsed = parseSchoolRosterRecord(school, rows[i]!, {
      platformGradeLevels: platformLevels,
    });
    if (!parsed.ok) {
      errors.push({ row: i + 1, error: parsed.error });
      continue;
    }
    toCreate.push(parsed.value);
  }

  const dryRun = raw.dryRun === true;
  if (dryRun) {
    return NextResponse.json({
      database: getDataDbName(),
      dryRun: true,
      rowCount: rows.length,
      validCount: toCreate.length,
      errorCount: errors.length,
      errors,
    });
  }

  if (!school.schoolRoster) school.schoolRoster = [];
  const before = school.schoolRoster.length;
  for (const v of toCreate) {
    school.schoolRoster.push({ ...v, linkStatus: "unlinked" });
  }
  school.markModified("schoolRoster");
  try {
    await school.save();
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not save school roster";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({
    database: getDataDbName(),
    rowCount: rows.length,
    createdCount: school.schoolRoster.length - before,
    errorCount: errors.length,
    errors,
  });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Import request failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}