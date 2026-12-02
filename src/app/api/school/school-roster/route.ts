import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getDataDbName } from "@/lib/data-db";
import {
  activePlatformFields,
  ensureFavoriteFieldCatalog,
} from "@/lib/favorite-field-catalog";
import { ensureGradeLevelCatalog } from "@/lib/grade-level-catalog";
import {
  parseSchoolRosterRecord,
  serializeSchoolRoster,
} from "@/lib/parse-school-roster-input";
import { rosterCsvTemplateContent } from "@/lib/parse-csv";
import { sortedRosterEntries } from "@/lib/school-roster-on-school";
import {
  effectiveFavoriteFieldKeySet,
  gradeLabelsForSchool,
} from "@/lib/school-template-keys";
import { resolveSchoolAdminScope } from "@/lib/school-admin-auth";
import { School } from "@/models/School";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const schoolIdParam = url.searchParams.get("schoolId") ?? undefined;
  const includeInactive = url.searchParams.get("includeInactive") === "1";
  const templateOnly = url.searchParams.get("template") === "csv";

  const authResult = await resolveSchoolAdminScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  await connectDb();
  const [school, platformLevels, platformFields] = await Promise.all([
    School.findById(authResult.schoolId),
    ensureGradeLevelCatalog(),
    ensureFavoriteFieldCatalog(),
  ]);

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const gradeOptions = gradeLabelsForSchool(school, platformLevels);
  const favoriteKeys = [...effectiveFavoriteFieldKeySet(school)];
  const platformByKey = new Map(
    activePlatformFields(platformFields).map((f) => [f.key, f]),
  );
  const template = school.favoritesTemplate;
  const favoriteFields = favoriteKeys.map((key) => {
    const custom = template?.customFields?.find((c) => c.key === key);
    if (custom) {
      return {
        key,
        label: custom.label,
        fieldType: custom.fieldType,
        required: custom.required,
      };
    }
    const platform = platformByKey.get(key);
    return {
      key,
      label: template?.overrides?.[key]?.label ?? platform?.label ?? key,
      fieldType: platform?.fieldType ?? "short_text",
      required:
        template?.overrides?.[key]?.required ?? platform?.defaultRequired,
    };
  });

  if (templateOnly) {
    const csv = rosterCsvTemplateContent(favoriteKeys);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="school-roster-template.csv"',
      },
    });
  }

  const schoolId = String(school._id);
  const rows = sortedRosterEntries(school.schoolRoster, { includeInactive });

  return NextResponse.json({
    database: getDataDbName(),
    school: {
      id: schoolId,
      name: school.name,
      slug: school.slug,
    },
    gradeOptions,
    favoriteFields,
    entries: rows.map((r) => serializeSchoolRoster(r, schoolId)),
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
  const parsed = parseSchoolRosterRecord(school, raw, {
    platformGradeLevels: platformLevels,
  });
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  if (!school.schoolRoster) school.schoolRoster = [];
  school.schoolRoster.push({
    ...parsed.value,
    linkStatus: "unlinked",
  });
  school.markModified("schoolRoster");
  try {
    await school.save();
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not save school roster";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const schoolId = String(school._id);
  const created = school.schoolRoster[school.schoolRoster.length - 1]!;

  return NextResponse.json({
    database: getDataDbName(),
    entry: serializeSchoolRoster(created, schoolId),
  });
}