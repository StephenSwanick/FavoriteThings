import type { ISchoolCoordinatorEntry } from "@/lib/school-coordinator-types";

export type CoordinatorSubdoc = ISchoolCoordinatorEntry & {
  _id?: { toString(): string };
};

export function sortedCoordinatorEntries(
  entries: CoordinatorSubdoc[] | undefined,
  opts: { includeInactive?: boolean },
): CoordinatorSubdoc[] {
  let list = [...(entries ?? [])];
  if (!opts.includeInactive) {
    list = list.filter((e) => e.status !== "inactive");
  }
  return list.sort(
    (a, b) =>
      a.lastName.localeCompare(b.lastName) ||
      a.firstName.localeCompare(b.firstName),
  );
}

export function findCoordinatorEntryById(
  entries: CoordinatorSubdoc[] | undefined,
  entryId: string,
): CoordinatorSubdoc | undefined {
  return entries?.find((e) => e._id && String(e._id) === entryId);
}