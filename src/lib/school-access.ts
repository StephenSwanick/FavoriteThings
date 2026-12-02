import mongoose, { type Types } from "mongoose";
import {
  emptySchoolRoleFlags,
  type SchoolRoleKey,
} from "@/lib/role-keys";
import { normalizeSchoolRoleFlags } from "@/lib/school-role-flags";
import type { ISchoolAccess, IUser } from "@/models/User";

function accessSchoolId(entry: ISchoolAccess): string {
  const id = entry.schoolId;
  if (typeof id === "string") return id;
  return String(id);
}

/** One `schoolAccess` row per school; OR role flags when duplicates exist in Mongo. */
export function mergeSchoolAccessBySchool(
  entries: ISchoolAccess[] | undefined,
): ISchoolAccess[] {
  const map = new Map<string, ISchoolAccess>();
  for (const entry of entries ?? []) {
    const sid = accessSchoolId(entry);
    const nextFlags = normalizeSchoolRoleFlags(entry.roles);
    const prev = map.get(sid);
    if (!prev) {
      map.set(sid, {
        ...entry,
        status: entry.status === "revoked" ? "revoked" : "active",
        roles: nextFlags,
      });
      continue;
    }
    const prevFlags = normalizeSchoolRoleFlags(prev.roles);
    map.set(sid, {
      ...prev,
      ...entry,
      status:
        prev.status === "active" || entry.status === "active"
          ? "active"
          : "revoked",
      roles: {
        school_admin: prevFlags.school_admin || nextFlags.school_admin,
        coordinator: prevFlags.coordinator || nextFlags.coordinator,
        parent: prevFlags.parent || nextFlags.parent,
        recipient: prevFlags.recipient || nextFlags.recipient,
      },
    });
  }
  return [...map.values()];
}

export function userHasSchoolRole(
  user: Pick<IUser, "schoolAccess">,
  schoolId: string,
  role: SchoolRoleKey,
): boolean {
  const entry = user.schoolAccess?.find(
    (a) => accessSchoolId(a) === schoolId && a.status === "active",
  );
  return Boolean(
    entry &&
      normalizeSchoolRoleFlags(entry.roles)[role] === true,
  );
}

export function userIsSchoolAdmin(user: Pick<IUser, "schoolAccess">): boolean {
  return mergeSchoolAccessBySchool(user.schoolAccess).some(
    (a) =>
      a.status === "active" &&
      normalizeSchoolRoleFlags(a.roles).school_admin === true,
  );
}

export function userIsCoordinator(user: Pick<IUser, "schoolAccess">): boolean {
  return mergeSchoolAccessBySchool(user.schoolAccess).some(
    (a) =>
      a.status === "active" &&
      normalizeSchoolRoleFlags(a.roles).coordinator === true,
  );
}

export function schoolAdminSchoolIds(
  user: Pick<IUser, "schoolAccess">,
): string[] {
  return mergeSchoolAccessBySchool(user.schoolAccess)
    .filter(
      (a) =>
        a.status === "active" &&
        normalizeSchoolRoleFlags(a.roles).school_admin === true,
    )
    .map((a) => accessSchoolId(a));
}

export function coordinatorSchoolIds(
  user: Pick<IUser, "schoolAccess">,
): string[] {
  return mergeSchoolAccessBySchool(user.schoolAccess)
    .filter(
      (a) =>
        a.status === "active" &&
        normalizeSchoolRoleFlags(a.roles).coordinator === true,
    )
    .map((a) => accessSchoolId(a));
}

export function mergeSchoolAccessAssignment(params: {
  schoolAccess: ISchoolAccess[] | undefined;
  schoolId: Types.ObjectId | string;
  role: SchoolRoleKey;
  assignedByClerkId: string;
}): ISchoolAccess[] {
  const schoolIdStr = String(params.schoolId);
  const list = mergeSchoolAccessBySchool(params.schoolAccess);
  const index = list.findIndex((a) => accessSchoolId(a) === schoolIdStr);

  if (index >= 0) {
    const existing = list[index];
    list[index] = {
      ...existing,
      status: "active",
      roles: {
        ...normalizeSchoolRoleFlags(existing.roles),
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