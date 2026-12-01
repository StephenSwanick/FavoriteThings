"use client";

import { useCallback, useEffect, useState } from "react";

const fieldClass =
  "w-full min-h-11 rounded-lg border border-border bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const FIELD_TYPES = [
  "short_text",
  "long_text",
  "url",
  "single_select",
  "single_select_with_other",
] as const;

type PlatformField = {
  key: string;
  label: string;
  fieldType: (typeof FIELD_TYPES)[number];
  helpText?: string;
  defaultRequired?: boolean;
  status: string;
  order: number;
  select?: { options: string[]; otherOptionKey?: string };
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

export function FtAdminFavoriteFieldsPanel() {
  const [fields, setFields] = useState<PlatformField[]>([]);
  const [mongoHint, setMongoHint] = useState<string>("");
  const [key, setKey] = useState("");
  const [label, setLabel] = useState("");
  const [fieldType, setFieldType] =
    useState<(typeof FIELD_TYPES)[number]>("short_text");
  const [helpText, setHelpText] = useState("");
  const [defaultRequired, setDefaultRequired] = useState(false);
  const [options, setOptions] = useState("");
  const [otherOptionKey, setOtherOptionKey] = useState("other");
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/favorite-fields");
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Could not load catalog");
      return;
    }
    const data = (await res.json()) as {
      fields: PlatformField[];
      database?: string;
      collection?: string;
      documentId?: string;
    };
    setFields(data.fields);
    if (data.database && data.collection && data.documentId) {
      setMongoHint(
        `Compass: open database “${data.database}” (not the server “admin” database) → collection “${data.collection}” → documents “roles” and “${data.documentId}”. School choices live on each doc in schools.favoritesTemplate.`,
      );
    }
    setError(undefined);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const needsOptions =
    fieldType === "single_select" ||
    fieldType === "single_select_with_other";

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(undefined);
    setMessage(undefined);
    const res = await fetch("/api/admin/favorite-fields", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key,
        label,
        fieldType,
        helpText: helpText || undefined,
        defaultRequired,
        options: needsOptions ? options : undefined,
        otherOptionKey: needsOptions ? otherOptionKey : undefined,
      }),
    });
    const data = (await res.json()) as { error?: string };
    setPending(false);
    if (!res.ok) {
      setError(data.error ?? "Create failed");
      return;
    }
    setMessage("Platform field added");
    setKey("");
    setLabel("");
    setHelpText("");
    setOptions("");
    await load();
  }

  async function deprecateField(fieldKey: string) {
    if (!confirm(`Mark “${fieldKey}” as deprecated? Schools can keep using it if already enabled.`)) {
      return;
    }
    setError(undefined);
    const res = await fetch(
      `/api/admin/favorite-fields/${encodeURIComponent(fieldKey)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "deprecated" }),
      },
    );
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Update failed");
      return;
    }
    await load();
  }

  return (
    <div className="space-y-4">
      {mongoHint ? (
        <p className="text-sm text-muted-foreground">{mongoHint}</p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Platform field library. Schools enable fields and may add{" "}
          <code className="text-xs">custom.*</code> fields on the school doc.
        </p>
      )}
      <form onSubmit={onCreate} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="ft-ff-key" className="text-sm font-medium">
              Key
            </label>
            <input
              id="ft-ff-key"
              className={fieldClass}
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="favorite_color"
              required
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="ft-ff-label" className="text-sm font-medium">
              Label
            </label>
            <input
              id="ft-ff-label"
              className={fieldClass}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <label htmlFor="ft-ff-type" className="text-sm font-medium">
            Field type
          </label>
          <select
            id="ft-ff-type"
            className={fieldClass}
            value={fieldType}
            onChange={(e) =>
              setFieldType(e.target.value as (typeof FIELD_TYPES)[number])
            }
          >
            {FIELD_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        {needsOptions ? (
          <div className="space-y-2">
            <label htmlFor="ft-ff-options" className="text-sm font-medium">
              Options (comma or newline)
            </label>
            <textarea
              id="ft-ff-options"
              className={`${fieldClass} min-h-20 py-2`}
              value={options}
              onChange={(e) => setOptions(e.target.value)}
              placeholder={
                fieldType === "single_select_with_other"
                  ? "Black, Blue, Green, other"
                  : "Fall, Winter, Spring, Summer"
              }
              required
            />
            {fieldType === "single_select_with_other" ? (
              <div className="space-y-2">
                <label htmlFor="ft-ff-other" className="text-sm font-medium">
                  Other option key
                </label>
                <input
                  id="ft-ff-other"
                  className={fieldClass}
                  value={otherOptionKey}
                  onChange={(e) => setOtherOptionKey(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Must appear in the options list. Selecting it opens a text box.
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
        <div className="space-y-2">
          <label htmlFor="ft-ff-help" className="text-sm font-medium">
            Help text
          </label>
          <input
            id="ft-ff-help"
            className={fieldClass}
            value={helpText}
            onChange={(e) => setHelpText(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={defaultRequired}
            onChange={(e) => setDefaultRequired(e.target.checked)}
          />
          Suggested required (schools may override)
        </label>
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Add platform field"}
        </button>
        <Message error={error} message={message} />
      </form>
      <ul className="divide-y divide-border rounded-lg border border-border bg-muted/20 text-sm">
        {fields.length === 0 ? (
          <li className="p-4 text-muted-foreground">No fields yet</li>
        ) : (
          fields.map((f) => (
            <li key={f.key} className="flex flex-col gap-1 p-4 sm:flex-row sm:justify-between">
              <div>
                <p className="font-medium">
                  {f.label}{" "}
                  <span className="font-normal text-muted-foreground">
                    ({f.key})
                  </span>
                </p>
                <p className="text-muted-foreground">
                  {f.fieldType}
                  {f.status === "deprecated" ? " · deprecated" : ""}
                  {f.select?.options?.length
                    ? ` · ${f.select.options.join(", ")}`
                    : ""}
                </p>
              </div>
              {f.status === "active" ? (
                <button
                  type="button"
                  className="text-sm text-red-700 underline-offset-2 hover:underline"
                  onClick={() => void deprecateField(f.key)}
                >
                  Deprecate
                </button>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}