import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getDataDbName } from "@/lib/data-db";
import {
  validateCustomFieldInput,
  type ISchoolCustomFavoriteField,
  type ISchoolFavoritesTemplate,
  type ISchoolFieldOverride,
} from "@/lib/favorite-field-types";
import { favoritesTemplateForMongo } from "@/lib/favorites-template-mongo";
import { parseSchoolCustomFieldFromBody } from "@/lib/parse-custom-field-body";
import {
  activePlatformFields,
  ensureFavoriteFieldCatalog,
} from "@/lib/favorite-field-catalog";
import { resolveSchoolAdminScope } from "@/lib/school-admin-auth";
import {
  School,
  emptyFavoritesTemplate,
  serializeFavoritesTemplate,
} from "@/models/School";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const schoolIdParam = url.searchParams.get("schoolId") ?? undefined;
  const authResult = await resolveSchoolAdminScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  await connectDb();
  const [platformFields, school] = await Promise.all([
    ensureFavoriteFieldCatalog(),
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
    platformFields: activePlatformFields(platformFields),
    template: serializeFavoritesTemplate(school.favoritesTemplate),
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

  const enabledRaw = raw.enabledPlatformFieldKeys;
  if (!Array.isArray(enabledRaw)) {
    return NextResponse.json(
      { error: "enabledPlatformFieldKeys must be an array" },
      { status: 400 },
    );
  }

  await connectDb();
  const platformFields = await ensureFavoriteFieldCatalog();
  const activeKeys = new Set(
    activePlatformFields(platformFields).map((f) => f.key),
  );

  const enabledPlatformFieldKeys = enabledRaw
    .map((k) => String(k).trim())
    .filter((k) => activeKeys.has(k));

  const overrides: Record<string, ISchoolFieldOverride> = {};
  if (raw.overrides && typeof raw.overrides === "object") {
    for (const [k, v] of Object.entries(
      raw.overrides as Record<string, unknown>,
    )) {
      if (!enabledPlatformFieldKeys.includes(k)) continue;
      if (!v || typeof v !== "object") continue;
      const o = v as Record<string, unknown>;
      overrides[k] = {
        ...(typeof o.label === "string" && o.label.trim()
          ? { label: o.label.trim() }
          : {}),
        ...(typeof o.required === "boolean" ? { required: o.required } : {}),
        ...(typeof o.helpText === "string" && o.helpText.trim()
          ? { helpText: o.helpText.trim() }
          : {}),
      };
    }
  }

  const customFields: ISchoolCustomFavoriteField[] = [];
  if (Array.isArray(raw.customFields)) {
    for (const item of raw.customFields) {
      if (!item || typeof item !== "object") continue;
      const c = item as Record<string, unknown>;
      const custom = parseSchoolCustomFieldFromBody(c);
      if (!custom) continue;

      const validation = validateCustomFieldInput(custom);
      if (validation) {
        const label =
          typeof c.label === "string" && c.label.trim()
            ? c.label.trim()
            : custom.key;
        return NextResponse.json(
          { error: `${label}: ${validation}` },
          { status: 400 },
        );
      }
      customFields.push(custom);
    }
  }

  const keys = new Set<string>();
  for (const c of customFields) {
    if (keys.has(c.key)) {
      return NextResponse.json(
        { error: `duplicate custom key ${c.key}` },
        { status: 400 },
      );
    }
    keys.add(c.key);
  }

  const template = favoritesTemplateForMongo({
    enabledPlatformFieldKeys,
    overrides,
    customFields,
  });

  const school = await School.findById(authResult.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  school.favoritesTemplate = template;
  school.markModified("favoritesTemplate");
  school.markModified("favoritesTemplate.customFields");
  try {
    await school.save();
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not save template";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({
    database: getDataDbName(),
    school: {
      id: String(school._id),
      name: school.name,
      slug: school.slug,
    },
    template: serializeFavoritesTemplate(
      school.favoritesTemplate ?? emptyFavoritesTemplate(),
    ),
    customFieldCount: template.customFields.length,
  });
}