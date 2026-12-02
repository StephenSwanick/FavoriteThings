import { NextResponse } from "next/server";
import type { AuthContext } from "@/lib/api-auth";
import { requireAuth } from "@/lib/api-auth";
import { coordinatorSchoolIds } from "@/lib/school-access";

export type CoordinatorStaffContext = AuthContext & {
  coordinatorSchoolIds: string[];
  schoolId: string;
};

export async function resolveCoordinatorStaffScope(
  schoolIdFromClient?: string,
): Promise<CoordinatorStaffContext | NextResponse> {
  const authResult = await requireAuth();
  if (authResult instanceof NextResponse) return authResult;

  const allowed = coordinatorSchoolIds(authResult.dbUser);
  if (allowed.length === 0) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const schoolId = schoolIdFromClient?.trim();
  if (schoolId) {
    if (!allowed.includes(schoolId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return {
      ...authResult,
      coordinatorSchoolIds: allowed,
      schoolId,
    };
  }

  if (allowed.length > 1) {
    return NextResponse.json(
      { error: "schoolId is required when you coordinate multiple schools" },
      { status: 400 },
    );
  }

  return {
    ...authResult,
    coordinatorSchoolIds: allowed,
    schoolId: allowed[0]!,
  };
}