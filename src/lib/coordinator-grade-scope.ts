import { mergeSchoolAccessBySchool } from "@/lib/school-access";
import type { ISchoolRosterEntry } from "@/lib/school-roster-types";
import type { ISchool } from "@/models/School";
import type { IUser } from "@/models/User";

function accessSchoolId(schoolId: unknown): string {
  return String(schoolId);
}

/** Grade team keys this coordinator may see act on for `schoolId`. */
export function coordinatorGradeKeysForSchool(
  user: Pick<IUser, "clerkUserId" | "email" | "schoolAccess">,
  school: Pick<ISchool, "schoolCoordinators">,
  schoolId: string,
): string[] {
  const access = mergeSchoolAccessBySchool(user.schoolAccess).find(
    (a) =>
      accessSchoolId(a.schoolId) === schoolId &&
      a.status === "active" &&
      a.roles?.coordinator === true,
  );
  const fromAccess = access?.gradeCatalogKeys?.filter(Boolean) ?? [];
  if (fromAccess.length > 0) return [...new Set(fromAccess)];

  const email = user.email.trim().toLowerCase();
  const roster = school.schoolCoordinators ?? [];
  const entry = roster.find(
    (e) =>
      e.status === "active" &&
      (e.clerkUserId === user.clerkUserId ||
        e.workEmail.trim().toLowerCase() === email),
  );
  return [...new Set(entry?.gradeCatalogKeys ?? [])];
}

/** Staff roster row visible when grade teams overlap coordinator keys. */
export function staffRosterVisibleToCoordinator(
  entry: Pick<ISchoolRosterEntry, "gradeCatalogKeys" | "status">,
  coordinatorGradeKeys: string[],
): boolean {
  if (entry.status !== "active") return false;
  if (coordinatorGradeKeys.length === 0) return false;
  const mine = new Set(coordinatorGradeKeys);
  return (entry.gradeCatalogKeys ?? []).some((k) => mine.has(k));
}