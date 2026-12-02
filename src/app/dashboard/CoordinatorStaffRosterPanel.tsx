"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SerializedSchoolRoster } from "@/lib/parse-school-roster-input";
import { RECIPIENT_TYPES } from "@/lib/school-roster-types";
import { CollapsibleSection } from "./CollapsibleSection";
import { apiErrorMessage, fieldClass, readApiJson } from "./dashboard-ui";

type SchoolOption = { id: string; name: string; slug: string };

type GradeOption = { key: string; label: string };

type SortKey = "name" | "type";

const BIRTH_MONTHS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
] as const;

export function CoordinatorStaffRosterPanel({
  schools,
  onCreateTask,
  defaultSectionOpen = false,
}: {
  schools: SchoolOption[];
  onCreateTask?: (payload: {
    schoolId: string;
    rosterEntryIds: string[];
  }) => void;
  defaultSectionOpen?: boolean;
}) {
  const [schoolId, setSchoolId] = useState("");
  const [entries, setEntries] = useState<SerializedSchoolRoster[]>([]);
  const [gradeOptions, setGradeOptions] = useState<GradeOption[]>([]);
  const [filterGradeKeys, setFilterGradeKeys] = useState<
    Record<string, boolean>
  >({});
  const [recipientType, setRecipientType] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("name");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!schoolId && schools.length > 0) setSchoolId(schools[0].id);
  }, [schools, schoolId]);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const res = await fetch(
      `/api/school/coordinator-staff-roster?schoolId=${encodeURIComponent(schoolId)}`,
    );
    const data = await readApiJson<{
      entries?: SerializedSchoolRoster[];
      gradeOptions?: GradeOption[];
      coordinatorGradeKeys?: string[];
      error?: string;
    }>(res);
    if (!res.ok) {
      setError(apiErrorMessage(res, data, "Could not load staff roster"));
      return;
    }
    setEntries(data?.entries ?? []);
    setGradeOptions(data?.gradeOptions ?? []);
    const nextFilters: Record<string, boolean> = {};
    for (const g of data?.gradeOptions ?? []) nextFilters[g.key] = true;
    setFilterGradeKeys(nextFilters);
    setSelected(new Set());
    setError(undefined);
  }, [schoolId]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const activeGrades = Object.entries(filterGradeKeys)
      .filter(([, on]) => on)
      .map(([k]) => k);

    const monthFilter = birthMonth ? Number(birthMonth) : null;

    const list = entries.filter((e) => {
      if (recipientType && e.recipientType !== recipientType) return false;
      if (monthFilter !== null && e.birthMonth !== monthFilter) return false;
      const q = search.trim().toLowerCase();
      if (q) {
        const hay =
          `${e.firstName} ${e.lastName} ${e.workEmail ?? ""} ${e.giftEmail ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (activeGrades.length === 0) return false;
      return e.gradeCatalogKeys.some((k) => activeGrades.includes(k));
    });

    return [...list].sort((a, b) => {
      if (sort === "type") {
        return (
          a.recipientType.localeCompare(b.recipientType) ||
          a.lastName.localeCompare(b.lastName) ||
          a.firstName.localeCompare(b.firstName)
        );
      }
      return (
        a.lastName.localeCompare(b.lastName) ||
        a.firstName.localeCompare(b.firstName)
      );
    });
  }, [
    entries,
    filterGradeKeys,
    recipientType,
    birthMonth,
    search,
    sort,
  ]);

  const gradeLabelByKey = useMemo(() => {
    const m = new Map<string, string>();
    for (const g of gradeOptions) m.set(g.key, g.label);
    return m;
  }, [gradeOptions]);

  const activeGradeFilterCount = useMemo(
    () => Object.values(filterGradeKeys).filter(Boolean).length,
    [filterGradeKeys],
  );

  const visibleIds = useMemo(
    () => filtered.map((e) => e.id),
    [filtered],
  );

  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllVisible() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const id of visibleIds) next.delete(id);
      } else {
        for (const id of visibleIds) next.add(id);
      }
      return next;
    });
  }

  return (
    <CollapsibleSection title="Staff roster" defaultOpen={defaultSectionOpen}>
      <div className="space-y-3">
        {schools.length > 1 ? (
          <select
            id="coord-staff-school"
            className={fieldClass}
            aria-label="School"
            value={schoolId}
            onChange={(e) => setSchoolId(e.target.value)}
          >
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        ) : null}

        <input
          className={fieldClass}
          placeholder="Search name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="grid gap-2 sm:grid-cols-3">
          <select
            className={fieldClass}
            aria-label="Recipient type"
            value={recipientType}
            onChange={(e) => setRecipientType(e.target.value)}
          >
            <option value="">All types</option>
            {RECIPIENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            className={fieldClass}
            aria-label="Sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
          >
            <option value="name">Sort: name</option>
            <option value="type">Sort: type</option>
          </select>
          <select
            className={fieldClass}
            aria-label="Birth month"
            value={birthMonth}
            onChange={(e) => setBirthMonth(e.target.value)}
          >
            <option value="">All months</option>
            {BIRTH_MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {gradeOptions.length > 0 ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Grade teams</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {gradeOptions.map((g) => (
              <label
                key={g.key}
                className="flex cursor-pointer items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={filterGradeKeys[g.key] !== false}
                  onChange={(e) =>
                    setFilterGradeKeys((f) => ({
                      ...f,
                      [g.key]: e.target.checked,
                    }))
                  }
                />
                {g.label}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <ul className="divide-y divide-border rounded-lg border border-border text-sm">
        {error ? (
          <li className="p-4 text-red-700">{error}</li>
        ) : filtered.length === 0 ? (
          <li className="p-4 text-muted-foreground">
            {entries.length === 0
              ? "No staff in your coordinator scope for this school."
              : activeGradeFilterCount === 0
                ? "Select at least one grade team."
                : "No staff on the selected grade teams. In School Admin → roster, assign a grade team (e.g. Admin)."}
          </li>
        ) : (
          filtered.map((e) => (
            <li key={e.id} className="flex items-start gap-3 px-3 py-2.5">
              <input
                type="checkbox"
                className="mt-1"
                checked={selected.has(e.id)}
                onChange={() => toggleOne(e.id)}
              />
              <div className="min-w-0 flex-1 leading-snug">
                <p className="font-medium text-foreground">
                  {e.firstName} {e.lastName}
                </p>
                <p className="truncate text-muted-foreground">
                  {e.workEmail ?? e.giftEmail ?? "—"} · {e.recipientType}
                  {e.gradeCatalogKeys.length
                    ? ` · ${e.gradeCatalogKeys
                        .map((k) => gradeLabelByKey.get(k) ?? k)
                        .join(", ")}`
                    : ""}
                </p>
              </div>
            </li>
          ))
        )}
      </ul>

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3 text-sm">
        <label className="flex cursor-pointer items-center gap-2 font-medium">
          <input
            type="checkbox"
            checked={allVisibleSelected}
            onChange={toggleAllVisible}
            disabled={filtered.length === 0}
          />
          Select all ({filtered.length})
        </label>
        {selected.size > 0 ? (
          <>
            <span className="text-muted-foreground">
              {selected.size} selected
            </span>
            <button
              type="button"
              className="btn-primary !w-auto shrink-0 px-3 py-1.5 text-sm"
              onClick={() =>
                onCreateTask?.({
                  schoolId,
                  rosterEntryIds: [...selected],
                })
              }
            >
              Create task ({selected.size})
            </button>
          </>
        ) : null}
      </div>

    </CollapsibleSection>
  );
}