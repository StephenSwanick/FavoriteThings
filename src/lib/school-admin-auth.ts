import { NextResponse } from "next/server";
import type { AuthContext } from "@/lib/api-auth";
import { requireAuth } from "@/lib/api-auth";
import { isFtAdminEmail } from "@/lib/ft-admin";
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

  const ftAdmin = isFtAdminEmail(authResult.dbUser.email);
  const allowed = schoolAdminSchoolIds(authResult.dbUser);

  const schoolId = schoolIdFromClient?.trim();
  if (schoolId) {
    if (!ftAdmin && !allowed.includes(schoolId)) {
      return NextResponse.json(
        { error: "School Admin access required for this school" },
        { status: 403 },
      );
    }
    return { ...authResult, schoolAdminSchoolIds: allowed, schoolId };
  }

  if (!ftAdmin && allowed.length === 0) {
    return NextResponse.json(
      { error: "School Admin access required for this school" },
      { status: 403 },
    );
  }

  if (!ftAdmin && allowed.length > 1) {
    return NextResponse.json(
      { error: "schoolId is required when you admin multiple schools" },
      { status: 400 },
    );
  }

  if (ftAdmin) {
    return NextResponse.json(
      { error: "schoolId is required" },
      { status: 400 },
    );
  }

  return {
    ...authResult,
    schoolAdminSchoolIds: allowed,
    schoolId: allowed[0]!,
  };
}