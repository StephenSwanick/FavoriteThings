"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { detectRosterCsvLoadError, parseCsv } from "@/lib/parse-csv";
import {
  excelWorkbookToCsv,
  excelWorkbookToRows,
  isExcelRosterFileName,
} from "@/lib/read-roster-spreadsheet";
import { RECIPIENT_TYPES } from "@/lib/school-roster-types";
import type { SerializedSchoolRoster } from "@/lib/parse-school-roster-input";

import {
  apiErrorMessage,
  fieldClass,
  inlineKeyClass,
  readApiJson,
} from "./dashboard-ui";

type SchoolOption = { id: string; name: string; slug: string };

type GradeOption = { key: string; label: string };

type FavoriteField = {
  key: string;
  label: string;
  fieldType: string;
  required?: boolean;
};

type FormState = {
  firstName: string;
  lastName: string;
  birthMonth: string;
  birthDay: string;
  birthYear: string;
  recipientType: string;
  gradeCatalogKeys: Record<string, boolean>;
  workEmail: string;
  giftEmail: string;
  locationLabel: string;
  favoriteAnswers: Record<string, string>;
};

function emptyForm(gradeOptions: GradeOption[]): FormState {
  const gradeCatalogKeys: Record<string, boolean> = {};
  for (const g of gradeOptions) gradeCatalogKeys[g.key] = false;
  return {
    firstName: "",
    lastName: "",
    birthMonth: "",
    birthDay: "",
    birthYear: "",
    recipientType: "teacher",
    gradeCatalogKeys,
    workEmail: "",
    giftEmail: "",
    locationLabel: "",
    favoriteAnswers: {},
  };
}

function formFromEntry(
  entry: SerializedSchoolRoster,
  gradeOptions: GradeOption[],
): FormState {
  const gradeCatalogKeys: Record<string, boolean> = {};
  for (const g of gradeOptions) {
    gradeCatalogKeys[g.key] = entry.gradeCatalogKeys.includes(g.key);
  }
  const favoriteAnswers: Record<string, string> = {};
  for (const [k, v] of Object.entries(entry.favoriteAnswers ?? {})) {
    if (typeof v === "string") favoriteAnswers[k] = v;
    else if (v && typeof v === "object" && "choice" in v) {
      favoriteAnswers[k] = v.otherText
        ? `${v.choice}: ${v.otherText}`
        : v.choice;
    }
  }
  return {
    firstName: entry.firstName,
    lastName: entry.lastName,
    birthMonth: String(entry.birthMonth),
    birthDay: String(entry.birthDay),
    birthYear: entry.birthYear ? String(entry.birthYear) : "",
    recipientType: entry.recipientType,
    gradeCatalogKeys,
    workEmail: entry.workEmail ?? "",
    giftEmail: entry.giftEmail ?? "",
    locationLabel: entry.locationLabel ?? "",
    favoriteAnswers,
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

const btnSecondaryClass =
  "rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted/40";

function closeRosterForm(
  setForm: React.Dispatch<React.SetStateAction<FormState | null>>,
  setEditingId: React.Dispatch<React.SetStateAction<string | null>>,
) {
  setForm(null);
  setEditingId(null);
}

function SchoolRosterEntryForm({
  editingId,
  form,
  setForm,
  gradeOptions,
  gradeKeys,
  favoriteFields,
  showFavoriteFields,
  pending,
  error,
  onSave,
  onCancel,
  className = "space-y-4",
  showHeading = true,
}: {
  editingId: string | null;
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState | null>>;
  gradeOptions: GradeOption[];
  gradeKeys: string[];
  favoriteFields: FavoriteField[];
  showFavoriteFields: boolean;
  pending: boolean;
  error?: string;
  onSave: (e: React.FormEvent) => void;
  onCancel: () => void;
  className?: string;
  showHeading?: boolean;
}) {
  return (
    <form onSubmit={onSave} className={className}>
      {showHeading ? (
        <h3 className="text-sm font-semibold">
          {editingId ? "Edit roster entry" : "New roster entry"}
        </h3>
      ) : null}
      {error ? (
        <p className="text-sm text-red-700" role="alert">
          {error}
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
          className={fieldClass}
          placeholder="Birth month (1–12)"
          required
          inputMode="numeric"
          value={form.birthMonth}
          onChange={(e) =>
            setForm((f) => (f ? { ...f, birthMonth: e.target.value } : f))
          }
        />
        <input
          className={fieldClass}
          placeholder="Birth day (1–31)"
          required
          inputMode="numeric"
          value={form.birthDay}
          onChange={(e) =>
            setForm((f) => (f ? { ...f, birthDay: e.target.value } : f))
          }
        />
        <input
          className={fieldClass}
          placeholder="Birth year (optional)"
          inputMode="numeric"
          value={form.birthYear}
          onChange={(e) =>
            setForm((f) => (f ? { ...f, birthYear: e.target.value } : f))
          }
        />
        <select
          className={fieldClass}
          value={form.recipientType}
          onChange={(e) =>
            setForm((f) => (f ? { ...f, recipientType: e.target.value } : f))
          }
        >
          {RECIPIENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="space-y-2 rounded-lg border border-border p-3">
        <legend className="px-1 text-sm font-semibold">
          Grade teams at this school
        </legend>
        {gradeOptions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No teams enabled. School Admin → Grades template → enable 5–8,
            Admin, etc.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Toggle every team this person belongs to (e.g.{" "}
              <span className="font-medium text-foreground">Admin</span> for
              office staff coordinators own).
            </p>
            <ul className="space-y-1">
              {gradeOptions.map((g) => (
                <li key={g.key}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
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
                    <span className="font-medium">{g.label}</span>
                    <span className="text-muted-foreground">({g.key})</span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          className={fieldClass}
          placeholder="Work email"
          type="email"
          value={form.workEmail}
          onChange={(e) =>
            setForm((f) => (f ? { ...f, workEmail: e.target.value } : f))
          }
        />
        <input
          className={fieldClass}
          placeholder="Gift email"
          type="email"
          value={form.giftEmail}
          onChange={(e) =>
            setForm((f) => (f ? { ...f, giftEmail: e.target.value } : f))
          }
        />
        <input
          className={`${fieldClass} sm:col-span-2`}
          placeholder="Location (room, route, office)"
          value={form.locationLabel}
          onChange={(e) =>
            setForm((f) =>
              f ? { ...f, locationLabel: e.target.value } : f,
            )
          }
        />
      </div>
      {showFavoriteFields ? (
        <fieldset className="space-y-2 rounded-lg border border-dashed border-border p-3">
          <legend className="px-1 text-sm font-medium">
            Favorites (optional)
          </legend>
          {favoriteFields.map((f) => (
            <div key={f.key} className="space-y-1">
              <label className="text-sm font-medium" htmlFor={`fav-${f.key}`}>
                {f.label}
                {f.required ? " *" : ""}
              </label>
              <input
                id={`fav-${f.key}`}
                className={fieldClass}
                value={form.favoriteAnswers[f.key] ?? ""}
                onChange={(e) =>
                  setForm((prev) =>
                    prev
                      ? {
                          ...prev,
                          favoriteAnswers: {
                            ...prev.favoriteAnswers,
                            [f.key]: e.target.value,
                          },
                        }
                      : prev,
                  )
                }
              />
            </div>
          ))}
        </fieldset>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "Saving…" : editingId ? "Save changes" : "Add to roster"}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function SchoolAdminSchoolRosterPanel({
  schools,
}: {
  schools: SchoolOption[];
}) {
  const [schoolId, setSchoolId] = useState("");
  const [entries, setEntries] = useState<SerializedSchoolRoster[]>([]);
  const [gradeOptions, setGradeOptions] = useState<GradeOption[]>([]);
  const [favoriteFields, setFavoriteFields] = useState<FavoriteField[]>([]);
  const [showInactive, setShowInactive] = useState(false);
  const [form, setForm] = useState<FormState | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [pending, setPending] = useState(false);
  const [importText, setImportText] = useState("");
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [importRowCount, setImportRowCount] = useState<number | null>(null);
  const [importResult, setImportResult] = useState<string>();
  const [importRows, setImportRows] = useState<Record<string, unknown>[] | null>(
    null,
  );
  const csvFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!schoolId && schools.length > 0) setSchoolId(schools[0].id);
  }, [schools, schoolId]);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const q = new URLSearchParams({ schoolId });
    if (showInactive) q.set("includeInactive", "1");
    const res = await fetch(`/api/school/school-roster?${q}`);
    const data = await readApiJson<{
      entries?: SerializedSchoolRoster[];
      gradeOptions?: GradeOption[];
      favoriteFields?: FavoriteField[];
      error?: string;
    }>(res);
    if (!res.ok) {
      setError(apiErrorMessage(res, data, "Could not load roster"));
      return;
    }
    setEntries(data?.entries ?? []);
    setGradeOptions(data?.gradeOptions ?? []);
    setFavoriteFields(data?.favoriteFields ?? []);
    setError(undefined);
  }, [schoolId, showInactive]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setForm(null);
    setEditingId(null);
  }, [schoolId]);

  const gradeKeys = useMemo(
    () => Object.keys(form?.gradeCatalogKeys ?? {}),
    [form?.gradeCatalogKeys],
  );

  const gradeLabelByKey = useMemo(() => {
    const m = new Map<string, string>();
    for (const g of gradeOptions) m.set(g.key, g.label);
    return m;
  }, [gradeOptions]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm(gradeOptions));
    setMessage(undefined);
    setError(undefined);
  }

  function openEdit(entry: SerializedSchoolRoster) {
    setEditingId(entry.id);
    setForm(formFromEntry(entry, gradeOptions));
    setMessage(undefined);
    setError(undefined);
  }

  function bodyFromForm(): Record<string, unknown> {
    if (!form) return {};
    const gradeCatalogKeys = gradeKeys.filter((k) => form.gradeCatalogKeys[k]);
    const favoriteAnswers: Record<string, string> = {};
    for (const f of favoriteFields) {
      const v = form.favoriteAnswers[f.key]?.trim();
      if (v) favoriteAnswers[f.key] = v;
    }
    return {
      schoolId,
      firstName: form.firstName,
      lastName: form.lastName,
      birthMonth: form.birthMonth,
      birthDay: form.birthDay,
      birthYear: form.birthYear || undefined,
      recipientType: form.recipientType,
      gradeCatalogKeys,
      workEmail: form.workEmail || undefined,
      giftEmail: form.giftEmail || undefined,
      locationLabel: form.locationLabel || undefined,
      favoriteAnswers,
    };
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const pickedGrades = gradeKeys.filter((k) => form.gradeCatalogKeys[k]);
    if (pickedGrades.length === 0) {
      setError(
        gradeOptions.length === 0
          ? "Enable grade teams on the Grades template for this school first."
          : "Select at least one grade team for this school.",
      );
      return;
    }
    setPending(true);
    setError(undefined);
    setMessage(undefined);
    const body = bodyFromForm();
    const url = editingId
      ? `/api/school/school-roster/${editingId}`
      : "/api/school/school-roster";
    const res = await fetch(url, {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await readApiJson<{ error?: string; database?: string }>(res);
    setPending(false);
    if (!res.ok) {
      setError(apiErrorMessage(res, data, "Save failed"));
      return;
    }
    setMessage(
      editingId
        ? `Roster updated${data?.database ? ` (${data.database}.schools.schoolRoster)` : ""}.`
        : `Added to school roster${data?.database ? ` (${data.database}.schools.schoolRoster)` : ""}.`,
    );
    setForm(null);
    setEditingId(null);
    await load();
  }

  async function deactivate(id: string, name: string) {
    if (!confirm(`Mark “${name}” inactive on the roster?`)) return;
    setError(undefined);
    const res = await fetch(
      `/api/school/school-roster/${id}?schoolId=${encodeURIComponent(schoolId)}`,
      { method: "DELETE" },
    );
    const data = await readApiJson<{ error?: string }>(res);
    if (!res.ok) {
      setError(apiErrorMessage(res, data, "Could not deactivate"));
      return;
    }
    await load();
  }

  function downloadTemplate() {
    if (!schoolId) return;
    window.location.href = `/api/school/school-roster?schoolId=${encodeURIComponent(schoolId)}&template=csv`;
  }

  async function dryRunImport() {
    if (!importText.trim()) return;
    setPending(true);
    setImportResult(undefined);
    setError(undefined);
    const res = await fetch("/api/school/school-roster/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        schoolId,
        ...(importRows?.length ? { rows: importRows } : { csv: importText }),
        dryRun: true,
      }),
    });
    const data = await readApiJson<{
      error?: string;
      validCount?: number;
      errorCount?: number;
      errors?: { row: number; error: string }[];
    }>(res);
    setPending(false);
    if (!res.ok) {
      setError(apiErrorMessage(res, data, "Import check failed"));
      return;
    }
    const lines = [
      `${data?.validCount ?? 0} row(s) valid, ${data?.errorCount ?? 0} error(s).`,
    ];
    for (const err of data?.errors ?? []) {
      lines.push(`Row ${err.row}: ${err.error}`);
    }
    setImportResult(lines.join("\n"));
  }

  async function runImport() {
    if (!importText.trim()) return;
    if (!confirm("Import valid rows into the school roster?")) return;
    setPending(true);
    setError(undefined);
    setMessage(undefined);
    const res = await fetch("/api/school/school-roster/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        schoolId,
        ...(importRows?.length ? { rows: importRows } : { csv: importText }),
      }),
    });
    const data = await readApiJson<{
      error?: string;
      createdCount?: number;
      errorCount?: number;
      errors?: { row: number; error: string }[];
      database?: string;
    }>(res);
    setPending(false);
    if (!res.ok) {
      setError(apiErrorMessage(res, data, "Import failed"));
      return;
    }
    setMessage(
      `Imported ${data?.createdCount ?? 0} staff${data?.database ? ` → ${data.database}.schools.schoolRoster` : ""}.` +
        (data?.errorCount ? ` ${data.errorCount} row(s) skipped.` : ""),
    );
    if (data?.errors?.length) {
      setImportResult(
        data.errors.map((e) => `Row ${e.row}: ${e.error}`).join("\n"),
      );
    } else {
      setImportResult(undefined);
    }
    clearImportSelection();
    await load();
  }

  function applyImportText(text: string, source?: string) {
    const trimmed = text.trim();
    setImportResult(undefined);
    if (!trimmed) {
      setImportText("");
      setImportFileName(null);
      setImportRowCount(null);
      setImportRows(null);
      return;
    }
    const loadError = detectRosterCsvLoadError(text, source);
    if (loadError) {
      setError(loadError);
      setImportText("");
      setImportFileName(source ?? null);
      setImportRowCount(null);
      setImportRows(null);
      if (csvFileInputRef.current) csvFileInputRef.current.value = "";
      return;
    }
    setError(undefined);
    setImportRows(null);
    setImportText(text);
    if (source) {
      setImportFileName(source);
    } else if (!trimmed) {
      setImportFileName(null);
    }
    const { headers, rows } = parseCsv(text);
    setImportRowCount(headers.length ? rows.length : null);
  }

  function clearImportSelection() {
    setImportText("");
    setImportFileName(null);
    setImportRowCount(null);
    setImportRows(null);
    setImportResult(undefined);
    if (csvFileInputRef.current) csvFileInputRef.current.value = "";
  }

  function onCsvFile(file: File | null) {
    if (!file) return;
    if (isExcelRosterFileName(file.name)) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const buffer = reader.result;
          if (!(buffer instanceof ArrayBuffer)) {
            setError("Could not read that Excel file.");
            return;
          }
          const rows = excelWorkbookToRows(buffer);
          const csv = excelWorkbookToCsv(buffer);
          applyImportText(csv, file.name);
          setImportRows(rows);
          setImportRowCount(rows.length);
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : "Could not read that Excel file.";
          setError(message);
          if (csvFileInputRef.current) csvFileInputRef.current.value = "";
        }
      };
      reader.onerror = () => {
        setError("Could not read that file.");
      };
      reader.readAsArrayBuffer(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      applyImportText(String(reader.result ?? ""), file.name);
    };
    reader.onerror = () => {
      setError("Could not read that file.");
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-6">
      {schools.length > 1 ? (
        <div className="space-y-2">
          <label htmlFor="sa-roster-school" className="text-sm font-medium">
            School
          </label>
          <select
            id="sa-roster-school"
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
        School-side staff roster (unlinked). Grade teams on add/edit come from
        this school&apos;s Grades template.
        {gradeOptions.length > 0 ? (
          <>
            {" "}
            Enabled here:{" "}
            <span className="font-medium text-foreground">
              {gradeOptions.map((g) => g.label).join(", ")}
            </span>
            .
          </>
        ) : (
          <> No grade teams enabled yet — open Grades template first.</>
        )}
      </p>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={openCreate}>
          Add staff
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
          <li className="p-4 text-muted-foreground">No roster entries yet</li>
        ) : (
          entries.map((e) => (
            <li
              key={e.id}
              className="flex items-center gap-2 px-3 py-2"
            >
              <p className="min-w-0 flex-1 truncate leading-snug">
                <span className="font-medium text-foreground">
                  {e.firstName} {e.lastName}
                  {e.status === "inactive" ? " (inactive)" : ""}
                </span>
                <span className="text-muted-foreground">
                  {" · "}
                  {e.recipientType}
                  {" · "}
                  {e.birthMonth}/{e.birthDay}
                  {e.birthYear ? `/${e.birthYear}` : ""}
                  {e.gradeCatalogKeys.length
                    ? ` · ${e.gradeCatalogKeys
                        .map((k) => gradeLabelByKey.get(k) ?? k)
                        .join(", ")}`
                    : " · no grade team — edit to assign"}
                  {e.linkStatus !== "unlinked" ? ` · ${e.linkStatus}` : ""}
                </span>
              </p>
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
                  Deactivate
                </button>
              ) : null}
            </li>
          ))
        )}
      </ul>

      {form && editingId ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal
          aria-labelledby="sa-roster-edit-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-border bg-card p-4 shadow-lg">
            <div className="mb-3 flex items-start justify-between gap-2">
              <h2 id="sa-roster-edit-title" className="text-base font-semibold">
                Edit roster entry
              </h2>
              <button
                type="button"
                className={btnSecondaryClass}
                onClick={() => closeRosterForm(setForm, setEditingId)}
                aria-label="Close"
              >
                Close
              </button>
            </div>
            <SchoolRosterEntryForm
              editingId={editingId}
              form={form}
              setForm={setForm}
              gradeOptions={gradeOptions}
              gradeKeys={gradeKeys}
              favoriteFields={favoriteFields}
              showFavoriteFields={
                favoriteFields.length > 0 &&
                entries.find((x) => x.id === editingId)?.linkStatus !== "linked"
              }
              pending={pending}
              error={error}
              onSave={onSave}
              onCancel={() => closeRosterForm(setForm, setEditingId)}
              showHeading={false}
            />
          </div>
        </div>
      ) : null}

      {form && !editingId ? (
        <SchoolRosterEntryForm
          editingId={null}
          form={form}
          setForm={setForm}
          gradeOptions={gradeOptions}
          gradeKeys={gradeKeys}
          favoriteFields={favoriteFields}
          showFavoriteFields={favoriteFields.length > 0}
          pending={pending}
          error={error}
          onSave={onSave}
          onCancel={() => closeRosterForm(setForm, setEditingId)}
          className="space-y-4 rounded-lg border border-border p-4"
        />
      ) : null}

      <div className="space-y-3 rounded-lg border border-dashed border-border p-4">
        <h3 className="text-sm font-semibold">Bulk import (CSV / Excel)</h3>
        <p className="text-sm leading-snug text-muted-foreground">
          Upload <span className={inlineKeyClass}>.csv</span> or{" "}
          <span className={inlineKeyClass}>.xlsx</span> (first sheet). Column{" "}
          <span className={inlineKeyClass}>gradeCatalogKeys</span> uses{" "}
          <span className={inlineKeyClass}>|</span> between keys (e.g.{" "}
          <span className={inlineKeyClass}>5</span> or{" "}
          <span className={inlineKeyClass}>Admin</span> →{" "}
          <span className={inlineKeyClass}>custom.admin</span>). Every row needs
          at least one grade team.
        </p>
        <button
          type="button"
          className="btn-secondary"
          onClick={downloadTemplate}
        >
          Download CSV template
        </button>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={csvFileInputRef}
              id="sa-roster-csv-file"
              type="file"
              accept=".csv,.xlsx,.xls,.xlsm,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={(e) => onCsvFile(e.target.files?.[0] ?? null)}
            />
            <label
              htmlFor="sa-roster-csv-file"
              className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-muted/40"
            >
              Choose CSV or Excel file
            </label>
            {importFileName ? (
              <span className="text-xs text-muted-foreground">
                {importFileName}
                {importRowCount != null ? ` · ${importRowCount} data row(s)` : ""}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">
                .csv or .xlsx — we read the first worksheet
              </span>
            )}
            {importText.trim() ? (
              <button
                type="button"
                className="text-xs font-medium text-muted-foreground underline-offset-2 hover:underline"
                onClick={clearImportSelection}
              >
                Clear
              </button>
            ) : null}
          </div>
          <label htmlFor="sa-roster-csv-preview" className="text-xs font-medium">
            Preview (edit if needed)
          </label>
          <textarea
            id="sa-roster-csv-preview"
            className={`${fieldClass} min-h-32 font-mono text-xs`}
            placeholder="Choose a file above, or paste CSV text here…"
            value={importText}
            onChange={(e) => applyImportText(e.target.value)}
            spellCheck={false}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-secondary"
            disabled={pending || !importText.trim()}
            onClick={() => void dryRunImport()}
          >
            Check rows
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={pending || !importText.trim()}
            onClick={() => void runImport()}
          >
            Import valid rows
          </button>
        </div>
        {importResult ? (
          <pre className="whitespace-pre-wrap rounded-md bg-muted/30 p-3 text-xs">
            {importResult}
          </pre>
        ) : null}
      </div>

      <Message error={editingId ? undefined : error} message={message} />
    </div>
  );
}