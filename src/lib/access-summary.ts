import type { SchoolRoleKey } from "@/lib/role-keys";
import type { ISchoolAccess, IUser } from "@/models/User";

const SCHOOL_ROLE_LABELS: Record<SchoolRoleKey, string> = {
  school_admin: "School Admin",
  coordinator: "Grade Coordinator",
  parent: "Parent",
  recipient: "Recipient",
};

function activeSchoolRoles(access: ISchoolAccess): SchoolRoleKey[] {
  return (Object.keys(SCHOOL_ROLE_LABELS) as SchoolRoleKey[]).filter(
    (key) => access.roles?.[key] === true,
  );
}

export function describeUserAccess(
  user: Pick<IUser, "platformRoles" | "schoolAccess">,
  schoolNamesById: Record<string, string>,
): string[] {
  const lines: string[] = [];
  if (user.platformRoles?.ft_admin) {
    lines.push("FT Admin (platform)");
  }

  for (const access of user.schoolAccess ?? []) {
    if (access.status !== "active") continue;
    const schoolId = String(access.schoolId);
    const schoolName = schoolNamesById[schoolId] ?? schoolId;
    const roles = activeSchoolRoles(access);
    if (roles.length === 0) continue;
    const labels = roles.map((r) => SCHOOL_ROLE_LABELS[r]).join(", ");
    lines.push(`${labels} · ${schoolName}`);
  }

  return lines;
}

export function userHasAnyAccess(
  user: Pick<IUser, "platformRoles" | "schoolAccess">,
  isFtAdminEnv: boolean,
): boolean {
  if (isFtAdminEnv || user.platformRoles?.ft_admin) return true;
  return (user.schoolAccess ?? []).some((access) => {
    if (access.status !== "active") return false;
    return activeSchoolRoles(access).length > 0;
  });
}