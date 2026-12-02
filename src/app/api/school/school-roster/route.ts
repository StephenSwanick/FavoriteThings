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
import {
  effectiveFavoriteFieldKeySet,
  gradeLabelsForSchool,
} from "@/lib/school-template-keys";
import { resolveSchoolAdminScope } from "@/lib/school-admin-auth";
import { SchoolRoster } from "@/models/SchoolRoster";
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

  const query: Record<string, unknown> = { schoolId: authResult.schoolId };
  if (!includeInactive) query.status = "active";

  const rows = await SchoolRoster.find(query)
    .sort({ lastName: 1, firstName: 1 })
    .lean();

  return NextResponse.json({
    database: getDataDbName(),
    school: {
      id: String(school._id),
      name: school.name,
      slug: school.slug,
    },
    gradeOptions,
    favoriteFields,
    entries: rows.map((r) =>
      serializeSchoolRoster(r as Parameters<typeof serializeSchoolRoster>[0]),
    ),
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

  const parsed = parseSchoolRosterRecord(school, raw);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const doc = await SchoolRoster.create({
    schoolId: authResult.schoolId,
    ...parsed.value,
    linkStatus: "unlinked",
  });

  return NextResponse.json({
    database: getDataDbName(),
    entry: serializeSchoolRoster(
      doc.toObject() as Parameters<typeof serializeSchoolRoster>[0],
    ),
  });
}