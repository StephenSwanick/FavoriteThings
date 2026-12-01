import { NextResponse } from "next/server";
import type { AuthContext } from "@/lib/api-auth";
import { requireAuth } from "@/lib/api-auth";
import { schoolAdminSchoolIds } from "@/lib/school-access";

export type SchoolAdminContext = AuthContext & {
  schoolAdminSchoolIds: string[];
  schoolId: string;
};

export async function requireSchoolAdminForSchool(
  schoolId: string,
): Promise<SchoolAdminContext | NextResponse> {
  const authResult = await requireAuth();
  if (authResult instanceof NextResponse) return authResult;

  const allowed = schoolAdminSchoolIds(authResult.dbUser);
  if (!allowed.includes(schoolId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return {
    ...authResult,
    schoolAdminSchoolIds: allowed,
    schoolId,
  };
}

export async function resolveSchoolAdminScope(
  schoolIdFromClient?: string,
): Promise<SchoolAdminContext | NextResponse> {
  const authResult = await requireAuth();
  if (authResult instanceof NextResponse) return authResult;

  const allowed = schoolAdminSchoolIds(authResult.dbUser);
  if (allowed.length === 0) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const schoolId = schoolIdFromClient?.trim();
  if (schoolId) {
    if (!allowed.includes(schoolId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return { ...authResult, schoolAdminSchoolIds: allowed, schoolId };
  }

  if (allowed.length > 1) {
    return NextResponse.json(
      { error: "schoolId is required when you admin multiple schools" },
      { status: 400 },
    );
  }

  return {
    ...authResult,
    schoolAdminSchoolIds: allowed,
    schoolId: allowed[0],
  };
}