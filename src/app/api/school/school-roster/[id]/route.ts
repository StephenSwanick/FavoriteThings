import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getDataDbName } from "@/lib/data-db";
import {
  parseSchoolRosterRecord,
  serializeSchoolRoster,
} from "@/lib/parse-school-roster-input";
import { ensureGradeLevelCatalog } from "@/lib/grade-level-catalog";
import { findRosterEntryById } from "@/lib/school-roster-on-school";
import { resolveSchoolAdminScope } from "@/lib/school-admin-auth";
import { School } from "@/models/School";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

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

  const existing = findRosterEntryById(school.schoolRoster, id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const merged = {
    firstName: raw.firstName ?? existing.firstName,
    lastName: raw.lastName ?? existing.lastName,
    birthMonth: raw.birthMonth ?? existing.birthMonth,
    birthDay: raw.birthDay ?? existing.birthDay,
    birthYear: raw.birthYear !== undefined ? raw.birthYear : existing.birthYear,
    recipientType: raw.recipientType ?? existing.recipientType,
    schoolWide: raw.schoolWide ?? existing.schoolWide,
    gradeCatalogKeys: raw.gradeCatalogKeys ?? existing.gradeCatalogKeys,
    workEmail: raw.workEmail ?? existing.workEmail,
    giftEmail: raw.giftEmail ?? existing.giftEmail,
    locationLabel: raw.locationLabel ?? existing.locationLabel,
    favoriteAnswers:
      raw.favoriteAnswers !== undefined
        ? raw.favoriteAnswers
        : existing.favoriteAnswers,
    status: raw.status ?? existing.status,
  };

  const linked = existing.linkStatus === "linked";
  if (linked && raw.favoriteAnswers !== undefined) {
    return NextResponse.json(
      {
        error:
          "Cannot change favorite answers on a linked roster row from School Admin",
      },
      { status: 400 },
    );
  }

  const platformLevels = await ensureGradeLevelCatalog();
  const parsed = parseSchoolRosterRecord(school, merged, {
    linked,
    platformGradeLevels: platformLevels,
  });
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { favoriteAnswers, ...rest } = parsed.value;
  Object.assign(existing, rest);
  if (!linked) {
    existing.favoriteAnswers = favoriteAnswers;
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
    entry: serializeSchoolRoster(existing, String(school._id)),
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const url = new URL(request.url);
  const schoolIdParam = url.searchParams.get("schoolId") ?? undefined;

  const authResult = await resolveSchoolAdminScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  await connectDb();
  const school = await School.findById(authResult.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const existing = findRosterEntryById(school.schoolRoster, id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  existing.status = "inactive";
  school.markModified("schoolRoster");
  await school.save();

  return NextResponse.json({
    database: getDataDbName(),
    entry: serializeSchoolRoster(existing, String(school._id)),
  });
}