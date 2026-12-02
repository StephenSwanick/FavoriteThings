import { parseGradeCatalogKeysCell } from "@/lib/school-roster-types";
import {
  requireWorkEmail,
  validateCoordinatorGrades,
  type ISchoolCoordinatorEntry,
  type SchoolCoordinatorStatus,
} from "@/lib/school-coordinator-types";
import type { IPlatformGradeLevel } from "@/lib/grade-catalog-types";
import { resolveGradeCatalogKeys } from "@/lib/school-template-keys";
import type { ISchool } from "@/models/School";

export type SchoolCoordinatorInput = {
  firstName: string;
  lastName: string;
  workEmail: string;
  gradeCatalogKeys: string[];
  status: SchoolCoordinatorStatus;
};

export type ParseCoordinatorResult =
  | { ok: true; value: SchoolCoordinatorInput }
  | { ok: false; error: string };

export function parseSchoolCoordinatorRecord(
  school: Pick<ISchool, "gradesTemplate">,
  raw: Record<string, unknown>,
  opts?: { platformGradeLevels?: IPlatformGradeLevel[] },
): ParseCoordinatorResult {
  const firstName = String(raw.firstName ?? "").trim();
  const lastName = String(raw.lastName ?? "").trim();
  if (!firstName) return { ok: false, error: "firstName is required" };
  if (!lastName) return { ok: false, error: "lastName is required" };

  const workEmailParsed = requireWorkEmail(raw.workEmail);
  if (!workEmailParsed.ok) {
    return { ok: false, error: workEmailParsed.error };
  }
  const workEmail = workEmailParsed.email;

  const gradeKeysRaw = Array.isArray(raw.gradeCatalogKeys)
    ? raw.gradeCatalogKeys.map(String)
    : parseGradeCatalogKeysCell(String(raw.gradeCatalogKeys ?? ""));

  const { keys: gradeCatalogKeys, rejected } = resolveGradeCatalogKeys(
    gradeKeysRaw,
    school,
    opts?.platformGradeLevels ?? [],
  );
  if (rejected.length > 0) {
    return {
      ok: false,
      error: `gradeCatalogKeys not recognized or not enabled: ${rejected.join(", ")}. Use a key (5, custom.admin) or the custom label (Admin).`,
    };
  }
  if (gradeKeysRaw.length > 0 && gradeCatalogKeys.length === 0) {
    return {
      ok: false,
      error: "gradeCatalogKeys: no valid keys for this school",
    };
  }

  const placement = validateCoordinatorGrades(gradeCatalogKeys);
  if (placement) return { ok: false, error: placement };

  const statusRaw = String(raw.status ?? "active").trim().toLowerCase();
  const status: SchoolCoordinatorStatus =
    statusRaw === "inactive" ? "inactive" : "active";

  return {
    ok: true,
    value: {
      firstName,
      lastName,
      workEmail,
      gradeCatalogKeys,
      status,
    },
  };
}

export type SerializedSchoolCoordinator = {
  id: string;
  schoolId: string;
  firstName: string;
  lastName: string;
  workEmail: string;
  gradeCatalogKeys: string[];
  linkStatus: ISchoolCoordinatorEntry["linkStatus"];
  clerkUserId?: string;
  linkedProfileId?: string;
  status: SchoolCoordinatorStatus;
};

export function serializeSchoolCoordinator(
  doc: ISchoolCoordinatorEntry & { _id?: { toString(): string } },
  schoolId: string,
): SerializedSchoolCoordinator {
  return {
    id: doc._id ? String(doc._id) : "",
    schoolId,
    firstName: doc.firstName,
    lastName: doc.lastName,
    workEmail: doc.workEmail,
    gradeCatalogKeys: [...(doc.gradeCatalogKeys ?? [])],
    linkStatus: doc.linkStatus ?? "unlinked",
    ...(doc.clerkUserId ? { clerkUserId: doc.clerkUserId } : {}),
    ...(doc.linkedProfileId
      ? { linkedProfileId: String(doc.linkedProfileId) }
      : {}),
    status: doc.status ?? "active",
  };
}