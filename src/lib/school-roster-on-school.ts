import type { ISchoolRosterEntry } from "@/lib/school-roster-types";

export type RosterSubdoc = ISchoolRosterEntry & {
  _id?: { toString(): string };
};

export function sortedRosterEntries(
  entries: RosterSubdoc[] | undefined,
  opts: { includeInactive?: boolean },
): RosterSubdoc[] {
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

export function findRosterEntryById(
  entries: RosterSubdoc[] | undefined,
  entryId: string,
): RosterSubdoc | undefined {
  return entries?.find((e) => e._id && String(e._id) === entryId);
}