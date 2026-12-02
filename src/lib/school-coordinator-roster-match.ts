import type { ISchool } from "@/models/School";
import type { ISchoolCoordinatorEntry } from "@/lib/school-coordinator-types";
import { findCoordinatorEntryById } from "@/lib/school-coordinator-on-school";

export function activeCoordinatorByWorkEmail(
  school: Pick<ISchool, "schoolCoordinators">,
  email: string,
): (ISchoolCoordinatorEntry & { _id?: { toString(): string } }) | undefined {
  const normalized = email.trim().toLowerCase();
  return school.schoolCoordinators?.find(
    (e) =>
      e.status === "active" &&
      e.workEmail.trim().toLowerCase() === normalized,
  );
}

export function coordinatorRosterEntryForAssign(
  school: Pick<ISchool, "schoolCoordinators">,
  opts: { email?: string; entryId?: string },
):
  | { ok: true; entry: ISchoolCoordinatorEntry & { _id?: { toString(): string } } }
  | { ok: false; error: string } {
  if (opts.entryId) {
    const entry = findCoordinatorEntryById(school.schoolCoordinators, opts.entryId);
    if (!entry || entry.status !== "active") {
      return { ok: false, error: "Coordinator not found on this school's list" };
    }
    return { ok: true, entry };
  }
  const email = opts.email?.trim().toLowerCase() ?? "";
  if (!email) {
    return { ok: false, error: "email or coordinatorEntryId is required" };
  }
  const entry = activeCoordinatorByWorkEmail(school, email);
  if (!entry) {
    return {
      ok: false,
      error:
        "That person is not on this school's Grade coordinators list. Add them there first.",
    };
  }
  return { ok: true, entry };
}