"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SerializedSchoolCoordinator } from "@/lib/parse-school-coordinator-input";

import { fieldClass, inlineKeyClass } from "./dashboard-ui";

type SchoolOption = { id: string; name: string; slug: string };

type GradeOption = { key: string; label: string };

type FormState = {
  firstName: string;
  lastName: string;
  workEmail: string;
  gradeCatalogKeys: Record<string, boolean>;
};

function emptyForm(gradeOptions: GradeOption[]): FormState {
  const gradeCatalogKeys: Record<string, boolean> = {};
  for (const g of gradeOptions) gradeCatalogKeys[g.key] = false;
  return {
    firstName: "",
    lastName: "",
    workEmail: "",
    gradeCatalogKeys,
  };
}

function formFromEntry(
  entry: SerializedSchoolCoordinator,
  gradeOptions: GradeOption[],
): FormState {
  const gradeCatalogKeys: Record<string, boolean> = {};
  for (const g of gradeOptions) {
    gradeCatalogKeys[g.key] = entry.gradeCatalogKeys.includes(g.key);
  }
  return {
    firstName: entry.firstName,
    lastName: entry.lastName,
    workEmail: entry.workEmail,
    gradeCatalogKeys,
  };
}

function Message({ error, message }: { error?: string; message?: string }) {
  if (!error && !message) return null;
  return (
    <p
      className={`text-sm ${error ? "text-red-700" : "text-muted-foreground"}`}
      role="status"
    >
      {error ?? message}
    </p>
  );
}

export function SchoolAdminCoordinatorsPanel({
  schools,
}: {
  schools: SchoolOption[];
}) {
  const [schoolId, setSchoolId] = useState("");
  const [entries, setEntries] = useState<SerializedSchoolCoordinator[]>([]);
  const [gradeOptions, setGradeOptions] = useState<GradeOption[]>([]);
  const [showInactive, setShowInactive] = useState(false);
  const [form, setForm] = useState<FormState | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLinked, setEditingLinked] = useState(false);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!schoolId && schools.length > 0) setSchoolId(schools[0].id);
  }, [schools, schoolId]);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const q = new URLSearchParams({ schoolId });
    if (showInactive) q.set("includeInactive", "1");
    const res = await fetch(`/api/school/school-coordinators?${q}`);
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Could not load coordinators");
      return;
    }
    const data = (await res.json()) as {
      entries: SerializedSchoolCoordinator[];
      gradeOptions: GradeOption[];
    };
    setEntries(data.entries);
    setGradeOptions(data.gradeOptions);
    setError(undefined);
  }, [schoolId, showInactive]);

  useEffect(() => {
    void load();
  }, [load]);

  const gradeKeys = useMemo(
    () => Object.keys(form?.gradeCatalogKeys ?? {}),
    [form?.gradeCatalogKeys],
  );

  function openCreate() {
    setEditingId(null);
    setEditingLinked(false);
    setForm(emptyForm(gradeOptions));
    setMessage(undefined);
    setError(undefined);
  }

  function openEdit(entry: SerializedSchoolCoordinator) {
    setEditingId(entry.id);
    setEditingLinked(entry.linkStatus === "linked");
    setForm(formFromEntry(entry, gradeOptions));
    setMessage(undefined);
    setError(undefined);
  }

  function bodyFromForm(): Record<string, unknown> {
    if (!form) return {};
    const gradeCatalogKeys = gradeKeys.filter((k) => form.gradeCatalogKeys[k]);
    return {
      schoolId,
      firstName: form.firstName,
      lastName: form.lastName,
      workEmail: form.workEmail,
      gradeCatalogKeys,
    };
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setPending(true);
    setError(undefined);
    setMessage(undefined);
    const body = bodyFromForm();
    const url = editingId
      ? `/api/school/school-coordinators/${editingId}`
      : "/api/school/school-coordinators";
    const res = await fetch(url, {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as { error?: string; database?: string };
    setPending(false);
    if (!res.ok) {
      setError(data.error ?? "Save failed");
      return;
    }
    setMessage(
      editingId
        ? `Coordinator updated${data.database ? ` (${data.database}.schools.schoolCoordinators)` : ""}.`
        : `Added coordinator${data.database ? ` (${data.database}.schools.schoolCoordinators)` : ""}.`,
    );
    setForm(null);
    setEditingId(null);
    setEditingLinked(false);
    await load();
  }

  async function deactivate(id: string, name: string) {
    if (!confirm(`Remove “${name}” from grade coordinators?`)) return;
    setError(undefined);
    const res = await fetch(
      `/api/school/school-coordinators/${id}?schoolId=${encodeURIComponent(schoolId)}`,
      { method: "DELETE" },
    );
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Could not remove");
      return;
    }
    await load();
  }

  async function enableLogin(entry: SerializedSchoolCoordinator) {
    setError(undefined);
    setMessage(undefined);
    setPending(true);
    const res = await fetch("/api/users/coordinator", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ schoolId, coordinatorEntryId: entry.id }),
    });
    const data = (await res.json()) as { error?: string };
    setPending(false);
    if (!res.ok) {
      setError(data.error ?? "Could not enable login");
      return;
    }
    setMessage(
      `Login enabled for ${entry.workEmail}. They should see the Coordinator tab after refresh or sign-in.`,
    );
    await load();
  }

  return (
    <div className="space-y-6">
      {schools.length > 1 ? (
        <div className="space-y-2">
          <label htmlFor="sa-coord-school" className="text-sm font-medium">
            School
          </label>
          <select
            id="sa-coord-school"
            className={fieldClass}
            value={schoolId}
            onChange={(e) => setSchoolId(e.target.value)}
          >
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <p className="text-sm font-medium">{schools[0]?.name}</p>
      )}

      <p className="text-sm leading-snug text-muted-foreground">
        One school list (
        <span className={inlineKeyClass}>schoolCoordinators</span>). Add or
        remove people here; the Coordinator tab follows this list when they sign
        in (work email must match). Use{" "}
        <span className="font-medium text-foreground">Enable login</span> on a
        row to apply immediately. Set up grades template first.
      </p>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={openCreate}>
          Add
        </button>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
          />
          Show inactive
        </label>
      </div>

      <ul className="divide-y divide-border rounded-lg border border-border text-sm">
        {entries.length === 0 ? (
          <li className="p-4 text-muted-foreground">No coordinators yet</li>
        ) : (
          entries.map((e) => (
            <li key={e.id} className="flex items-start gap-2 px-3 py-2.5">
              <div className="min-w-0 flex-1 leading-snug">
                <p className="font-medium text-foreground">
                  {e.firstName} {e.lastName}
                </p>
                <p className="truncate text-muted-foreground">{e.workEmail}</p>
              </div>
              {e.status === "active" && e.linkStatus !== "linked" ? (
                <button
                  type="button"
                  className="shrink-0 rounded-md border border-border bg-card px-2 py-1 text-xs font-medium text-foreground hover:bg-muted/40 disabled:opacity-50"
                  disabled={pending}
                  onClick={() => void enableLogin(e)}
                >
                  Enable login
                </button>
              ) : null}
              <button
                type="button"
                className="shrink-0 rounded-md border border-border bg-card px-2 py-1 text-xs font-medium text-foreground hover:bg-muted/40"
                onClick={() => openEdit(e)}
              >
                Edit
              </button>
              {e.status === "active" ? (
                <button
                  type="button"
                  className="shrink-0 text-xs text-red-700 underline-offset-2 hover:underline"
                  onClick={() =>
                    void deactivate(e.id, `${e.firstName} ${e.lastName}`)
                  }
                >
                  Remove
                </button>
              ) : null}
            </li>
          ))
        )}
      </ul>

      {form ? (
        <form
          onSubmit={onSave}
          className="space-y-4 rounded-lg border border-border p-4"
        >
          <h3 className="text-sm font-semibold">
            {editingId ? "Edit coordinator" : "New coordinator"}
          </h3>
          {editingId ? (
            <p className="text-sm text-muted-foreground">
              {(() => {
                const entry = entries.find((row) => row.id === editingId);
                if (!entry) return null;
                const parts = [
                  `Roster: ${entry.status}`,
                  `Login: ${entry.linkStatus}`,
                ];
                if (entry.gradeCatalogKeys.length) {
                  parts.push(`Grades: ${entry.gradeCatalogKeys.join(", ")}`);
                }
                return parts.join(" · ");
              })()}
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className={fieldClass}
              placeholder="First name"
              required
              value={form.firstName}
              onChange={(e) =>
                setForm((f) => (f ? { ...f, firstName: e.target.value } : f))
              }
            />
            <input
              className={fieldClass}
              placeholder="Last name"
              required
              value={form.lastName}
              onChange={(e) =>
                setForm((f) => (f ? { ...f, lastName: e.target.value } : f))
              }
            />
            <input
              className={`${fieldClass} sm:col-span-2`}
              placeholder="Work email"
              type="email"
              required
              autoComplete="email"
              readOnly={editingLinked}
              value={form.workEmail}
              onChange={(e) =>
                setForm((f) => (f ? { ...f, workEmail: e.target.value } : f))
              }
            />
          </div>
          {editingLinked ? (
            <p className="text-xs text-muted-foreground">
              Login is linked — work email cannot be changed here.
            </p>
          ) : null}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Grade teams</legend>
            {gradeOptions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No grades enabled yet — open Grades template above.
              </p>
            ) : (
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {gradeOptions.map((g) => (
                  <label
                    key={g.key}
                    className="flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(form.gradeCatalogKeys[g.key])}
                      onChange={(e) =>
                        setForm((f) =>
                          f
                            ? {
                                ...f,
                                gradeCatalogKeys: {
                                  ...f.gradeCatalogKeys,
                                  [g.key]: e.target.checked,
                                },
                              }
                            : f,
                        )
                      }
                    />
                    <span>
                      {g.label}{" "}
                      <span className={inlineKeyClass}>({g.key})</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              className="rounded-lg border border-border px-3 py-2 text-sm"
              onClick={() => {
                setForm(null);
                setEditingLinked(false);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <Message error={error} message={message} />
    </div>
  );
}