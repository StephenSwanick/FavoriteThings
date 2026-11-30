export const APP_ROLES = [
  "ft_admin",
  "school_admin",
  "coordinator",
  "parent",
  "recipient",
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export const ROLE_LABELS: Record<AppRole, string> = {
  ft_admin: "FT Admin",
  school_admin: "School Admin",
  coordinator: "Grade Coordinator",
  parent: "Parent",
  recipient: "Recipient",
};

export function hasRole(roles: AppRole[], role: AppRole): boolean {
  return roles.includes(role);
}