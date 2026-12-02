import {
  LINK_STATUSES,
  type LinkStatus,
  validatePlacement,
} from "@/lib/school-roster-types";

export { LINK_STATUSES, type LinkStatus };

export const SCHOOL_COORDINATOR_STATUSES = ["active", "inactive"] as const;
export type SchoolCoordinatorStatus =
  (typeof SCHOOL_COORDINATOR_STATUSES)[number];

/** One coordinator row embedded on `schools.schoolCoordinators`. */
export interface ISchoolCoordinatorEntry {
  firstName: string;
  lastName: string;
  workEmail: string;
  gradeCatalogKeys: string[];
  linkStatus: LinkStatus;
  linkedProfileId?: import("mongoose").Types.ObjectId;
  clerkUserId?: string;
  status: SchoolCoordinatorStatus;
}

const EMAIL_LOOSE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireWorkEmail(
  value: unknown,
): { ok: true; email: string } | { ok: false; error: string } {
  const v = String(value ?? "").trim().toLowerCase();
  if (!v) return { ok: false, error: "workEmail is required" };
  if (!EMAIL_LOOSE.test(v)) {
    return { ok: false, error: "workEmail must be a valid email" };
  }
  return { ok: true, email: v };
}

export function validateCoordinatorGrades(gradeCatalogKeys: string[]): string | null {
  return validatePlacement(false, gradeCatalogKeys);
}