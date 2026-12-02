import type { ISchoolCoordinatorEntry } from "@/lib/school-coordinator-types";

export type LinkedCoordinatorOption = {
  entryId: string;
  clerkUserId: string;
  name: string;
  workEmail: string;
};

export function linkedCoordinatorsOnSchool(
  coordinators: ISchoolCoordinatorEntry[] | undefined,
  excludeClerkUserId?: string,
): LinkedCoordinatorOption[] {
  const list = (coordinators ?? []).filter(
    (e) =>
      e.status === "active" &&
      e.linkStatus === "linked" &&
      Boolean(e.clerkUserId?.trim()),
  );
  return list
    .filter((e) => !excludeClerkUserId || e.clerkUserId !== excludeClerkUserId)
    .map((e) => ({
      entryId: "",
      clerkUserId: e.clerkUserId!.trim(),
      name: `${e.firstName} ${e.lastName}`.trim(),
      workEmail: e.workEmail,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function validateMemberClerkUserIds(
  ids: string[],
  schoolCoordinators: ISchoolCoordinatorEntry[] | undefined,
): string | null {
  const linked = new Set(
    linkedCoordinatorsOnSchool(schoolCoordinators).map((c) => c.clerkUserId),
  );
  for (const id of ids) {
    const v = id.trim();
    if (!v) return "memberClerkUserIds must not include empty ids";
    if (!linked.has(v)) {
      return "Each invited member must be a linked coordinator on this school";
    }
  }
  return null;
}