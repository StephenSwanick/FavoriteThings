"use client";

import { useCallback, useEffect, useState } from "react";
import { fieldClass, inlineKeyClass } from "./dashboard-ui";

type TaskTemplate = {
  key: string;
  title: string;
  description?: string;
  order: number;
  status: string;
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

export function FtAdminTaskTemplatesPanel() {
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [mongoHint, setMongoHint] = useState("");
  const [key, setKey] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/task-templates");
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Could not load task templates");
      return;
    }
    const data = (await res.json()) as {
      templates: TaskTemplate[];
      database?: string;
      collection?: string;
      documentId?: string;
    };
    setTemplates(data.templates);
    if (data.database && data.collection && data.documentId) {
      setMongoHint(
        `Compass: database “${data.database}” → collection “${data.collection}” → document “${data.documentId}”. Coordinators pick a template title when creating tasks; subtasks come from staff roster selection.`,
      );
    }
    setError(undefined);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(undefined);
    setMessage(undefined);
    const res = await fetch("/api/admin/task-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: key || title,
        title,
        description: description || undefined,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Create failed");
      setPending(false);
      return;
    }
    setMessage("Template added");
    setKey("");
    setTitle("");
    setDescription("");
    setPending(false);
    await load();
  }

  async function deprecateTemplate(templateKey: string) {
    if (!confirm(`Deprecate template “${templateKey}”?`)) return;
    setError(undefined);
    const res = await fetch(
      `/api/admin/task-templates/${encodeURIComponent(templateKey)}`,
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
          Platform task types (e.g. Birthday Treat). Instance checklists are one
          subtask per selected staff member (
          <span className={inlineKeyClass}>schoolTasks[].subtasks</span>).
        </p>
      )}
      <Message error={error} message={message} />
      <ul className="divide-y divide-border rounded-lg border border-border bg-muted/20 text-sm">
        {templates.length === 0 ? (
          <li className="p-4 text-muted-foreground">No templates</li>
        ) : (
          templates.map((t) => (
            <li
              key={t.key}
              className="flex flex-wrap items-center justify-between gap-2 p-4"
            >
              <div>
                <p className="font-medium">
                  {t.title}{" "}
                  <span className="font-normal text-muted-foreground">
                    ({t.key})
                  </span>
                </p>
                {t.description ? (
                  <p className="text-muted-foreground">{t.description}</p>
                ) : null}
              </div>
              {t.status === "active" ? (
                <button
                  type="button"
                  className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted/40"
                  onClick={() => void deprecateTemplate(t.key)}
                >
                  Deprecate
                </button>
              ) : (
                <span className="text-xs text-muted-foreground">deprecated</span>
              )}
            </li>
          ))
        )}
      </ul>
      <form onSubmit={onCreate} className="space-y-3 border-t border-border pt-4">
        <p className="text-sm font-medium">Add template</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            className={fieldClass}
            placeholder="key (optional)"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
          <input
            className={fieldClass}
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>
        <input
          className={fieldClass}
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <button
          type="submit"
          disabled={pending}
          className="btn-primary disabled:opacity-50"
        >
          Add
        </button>
      </form>
    </div>
  );
}