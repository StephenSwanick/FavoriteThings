import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getDataDbName } from "@/lib/data-db";
import {
  parseSchoolCoordinatorRecord,
  serializeSchoolCoordinator,
} from "@/lib/parse-school-coordinator-input";
import { ensureGradeLevelCatalog } from "@/lib/grade-level-catalog";
import { findCoordinatorEntryById } from "@/lib/school-coordinator-on-school";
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

  const existing = findCoordinatorEntryById(school.schoolCoordinators, id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const linked = existing.linkStatus === "linked";
  const merged = {
    firstName: raw.firstName ?? existing.firstName,
    lastName: raw.lastName ?? existing.lastName,
    workEmail: linked
      ? existing.workEmail
      : raw.workEmail ?? existing.workEmail,
    gradeCatalogKeys: raw.gradeCatalogKeys ?? existing.gradeCatalogKeys,
    status: raw.status ?? existing.status,
  };

  if (
    linked &&
    typeof raw.workEmail === "string" &&
    raw.workEmail.trim().toLowerCase() !==
      existing.workEmail.trim().toLowerCase()
  ) {
    return NextResponse.json(
      { error: "Cannot change work email on a linked coordinator row" },
      { status: 400 },
    );
  }

  const platformLevels = await ensureGradeLevelCatalog();
  const parsed = parseSchoolCoordinatorRecord(school, merged, {
    platformGradeLevels: platformLevels,
  });
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  Object.assign(existing, parsed.value);
  school.markModified("schoolCoordinators");
  try {
    await school.save();
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not save coordinator";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({
    database: getDataDbName(),
    entry: serializeSchoolCoordinator(existing, String(school._id)),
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

  const existing = findCoordinatorEntryById(school.schoolCoordinators, id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  existing.status = "inactive";
  school.markModified("schoolCoordinators");
  await school.save();

  return NextResponse.json({
    database: getDataDbName(),
    entry: serializeSchoolCoordinator(existing, String(school._id)),
  });
}