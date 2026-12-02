import { emptySchoolRoleFlags, type SchoolRoleKey } from "@/lib/role-keys";
import type { ISchoolRoleFlags } from "@/models/User";

/** Plain role flags from Mongoose subdocs or lean objects. */
export function normalizeSchoolRoleFlags(
  roles: ISchoolRoleFlags | undefined,
): ISchoolRoleFlags {
  if (!roles) return emptySchoolRoleFlags();
  const raw = roles as ISchoolRoleFlags & { toObject?: () => ISchoolRoleFlags };
  const plain =
    typeof raw.toObject === "function" ? raw.toObject() : { ...roles };
  return {
    ...emptySchoolRoleFlags(),
    ...plain,
  };
}

export function setSchoolRoleFlag(
  roles: ISchoolRoleFlags | undefined,
  role: SchoolRoleKey,
  value: boolean,
): ISchoolRoleFlags {
  return { ...normalizeSchoolRoleFlags(roles), [role]: value };
}