/** School-scoped role flags stored on user.schoolAccess[].roles */
export const SCHOOL_ROLE_KEYS = [
  "school_admin",
  "coordinator",
  "parent",
  "recipient",
] as const;

export type SchoolRoleKey = (typeof SCHOOL_ROLE_KEYS)[number];

export function emptySchoolRoleFlags(): Record<SchoolRoleKey, boolean> {
  return {
    school_admin: false,
    coordinator: false,
    parent: false,
    recipient: false,
  };
}