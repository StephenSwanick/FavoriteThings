"use client";

import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage, fieldClass, readApiJson } from "./dashboard-ui";

type TaskTemplate = { key: string; title: string; description?: string };

type PreviewTask = {
  title: string;
  month: number;
  staffCount: number;
  staffPreview: string[];
};

type PreviewPlan = {
  templateTitle: string;
  tasks: PreviewTask[];
  skippedNoBirthMonth: number;
  skippedByFilter: number;
};

const btnSecondaryClass =
  "rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted/40 disabled:opacity-50";

export function CoordinatorBulkTasksModal({
  schoolId,
  schoolName,
  open,
  onClose,
  onCreated,
}: {
  schoolId: string;
  schoolName?: string;
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [templateKey, setTemplateKey] = useState("birthday_treat");
  const [preview, setPreview] = useState<PreviewPlan | null>(null);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) return;
    void (async () => {
      const res = await fetch(
        `/api/school/task-templates?schoolId=${encodeURIComponent(schoolId)}`,
      );
      if (res.ok) {
        const data = await readApiJson<{ templates: TaskTemplate[] }>(res);
        const list = data?.templates ?? [];
        setTemplates(list);
        if (list.some((t) => t.key === "birthday_treat")) {
          setTemplateKey("birthday_treat");
        } else if (list[0]) {
          setTemplateKey(list[0].key);
        }
      }
    })();
  }, [open, schoolId]);

  const loadPreview = useCallback(async () => {
    if (!schoolId) return;
    setLoading(true);
    setError(undefined);
    const res = await fetch(
      `/api/school/school-tasks/bulk?schoolId=${encodeURIComponent(schoolId)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dryRun: true,
          splitBy: "birth_month",
          templateKey,
          filter: {},
        }),
      },
    );
    const data = await readApiJson<{
      plan?: {
        templateTitle: string;
        tasks: PreviewTask[];
        skippedNoBirthMonth: number;
        skippedByFilter: number;
      };
      error?: string;
    }>(res);
    setLoading(false);
    if (!res.ok) {
      setPreview(null);
      setError(apiErrorMessage(res, data, "Could not build preview"));
      return;
    }
    const plan = data?.plan;
    if (!plan) {
      setPreview(null);
      setError("Empty preview");
      return;
    }
    setPreview({
      templateTitle: plan.templateTitle,
      tasks: plan.tasks,
      skippedNoBirthMonth: plan.skippedNoBirthMonth,
      skippedByFilter: plan.skippedByFilter,
    });
  }, [schoolId, templateKey]);

  useEffect(() => {
    if (open && templateKey) void loadPreview();
  }, [open, templateKey, loadPreview]);

  async function onCreate() {
    setCreating(true);
    setError(undefined);
    const res = await fetch(
      `/api/school/school-tasks/bulk?schoolId=${encodeURIComponent(schoolId)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          splitBy: "birth_month",
          templateKey,
          filter: {},
        }),
      },
    );
    const data = await readApiJson<{ createdCount?: number; error?: string }>(
      res,
    );
    setCreating(false);
    if (!res.ok) {
      setError(apiErrorMessage(res, data, "Bulk create failed"));
      return;
    }
    onCreated();
    onClose();
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal
      aria-labelledby="bulk-tasks-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-border bg-card p-4 shadow-lg">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="bulk-tasks-title" className="text-base font-semibold">
              Bulk create tasks
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              One task per birth month
              {schoolName ? ` · ${schoolName}` : ""}
            </p>
          </div>
          <button
            type="button"
            className={btnSecondaryClass}
            onClick={onClose}
            aria-label="Close"
          >
            Close
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <div className="space-y-1">
            <label htmlFor="bulk-template" className="font-medium">
              Task type
            </label>
            <select
              id="bulk-template"
              className={fieldClass}
              value={templateKey}
              onChange={(e) => setTemplateKey(e.target.value)}
            >
              {templates.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.title}
                </option>
              ))}
              {templates.length === 0 ? (
                <option value="birthday_treat">Birthday Treat</option>
              ) : null}
            </select>
          </div>

          <p className="text-muted-foreground">
            Includes all active staff in your coordinator scope. Months with no
            matching staff are omitted. Anyone missing a birth month (1–12) is
            skipped and listed below.
          </p>

          {error ? <p className="text-red-700">{error}</p> : null}

          {loading ? (
            <p className="text-muted-foreground">Loading preview…</p>
          ) : preview ? (
            <div className="space-y-2">
              <p className="font-medium">
                Will create {preview.tasks.length} task
                {preview.tasks.length === 1 ? "" : "s"}
              </p>
              <ul className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                {preview.tasks.map((t) => (
                  <li key={t.month} className="px-3 py-2">
                    <p className="font-medium">{t.title}</p>
                    <p className="text-muted-foreground">
                      {t.staffCount} staff · {t.staffPreview.join(", ")}
                    </p>
                  </li>
                ))}
              </ul>
              {preview.skippedNoBirthMonth > 0 ? (
                <p className="text-xs text-muted-foreground">
                  {preview.skippedNoBirthMonth} skipped (no birth month)
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
          <button
            type="button"
            className="btn-primary !w-auto disabled:opacity-50"
            disabled={creating || loading || !preview?.tasks.length}
            onClick={() => void onCreate()}
          >
            {creating
              ? "Creating…"
              : `Create ${preview?.tasks.length ?? 0} tasks`}
          </button>
          <button
            type="button"
            className={btnSecondaryClass}
            onClick={() => void loadPreview()}
            disabled={loading}
          >
            Refresh preview
          </button>
        </div>
      </div>
    </div>
  );
}