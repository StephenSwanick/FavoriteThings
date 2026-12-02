import { findRosterEntryById } from "@/lib/school-roster-on-school";
import { staffRosterVisibleToCoordinator } from "@/lib/coordinator-grade-scope";
import type { ISchoolTaskSubtask } from "@/lib/school-task-types";
import type { ISchool } from "@/models/School";
import type { ITaskTemplate } from "@/lib/task-template-types";

const MONTHS = [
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

export function rosterSubtaskLabel(
  entry: { firstName: string; lastName: string; birthMonth: number },
): string {
  const month =
    entry.birthMonth >= 1 && entry.birthMonth <= 12
      ? MONTHS[entry.birthMonth - 1]
      : "";
  const name = `${entry.lastName}, ${entry.firstName}`;
  return month ? `${month} — ${name}` : name;
}

export function buildSubtasksFromRosterIds(
  school: Pick<ISchool, "schoolRoster">,
  rosterEntryIds: string[],
  coordinatorGradeKeys: string[],
): { ok: true; subtasks: ISchoolTaskSubtask[] } | { ok: false; error: string } {
  const seen = new Set<string>();
  const subtasks: ISchoolTaskSubtask[] = [];

  for (const rawId of rosterEntryIds) {
    const id = rawId.trim();
    if (!id) continue;
    if (seen.has(id)) {
      return { ok: false, error: "Duplicate roster selection" };
    }
    seen.add(id);
    const entry = findRosterEntryById(school.schoolRoster, id);
    if (!entry || entry.status !== "active") {
      return { ok: false, error: `Roster entry not found or inactive: ${id}` };
    }
    if (!staffRosterVisibleToCoordinator(entry, coordinatorGradeKeys)) {
      return { ok: false, error: "A selected staff member is outside your scope" };
    }
    const rosterEntryId = entry._id ? String(entry._id) : id;
    subtasks.push({
      rosterEntryId,
      label: rosterSubtaskLabel(entry),
      done: false,
    });
  }

  if (subtasks.length === 0) {
    return { ok: false, error: "Select at least one staff member" };
  }

  return { ok: true, subtasks };
}

export function resolveTaskTitle(
  templates: ITaskTemplate[],
  opts: { templateKey?: string; customTitle?: string },
): { ok: true; title: string; templateKey?: string; customTitle?: string } | { ok: false; error: string } {
  const custom = opts.customTitle?.trim();
  const templateKey = opts.templateKey?.trim();

  if (templateKey) {
    const t = templates.find((x) => x.key === templateKey && x.status === "active");
    if (!t) return { ok: false, error: "Unknown or inactive task template" };
    return { ok: true, title: t.title, templateKey: t.key };
  }

  if (custom) {
    return { ok: true, title: custom, customTitle: custom };
  }

  return { ok: false, error: "Choose a template or enter a custom title" };
}