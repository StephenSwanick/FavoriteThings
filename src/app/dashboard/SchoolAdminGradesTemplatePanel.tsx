"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  normalizeCustomGradeKey,
  validateCustomGradeInput,
  type ISchoolCustomGrade,
} from "@/lib/grade-catalog-types";

const fieldClass =
  "w-full min-h-11 rounded-lg border border-border bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

type SchoolOption = { id: string; name: string; slug: string };

type PlatformLevel = {
  key: string;
  label: string;
  order: number;
};

type Template = {
  enabledPlatformGradeKeys: string[];
  customGrades: Array<{ key: string; label: string }>;
};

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

export function SchoolAdminGradesTemplatePanel({
  schools,
}: {
  schools: SchoolOption[];
}) {
  const [schoolId, setSchoolId] = useState("");
  const [platformLevels, setPlatformLevels] = useState<PlatformLevel[]>([]);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [customGrades, setCustomGrades] = useState<Template["customGrades"]>(
    [],
  );
  const [customLabel, setCustomLabel] = useState("");
  const [customKey, setCustomKey] = useState("");
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!schoolId && schools.length > 0) setSchoolId(schools[0].id);
  }, [schools, schoolId]);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const res = await fetch(
      `/api/school/grades-template?schoolId=${encodeURIComponent(schoolId)}`,
    );
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Could not load grades template");
      return;
    }
    const data = (await res.json()) as {
      platformLevels: PlatformLevel[];
      template: Template;
    };
    setPlatformLevels(data.platformLevels);
    const nextEnabled: Record<string, boolean> = {};
    for (const k of data.template.enabledPlatformGradeKeys) {
      nextEnabled[k] = true;
    }
    setEnabled(nextEnabled);
    setCustomGrades(data.template.customGrades ?? []);
    setError(undefined);
  }, [schoolId]);

  useEffect(() => {
    void load();
  }, [load]);

  const enabledKeys = useMemo(
    () => Object.keys(enabled).filter((k) => enabled[k]),
    [enabled],
  );

  const saveTemplate = useCallback(
    async (opts?: { customGrades?: Template["customGrades"] }) => {
      if (!schoolId) return false;
      const grades = opts?.customGrades ?? customGrades;
      for (const c of grades) {
        const validation = validateCustomGradeInput(c as ISchoolCustomGrade);
        if (validation) {
          setError(`${c.label}: ${validation}`);
          return false;
        }
      }
      setPending(true);
      setError(undefined);
      const res = await fetch("/api/school/grades-template", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolId,
          enabledPlatformGradeKeys: enabledKeys,
          customGrades: grades,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        database?: string;
        customGradeCount?: number;
      };
      setPending(false);
      if (!res.ok) {
        setError(data.error ?? "Save failed");
        return false;
      }
      const dbNote = data.database
        ? ` (${data.database}.schools → gradesTemplate.customGrades: ${data.customGradeCount ?? grades.length})`
        : "";
      setMessage(`Grades template saved on this school.${dbNote}`);
      await load();
      return true;
    },
    [schoolId, customGrades, enabledKeys, load],
  );

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage(undefined);
    await saveTemplate();
  }

  function addCustomGrade(e: React.FormEvent) {
    e.preventDefault();
    if (!customLabel.trim()) return;
    setError(undefined);
    const key = customKey.trim()
      ? normalizeCustomGradeKey(customKey)
      : normalizeCustomGradeKey(customLabel);
    const candidate: ISchoolCustomGrade = {
      key,
      label: customLabel.trim(),
    };
    const validation = validateCustomGradeInput(candidate);
    if (validation) {
      setError(validation);
      return;
    }
    if (customGrades.some((g) => g.key === key)) {
      setError("That custom key is already on this template.");
      return;
    }
    const next = [...customGrades, candidate];
    setCustomGrades(next);
    setCustomLabel("");
    setCustomKey("");
    void saveTemplate({ customGrades: next });
  }

  async function removeCustomGrade(key: string, label: string) {
    if (
      !confirm(
        `Remove “${label}” from this school’s template? This saves immediately.`,
      )
    ) {
      return;
    }
    const previous = customGrades;
    const next = previous.filter((c) => c.key !== key);
    setCustomGrades(next);
    setMessage(undefined);
    const ok = await saveTemplate({ customGrades: next });
    if (!ok) {
      setCustomGrades(previous);
      await load();
    }
  }

  return (
    <form onSubmit={onSave} className="space-y-4">
      {schools.length > 1 ? (
        <div className="space-y-2">
          <label htmlFor="sa-grades-school" className="text-sm font-medium">
            School
          </label>
          <select
            id="sa-grades-school"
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
      <p className="text-sm text-muted-foreground">
        Enable standard grade levels your school uses, then add custom groups
        for staff or programs (e.g. bus drivers, front office).
      </p>
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Platform grade levels</h3>
        <ul className="space-y-2">
          {platformLevels.map((l) => (
            <li key={l.key}>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(enabled[l.key])}
                  onChange={(e) =>
                    setEnabled((prev) => ({
                      ...prev,
                      [l.key]: e.target.checked,
                    }))
                  }
                />
                <span>
                  {l.label}{" "}
                  <span className="text-muted-foreground">({l.key})</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>
      <fieldset className="space-y-2 rounded-lg border border-dashed border-border p-3">
        <legend className="px-1 text-sm font-medium">New custom group</legend>
        <input
          className={fieldClass}
          placeholder="Label (e.g. Bus drivers)"
          value={customLabel}
          onChange={(e) => setCustomLabel(e.target.value)}
        />
        <input
          className={fieldClass}
          placeholder="Key slug (optional → custom.bus_drivers)"
          value={customKey}
          onChange={(e) => setCustomKey(e.target.value)}
        />
        <button
          type="button"
          className="btn-secondary"
          onClick={addCustomGrade}
        >
          Add custom group (saves immediately)
        </button>
      </fieldset>
      {customGrades.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Custom groups (this school)</h3>
          <ul className="divide-y divide-border rounded-lg border border-border text-sm">
            {customGrades.map((c) => (
              <li
                key={c.key}
                className="flex items-center justify-between gap-3 p-3"
              >
                <span>
                  {c.label}{" "}
                  <span className="text-muted-foreground">({c.key})</span>
                </span>
                <button
                  type="button"
                  className="shrink-0 rounded-md border border-red-200 bg-card px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
                  disabled={pending}
                  onClick={() => void removeCustomGrade(c.key, c.label)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Saving…" : "Save grades template"}
      </button>
      <Message error={error} message={message} />
    </form>
  );
}