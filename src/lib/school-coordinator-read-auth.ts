import { NextResponse } from "next/server";
import type { AuthContext } from "@/lib/api-auth";
import { requireAuth } from "@/lib/api-auth";
import { isFtAdminEmail } from "@/lib/ft-admin";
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

  const ftAdmin = isFtAdminEmail(authResult.dbUser.email);
  const allowed = schoolIdsForCoordinatorRosterRead(authResult.dbUser);

  const schoolId = schoolIdFromClient?.trim();
  if (schoolId) {
    if (!ftAdmin && !allowed.includes(schoolId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return { ...authResult, schoolIds: allowed, schoolId };
  }

  if (!ftAdmin && allowed.length === 0) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!ftAdmin && allowed.length > 1) {
    return NextResponse.json(
      { error: "schoolId is required when you have multiple schools" },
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
    schoolIds: allowed,
    schoolId: allowed[0]!,
  };
}