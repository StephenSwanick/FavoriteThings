import { staffRosterVisibleToCoordinator } from "@/lib/coordinator-grade-scope";
import { rosterSubtaskLabel } from "@/lib/parse-school-task-create";
import type { RecipientType } from "@/lib/school-roster-types";
import { findRosterEntryById, sortedRosterEntries } from "@/lib/school-roster-on-school";
import type { ISchool } from "@/models/School";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function birthMonthLabel(month: number): string | undefined {
  if (month >= 1 && month <= 12) return MONTH_NAMES[month - 1];
  return undefined;
}

/** Roster rows without a month in 1–12 are excluded from bulk plans (not errors). */
export function hasValidBirthMonth(month: unknown): month is number {
  return (
    typeof month === "number" &&
    Number.isFinite(month) &&
    month >= 1 &&
    month <= 12
  );
}

export type BulkByBirthMonthFilter = {
  gradeCatalogKeys?: string[];
  recipientTypes?: RecipientType[];
};

export type BulkBirthMonthGroupPlan = {
  month: number;
  monthLabel: string;
  titleSuffix: string;
  rosterEntryIds: string[];
  subtaskLabels: string[];
  staffPreview: string[];
};

export type BulkBirthMonthPlan = {
  templateTitle: string;
  templateKey?: string;
  groups: BulkBirthMonthGroupPlan[];
  skippedNoBirthMonth: number;
  skippedByFilter: number;
};

type RosterRow = NonNullable<ISchool["schoolRoster"]>[number];

function rosterEntryId(entry: RosterRow): string {
  return entry._id ? String(entry._id) : "";
}

function passesGradeTypeFilter(
  entry: RosterRow,
  filter: BulkByBirthMonthFilter,
): boolean {
  const grades = filter.gradeCatalogKeys?.filter(Boolean) ?? [];
  if (grades.length > 0) {
    const keys = entry.gradeCatalogKeys ?? [];
    if (!keys.some((k) => grades.includes(k))) return false;
  }
  const types = filter.recipientTypes?.filter(Boolean) ?? [];
  if (types.length > 0 && !types.includes(entry.recipientType)) return false;
  return true;
}

function hasActiveBulkFilter(filter: BulkByBirthMonthFilter): boolean {
  return (
    (filter.gradeCatalogKeys?.filter(Boolean).length ?? 0) > 0 ||
    (filter.recipientTypes?.filter(Boolean).length ?? 0) > 0
  );
}

export function planBirthMonthTasks(
  school: Pick<ISchool, "schoolRoster">,
  coordinatorGradeKeys: string[],
  baseTitle: string,
  opts: {
    templateKey?: string;
    filter?: BulkByBirthMonthFilter;
  },
): BulkBirthMonthPlan {
  const filter = opts.filter ?? {};
  const byMonth = new Map<number, RosterRow[]>();
  let skippedNoBirthMonth = 0;
  let skippedByFilter = 0;

  const filterActive = hasActiveBulkFilter(filter);

  for (const entry of sortedRosterEntries(school.schoolRoster, {
    includeInactive: false,
  })) {
    if (!staffRosterVisibleToCoordinator(entry, coordinatorGradeKeys)) continue;
    if (filterActive && !passesGradeTypeFilter(entry, filter)) {
      skippedByFilter += 1;
      continue;
    }
    if (!hasValidBirthMonth(entry.birthMonth)) {
      skippedNoBirthMonth += 1;
      continue;
    }
    const month = entry.birthMonth;
    const list = byMonth.get(month) ?? [];
    list.push(entry);
    byMonth.set(month, list);
  }

  const groups: BulkBirthMonthGroupPlan[] = [];
  for (let month = 1; month <= 12; month++) {
    const rows = byMonth.get(month);
    if (!rows?.length) continue;
    const monthLabel = birthMonthLabel(month)!;
    const rosterEntryIds = rows
      .map((e) => rosterEntryId(e))
      .filter(Boolean);
    groups.push({
      month,
      monthLabel,
      titleSuffix: monthLabel,
      rosterEntryIds,
      subtaskLabels: rows.map((e) => rosterSubtaskLabel(e)),
      staffPreview: rows.map((e) => `${e.firstName} ${e.lastName}`),
    });
  }

  return {
    templateTitle: baseTitle,
    templateKey: opts.templateKey,
    groups,
    skippedNoBirthMonth,
    skippedByFilter,
  };
}

export function taskTitleForMonth(baseTitle: string, monthLabel: string): string {
  return `${baseTitle} · ${monthLabel}`;
}

export function validateBulkGroupSubtasks(
  school: Pick<ISchool, "schoolRoster">,
  rosterEntryIds: string[],
  coordinatorGradeKeys: string[],
): { ok: true; subtasks: { rosterEntryId: string; label: string; done: boolean }[] } | { ok: false; error: string } {
  const subtasks: { rosterEntryId: string; label: string; done: boolean }[] = [];
  for (const rawId of rosterEntryIds) {
    const entry = findRosterEntryById(school.schoolRoster, rawId);
    if (!entry || entry.status !== "active") {
      return { ok: false, error: `Roster entry not found or inactive: ${rawId}` };
    }
    if (!staffRosterVisibleToCoordinator(entry, coordinatorGradeKeys)) {
      return { ok: false, error: "A staff member is outside your scope" };
    }
    const rosterEntryId = entry._id ? String(entry._id) : rawId;
    subtasks.push({
      rosterEntryId,
      label: rosterSubtaskLabel(entry),
      done: false,
    });
  }
  if (subtasks.length === 0) {
    return { ok: false, error: "No staff in this group" };
  }
  return { ok: true, subtasks };
}