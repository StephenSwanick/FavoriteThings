import { NextResponse } from "next/server";
import type { AuthContext } from "@/lib/api-auth";
import { requireAuth } from "@/lib/api-auth";
import { isFtAdminEmail } from "@/lib/ft-admin";
import {
  coordinatorSchoolIds,
  schoolAdminSchoolIds,
} from "@/lib/school-access";
import type { IUser } from "@/models/User";

export type AssignCoordinatorContext = AuthContext & {
  /** Empty when FT Admin (any school allowed). */
  assignCoordinatorSchoolIds: string[];
  isFtAdmin: boolean;
  schoolId: string;
};

export function schoolIdsWhereUserCanAssignCoordinator(
  user: Pick<IUser, "email" | "schoolAccess">,
): { isFtAdmin: boolean; schoolIds: string[] } {
  const isFtAdmin = isFtAdminEmail(user.email);
  if (isFtAdmin) {
    return { isFtAdmin: true, schoolIds: [] };
  }
  const schoolIds = [
    ...new Set([
      ...schoolAdminSchoolIds(user),
      ...coordinatorSchoolIds(user),
    ]),
  ];
  return { isFtAdmin: false, schoolIds };
}

export function userCanAssignCoordinatorRole(
  user: Pick<IUser, "email" | "schoolAccess">,
): boolean {
  const { isFtAdmin, schoolIds } = schoolIdsWhereUserCanAssignCoordinator(user);
  return isFtAdmin || schoolIds.length > 0;
}

export async function resolveAssignCoordinatorScope(
  schoolIdFromClient?: string,
): Promise<AssignCoordinatorContext | NextResponse> {
  const authResult = await requireAuth();
  if (authResult instanceof NextResponse) return authResult;

  const { isFtAdmin, schoolIds } = schoolIdsWhereUserCanAssignCoordinator(
    authResult.dbUser,
  );

  if (!isFtAdmin && schoolIds.length === 0) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const schoolId = schoolIdFromClient?.trim();
  if (schoolId) {
    if (!isFtAdmin && !schoolIds.includes(schoolId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return {
      ...authResult,
      isFtAdmin,
      assignCoordinatorSchoolIds: schoolIds,
      schoolId,
    };
  }

  if (isFtAdmin) {
    return NextResponse.json(
      { error: "schoolId is required" },
      { status: 400 },
    );
  }

  if (schoolIds.length > 1) {
    return NextResponse.json(
      { error: "schoolId is required when you coordinate multiple schools" },
      { status: 400 },
    );
  }

  return {
    ...authResult,
    isFtAdmin,
    assignCoordinatorSchoolIds: schoolIds,
    schoolId: schoolIds[0]!,
  };
}