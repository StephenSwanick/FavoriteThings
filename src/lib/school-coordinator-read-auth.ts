import { NextResponse } from "next/server";
import type { AuthContext } from "@/lib/api-auth";
import { requireAuth } from "@/lib/api-auth";
import {
  coordinatorSchoolIds,
  schoolAdminSchoolIds,
} from "@/lib/school-access";

export type SchoolCoordinatorReadContext = AuthContext & {
  schoolIds: string[];
  schoolId: string;
};

function schoolIdsForCoordinatorRosterRead(
  user: AuthContext["dbUser"],
): string[] {
  return [
    ...new Set([
      ...schoolAdminSchoolIds(user),
      ...coordinatorSchoolIds(user),
    ]),
  ];
}

/** School Admin or Coordinator: read `schoolCoordinators` for grant-login UI. */
export async function resolveSchoolCoordinatorReadScope(
  schoolIdFromClient?: string,
): Promise<SchoolCoordinatorReadContext | NextResponse> {
  const authResult = await requireAuth();
  if (authResult instanceof NextResponse) return authResult;

  const allowed = schoolIdsForCoordinatorRosterRead(authResult.dbUser);
  if (allowed.length === 0) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const schoolId = schoolIdFromClient?.trim();
  if (schoolId) {
    if (!allowed.includes(schoolId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return { ...authResult, schoolIds: allowed, schoolId };
  }

  if (allowed.length > 1) {
    return NextResponse.json(
      { error: "schoolId is required when you have multiple schools" },
      { status: 400 },
    );
  }

  return {
    ...authResult,
    schoolIds: allowed,
    schoolId: allowed[0]!,
  };
}