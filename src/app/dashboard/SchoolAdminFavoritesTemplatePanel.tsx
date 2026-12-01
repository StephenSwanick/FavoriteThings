"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  validateCustomFieldInput,
  type ISchoolCustomFavoriteField,
} from "@/lib/favorite-field-types";

const fieldClass =
  "w-full min-h-11 rounded-lg border border-border bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

type SchoolOption = { id: string; name: string; slug: string };

type PlatformField = {
  key: string;
  label: string;
  fieldType: string;
  defaultRequired?: boolean;
  helpText?: string;
  select?: { options: string[]; otherOptionKey?: string };
};

type Template = {
  enabledPlatformFieldKeys: string[];
  overrides: Record<
    string,
    { label?: string; required?: boolean; helpText?: string }
  >;
  customFields: Array<{
    key: string;
    label: string;
    fieldType: string;
    required?: boolean;
    helpText?: string;
    select?: { options: string[]; otherOptionKey?: string };
  }>;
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

export function SchoolAdminFavoritesTemplatePanel({
  schools,
}: {
  schools: SchoolOption[];
}) {
  const [schoolId, setSchoolId] = useState("");
  const [platformFields, setPlatformFields] = useState<PlatformField[]>([]);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [overrides, setOverrides] = useState<Template["overrides"]>({});
  const [customFields, setCustomFields] = useState<Template["customFields"]>([]);
  const [customLabel, setCustomLabel] = useState("");
  const [customKey, setCustomKey] = useState("");
  const [customType, setCustomType] = useState("short_text");
  const [customOptions, setCustomOptions] = useState("");
  const [customRequired, setCustomRequired] = useState(false);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!schoolId && schools.length > 0) setSchoolId(schools[0].id);
  }, [schools, schoolId]);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const res = await fetch(
      `/api/school/favorites-template?schoolId=${encodeURIComponent(schoolId)}`,
    );
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Could not load template");
      return;
    }
    const data = (await res.json()) as {
      platformFields: PlatformField[];
      template: Template;
    };
    setPlatformFields(data.platformFields);
    const nextEnabled: Record<string, boolean> = {};
    for (const k of data.template.enabledPlatformFieldKeys) {
      nextEnabled[k] = true;
    }
    setEnabled(nextEnabled);
    setOverrides(data.template.overrides ?? {});
    setCustomFields(data.template.customFields ?? []);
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
    async (opts?: { customFields?: Template["customFields"] }) => {
      if (!schoolId) return false;
      const fields = opts?.customFields ?? customFields;
      for (const c of fields) {
        const validation = validateCustomFieldInput(
          c as ISchoolCustomFavoriteField,
        );
        if (validation) {
          setError(`${c.label}: ${validation}`);
          return false;
        }
      }
      setPending(true);
      setError(undefined);
      const res = await fetch("/api/school/favorites-template", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolId,
          enabledPlatformFieldKeys: enabledKeys,
          overrides,
          customFields: fields,
        }),
      });
    const data = (await res.json()) as {
      error?: string;
      database?: string;
      customFieldCount?: number;
    };
    setPending(false);
    if (!res.ok) {
      setError(data.error ?? "Save failed");
      return false;
    }
    const dbNote = data.database
      ? ` (${data.database}.schools → favoritesTemplate.customFields: ${data.customFieldCount ?? fields.length})`
      : "";
    setMessage(`Favorites template saved on this school.${dbNote}`);
      await load();
      return true;
    },
    [schoolId, customFields, enabledKeys, overrides, load],
  );

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage(undefined);
    await saveTemplate();
  }

  function addCustomField(e: React.FormEvent) {
    e.preventDefault();
    if (!customLabel.trim()) return;
    setError(undefined);
    const key = customKey.trim()
      ? customKey.trim().startsWith("custom.")
        ? customKey.trim()
        : `custom.${customKey.trim()}`
      : `custom.${customLabel
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_|_$/g, "")}`;
    const needsOptions =
      customType === "single_select" ||
      customType === "single_select_with_other";
    let options = needsOptions
      ? customOptions
          .split(/[,\n]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    if (customType === "single_select_with_other" && !options.includes("other")) {
      options = [...options, "other"];
    }
    const candidate: ISchoolCustomFavoriteField = {
      key,
      label: customLabel.trim(),
      fieldType: customType as ISchoolCustomFavoriteField["fieldType"],
      required: customRequired,
      ...(needsOptions
        ? {
            select: {
              options,
              otherOptionKey:
                customType === "single_select_with_other" ? "other" : undefined,
            },
          }
        : {}),
    };
    const validation = validateCustomFieldInput(candidate);
    if (validation) {
      setError(validation);
      return;
    }
    if (customFields.some((f) => f.key === key)) {
      setError("That custom key is already on this template.");
      return;
    }
    const nextCustomFields = [...customFields, candidate];
    setCustomFields(nextCustomFields);
    setCustomLabel("");
    setCustomKey("");
    setCustomOptions("");
    setCustomRequired(false);
    setCustomType("short_text");
    void saveTemplate({ customFields: nextCustomFields });
  }

  async function removeCustomField(key: string, label: string) {
    if (
      !confirm(
        `Remove “${label}” from this school’s template? This saves immediately.`,
      )
    ) {
      return;
    }
    const previous = customFields;
    const next = previous.filter((c) => c.key !== key);
    setCustomFields(next);
    setMessage(undefined);
    const ok = await saveTemplate({ customFields: next });
    if (!ok) {
      setCustomFields(previous);
      await load();
    }
  }

  return (
    <form onSubmit={onSave} className="space-y-4">
      {schools.length > 1 ? (
        <div className="space-y-2">
          <label htmlFor="sa-school" className="text-sm font-medium">
            School
          </label>
          <select
            id="sa-school"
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
        Choose platform fields. For select types with{" "}
        <code className="text-xs">other</code>, recipients pick a list item or
        type a free answer when they choose Other.
      </p>
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Platform fields</h3>
        <ul className="space-y-3">
          {platformFields.map((f) => (
            <li
              key={f.key}
              className="rounded-lg border border-border bg-muted/10 p-3"
            >
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={Boolean(enabled[f.key])}
                  onChange={(e) =>
                    setEnabled((prev) => ({
                      ...prev,
                      [f.key]: e.target.checked,
                    }))
                  }
                />
                <span>
                  <span className="font-medium">{f.label}</span>{" "}
                  <span className="text-muted-foreground">({f.fieldType})</span>
                </span>
              </label>
              {enabled[f.key] ? (
                <GraphOverrides
                  field={f}
                  overrides={overrides[f.key]}
                  onChange={(next) =>
                    setOverrides((prev) => ({ ...prev, [f.key]: next }))
                  }
                />
              ) : null}
            </li>
          ))}
        </ul>
      </div>
      <p className="border-l-4 border-black pl-3 text-sm text-black dark:border-white dark:text-white">
        Add a custom field (school-only). For free-form answers, use{" "}
        <strong>short_text</strong> or{" "}
        <strong>single_select_with_other</strong> for a list that opens a text
        box on <strong>Other</strong>.
      </p>
      <fieldset className="space-y-2 rounded-lg border border-dashed border-border p-3">
        <legend className="px-1 text-sm font-medium">New custom field</legend>
        <input
          className={fieldClass}
          placeholder="Label (e.g. Favorite season)"
          value={customLabel}
          onChange={(e) => setCustomLabel(e.target.value)}
        />
        <input
          className={fieldClass}
          placeholder="Key slug (optional → custom.favorite_season)"
          value={customKey}
          onChange={(e) => setCustomKey(e.target.value)}
        />
        <select
          className={fieldClass}
          value={customType}
          onChange={(e) => setCustomType(e.target.value)}
        >
          <option value="short_text">short_text</option>
          <option value="long_text">long_text</option>
          <option value="url">url</option>
          <option value="single_select">single_select</option>
          <option value="single_select_with_other">
            single_select_with_other
          </option>
        </select>
        {customType === "single_select" ||
        customType === "single_select_with_other" ? (
          <>
            <textarea
              className={`${fieldClass} min-h-20 py-2`}
              placeholder="Fall, Winter, Spring, Summer"
              value={customOptions}
              onChange={(e) => setCustomOptions(e.target.value)}
              required
            />
            <p className="text-xs text-muted-foreground">
              Enter at least two choices (comma or newline). For{" "}
              <strong>single_select_with_other</strong>, we add{" "}
              <code className="text-xs">other</code> automatically if missing.
            </p>
          </>
        ) : null}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={customRequired}
            onChange={(e) => setCustomRequired(e.target.checked)}
          />
          Required for recipients
        </label>
        <button
          type="button"
          className="btn-secondary"
          onClick={addCustomField}
        >
          Add to template (save below)
        </button>
      </fieldset>
      {customFields.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Custom fields (this school)</h3>
          <ul className="divide-y divide-border rounded-lg border border-border text-sm">
            {customFields.map((c) => (
              <li
                key={c.key}
                className="flex items-center justify-between gap-3 p-3"
              >
                <span>
                  {c.label}{" "}
                  <span className="text-muted-foreground">
                    ({c.key} · {c.fieldType}
                    {c.select?.options?.length
                      ? ` · ${c.select.options.join(", ")}`
                      : ""}
                    )
                  </span>
                </span>
                <button
                  type="button"
                  className="shrink-0 rounded-md border border-red-200 bg-card px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
                  disabled={pending}
                  onClick={() => void removeCustomField(c.key, c.label)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Saving…" : "Save favorites template"}
      </button>
      <Message error={error} message={message} />
    </form>
  );
}

function GraphOverrides({
  field,
  overrides,
  onChange,
}: {
  field: PlatformField;
  overrides?: { label?: string; required?: boolean; helpText?: string };
  onChange: (next: { label?: string; required?: boolean; helpText?: string }) => void;
}) {
  return (
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      <input
        className={fieldClass}
        placeholder={`Override label (default: ${field.label})`}
        value={overrides?.label ?? ""}
        onChange={(e) =>
          onChange({
            ...overrides,
            label: e.target.value || undefined,
          })
        }
      />
      <input
        className={fieldClass}
        placeholder="Override help text"
        value={overrides?.helpText ?? ""}
        onChange={(e) =>
          onChange({
            ...overrides,
            helpText: e.target.value || undefined,
          })
        }
      />
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input
          type="checkbox"
          checked={
            overrides?.required ?? Boolean(field.defaultRequired)
          }
          onChange={(e) =>
            onChange({
              ...overrides,
              required: e.target.checked,
            })
          }
        />
        Required for this school
      </label>
    </div>
  );
}