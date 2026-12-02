import mongoose, { type Types } from "mongoose";
import {
  emptySchoolRoleFlags,
  type SchoolRoleKey,
} from "@/lib/role-keys";
import type { ISchoolAccess, IUser } from "@/models/User";

function accessSchoolId(entry: ISchoolAccess): string {
  const id = entry.schoolId;
  if (typeof id === "string") return id;
  return String(id);
}

export function userHasSchoolRole(
  user: Pick<IUser, "schoolAccess">,
  schoolId: string,
  role: SchoolRoleKey,
): boolean {
  const entry = user.schoolAccess?.find(
    (a) => accessSchoolId(a) === schoolId && a.status === "active",
  );
  return Boolean(entry?.roles?.[role]);
}

export function userIsSchoolAdmin(user: Pick<IUser, "schoolAccess">): boolean {
  return (
    user.schoolAccess?.some(
      (a) => a.status === "active" && a.roles?.school_admin === true,
    ) ?? false
  );
}

export function userIsCoordinator(user: Pick<IUser, "schoolAccess">): boolean {
  return (
    user.schoolAccess?.some(
      (a) => a.status === "active" && a.roles?.coordinator === true,
    ) ?? false
  );
}

export function schoolAdminSchoolIds(
  user: Pick<IUser, "schoolAccess">,
): string[] {
  if (!user.schoolAccess) return [];
  return user.schoolAccess
    .filter((a) => a.status === "active" && a.roles?.school_admin === true)
    .map((a) => accessSchoolId(a));
}

export function coordinatorSchoolIds(
  user: Pick<IUser, "schoolAccess">,
): string[] {
  if (!user.schoolAccess) return [];
  return user.schoolAccess
    .filter((a) => a.status === "active" && a.roles?.coordinator === true)
    .map((a) => accessSchoolId(a));
}

export function mergeSchoolAccessAssignment(params: {
  schoolAccess: ISchoolAccess[] | undefined;
  schoolId: Types.ObjectId | string;
  role: SchoolRoleKey;
  assignedByClerkId: string;
}): ISchoolAccess[] {
  const schoolIdStr = String(params.schoolId);
  const list = [...(params.schoolAccess ?? [])];
  const index = list.findIndex((a) => accessSchoolId(a) === schoolIdStr);

  if (index >= 0) {
    const existing = list[index];
    list[index] = {
      ...existing,
      status: "active",
      roles: {
        ...emptySchoolRoleFlags(),
        ...existing.roles,
        [params.role]: true,
      },
      assignedBy: params.assignedByClerkId,
      assignedAt: new Date(),
    };
    return list;
  }

  const schoolObjectId =
    params.schoolId instanceof mongoose.Types.ObjectId
      ? params.schoolId
      : new mongoose.Types.ObjectId(String(params.schoolId));

  list.push({
    schoolId: schoolObjectId,
    status: "active",
    roles: { ...emptySchoolRoleFlags(), [params.role]: true },
    assignedBy: params.assignedByClerkId,
    assignedAt: new Date(),
    gradeIds: [],
  });
  return list;
}