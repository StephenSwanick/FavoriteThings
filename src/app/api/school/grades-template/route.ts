import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getDataDbName } from "@/lib/data-db";
import {
  normalizeCustomGradeKey,
  validateCustomGradeInput,
  type ISchoolCustomGrade,
} from "@/lib/grade-catalog-types";
import {
  activePlatformGradeLevels,
  ensureGradeLevelCatalog,
} from "@/lib/grade-level-catalog";
import { gradesTemplateForMongo } from "@/lib/grades-template-mongo";
import { resolveSchoolAdminScope } from "@/lib/school-admin-auth";
import {
  School,
  emptyGradesTemplate,
  serializeGradesTemplate,
} from "@/models/School";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const schoolIdParam = url.searchParams.get("schoolId") ?? undefined;
  const authResult = await resolveSchoolAdminScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  await connectDb();
  const [platformLevels, school] = await Promise.all([
    ensureGradeLevelCatalog(),
    School.findById(authResult.schoolId),
  ]);

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  return NextResponse.json({
    database: getDataDbName(),
    school: {
      id: String(school._id),
      name: school.name,
      slug: school.slug,
    },
    platformLevels: activePlatformGradeLevels(platformLevels),
    template: serializeGradesTemplate(school.gradesTemplate),
  });
}

export async function PUT(request: Request) {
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

  const enabledRaw = raw.enabledPlatformGradeKeys;
  if (!Array.isArray(enabledRaw)) {
    return NextResponse.json(
      { error: "enabledPlatformGradeKeys must be an array" },
      { status: 400 },
    );
  }

  await connectDb();
  const platformLevels = await ensureGradeLevelCatalog();
  const activeKeys = new Set(
    activePlatformGradeLevels(platformLevels).map((l) => l.key),
  );

  const enabledPlatformGradeKeys = enabledRaw
    .map((k) => String(k).trim())
    .filter((k) => activeKeys.has(k));

  const customGrades: ISchoolCustomGrade[] = [];
  if (Array.isArray(raw.customGrades)) {
    for (const item of raw.customGrades) {
      if (!item || typeof item !== "object") continue;
      const c = item as Record<string, unknown>;
      const custom: ISchoolCustomGrade = {
        key:
          typeof c.key === "string"
            ? normalizeCustomGradeKey(c.key)
            : normalizeCustomGradeKey(String(c.label ?? "")),
        label: typeof c.label === "string" ? c.label.trim() : "",
      };
      const validation = validateCustomGradeInput(custom);
      if (validation) {
        return NextResponse.json(
          { error: `${custom.label || custom.key}: ${validation}` },
          { status: 400 },
        );
      }
      customGrades.push(custom);
    }
  }

  const seen = new Set<string>();
  for (const g of customGrades) {
    if (seen.has(g.key)) {
      return NextResponse.json(
        { error: `duplicate custom grade ${g.key}` },
        { status: 400 },
      );
    }
    seen.add(g.key);
  }

  const template = gradesTemplateForMongo({
    enabledPlatformGradeKeys,
    customGrades,
  });

  const school = await School.findById(authResult.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  school.gradesTemplate = template;
  school.markModified("gradesTemplate");
  school.markModified("gradesTemplate.customGrades");
  try {
    await school.save();
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not save grades template";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({
    database: getDataDbName(),
    school: {
      id: String(school._id),
      name: school.name,
      slug: school.slug,
    },
    template: serializeGradesTemplate(
      school.gradesTemplate ?? emptyGradesTemplate(),
    ),
    customGradeCount: template.customGrades.length,
  });
}