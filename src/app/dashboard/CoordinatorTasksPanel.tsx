"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SerializedSchoolTask } from "@/lib/school-task-types";
import { CoordinatorBulkTasksModal } from "./CoordinatorBulkTasksModal";
import { CollapsibleSection } from "./CollapsibleSection";
import { apiErrorMessage, fieldClass, readApiJson } from "./dashboard-ui";

type SchoolOption = { id: string; name: string; slug: string };

type TaskTemplate = { key: string; title: string; description?: string };

type InviteOption = {
  clerkUserId: string;
  name: string;
  workEmail: string;
};

export type PendingTaskSelection = {
  schoolId: string;
  rosterEntryIds: string[];
};

const btnSecondaryClass =
  "rounded-md border border-border bg-card px-2 py-1 text-xs font-medium text-foreground hover:bg-muted/40 disabled:opacity-50";

export function CoordinatorTasksPanel({
  schools,
  pendingSelection,
  onClearPending,
  createSectionOpen,
  onCreateSectionOpenChange,
}: {
  schools: SchoolOption[];
  pendingSelection: PendingTaskSelection | null;
  onClearPending: () => void;
  createSectionOpen?: boolean;
  onCreateSectionOpenChange?: (open: boolean) => void;
}) {
  const [schoolId, setSchoolId] = useState("");
  const [tasks, setTasks] = useState<SerializedSchoolTask[]>([]);
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [inviteOptions, setInviteOptions] = useState<InviteOption[]>([]);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [pending, setPending] = useState(false);

  const [templateKey, setTemplateKey] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [useCustom, setUseCustom] = useState(false);
  const [inviteIds, setInviteIds] = useState<Set<string>>(() => new Set());
  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  useEffect(() => {
    if (!schoolId && schools.length > 0) setSchoolId(schools[0].id);
  }, [schools, schoolId]);

  useEffect(() => {
    if (pendingSelection?.schoolId) {
      setSchoolId(pendingSelection.schoolId);
      onCreateSectionOpenChange?.(true);
    }
  }, [pendingSelection, onCreateSectionOpenChange]);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const [tasksRes, tmplRes] = await Promise.all([
      fetch(
        `/api/school/school-tasks?schoolId=${encodeURIComponent(schoolId)}`,
      ),
      fetch(
        `/api/school/task-templates?schoolId=${encodeURIComponent(schoolId)}`,
      ),
    ]);
    const tasksData = await readApiJson<{
      tasks?: SerializedSchoolTask[];
      inviteOptions?: InviteOption[];
      error?: string;
    }>(tasksRes);
    if (!tasksRes.ok) {
      setError(apiErrorMessage(tasksRes, tasksData, "Could not load tasks"));
      return;
    }
    setTasks(tasksData?.tasks ?? []);
    setInviteOptions(tasksData?.inviteOptions ?? []);

    if (tmplRes.ok) {
      const tmplData = await readApiJson<{ templates: TaskTemplate[] }>(tmplRes);
      if (tmplData?.templates) setTemplates(tmplData.templates);
    }
    setError(undefined);
  }, [schoolId]);

  useEffect(() => {
    if (!templateKey && templates[0]) {
      setTemplateKey(templates[0].key);
    }
  }, [templates, templateKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const active = useMemo(
    () => tasks.filter((t) => t.status === "active"),
    [tasks],
  );
  const complete = useMemo(
    () => tasks.filter((t) => t.status === "complete"),
    [tasks],
  );

  const selectionCount = pendingSelection?.rosterEntryIds.length ?? 0;

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingSelection || pendingSelection.rosterEntryIds.length === 0) {
      setError("Select staff on the roster first.");
      return;
    }
    setPending(true);
    setError(undefined);
    setMessage(undefined);
    const res = await fetch(
      `/api/school/school-tasks?schoolId=${encodeURIComponent(schoolId)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rosterEntryIds: pendingSelection.rosterEntryIds,
          templateKey: useCustom ? undefined : templateKey,
          customTitle: useCustom ? customTitle : undefined,
          memberClerkUserIds: [...inviteIds],
        }),
      },
    );
    const data = await readApiJson<{ error?: string }>(res);
    if (!res.ok) {
      setError(apiErrorMessage(res, data, "Create failed"));
      setPending(false);
      return;
    }
    setMessage("Task created");
    setInviteIds(new Set());
    onClearPending();
    setPending(false);
    await load();
  }

  async function toggleSubtask(taskId: string, subtaskId: string, done: boolean) {
    setError(undefined);
    const res = await fetch(
      `/api/school/school-tasks/${encodeURIComponent(taskId)}?schoolId=${encodeURIComponent(schoolId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subtaskId, done }),
      },
    );
    if (!res.ok) {
      const data = await readApiJson<{ error?: string }>(res);
      setError(apiErrorMessage(res, data, "Update failed"));
      return;
    }
    await load();
  }

  async function archiveTask(taskId: string) {
    if (!confirm("Archive this task?")) return;
    const res = await fetch(
      `/api/school/school-tasks/${encodeURIComponent(taskId)}?schoolId=${encodeURIComponent(schoolId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archive: true }),
      },
    );
    if (!res.ok) {
      const data = await readApiJson<{ error?: string }>(res);
      setError(apiErrorMessage(res, data, "Archive failed"));
      return;
    }
    await load();
  }

  async function deleteTask(taskId: string) {
    if (!confirm("Delete this task permanently?")) return;
    const res = await fetch(
      `/api/school/school-tasks/${encodeURIComponent(taskId)}?schoolId=${encodeURIComponent(schoolId)}`,
      {
        method: "DELETE",
      },
    );
    if (!res.ok) {
      const data = await readApiJson<{ error?: string }>(res);
      setError(apiErrorMessage(res, data, "Delete failed"));
      return;
    }
    await load();
  }

  async function saveMembers(taskId: string, memberClerkUserIds: string[]) {
    const res = await fetch(
      `/api/school/school-tasks/${encodeURIComponent(taskId)}?schoolId=${encodeURIComponent(schoolId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberClerkUserIds }),
      },
    );
    if (!res.ok) {
      const data = await readApiJson<{ error?: string }>(res);
      setError(apiErrorMessage(res, data, "Could not update members"));
      return;
    }
    await load();
  }

  function TaskCard({ task }: { task: SerializedSchoolTask }) {
    const [memberDraft, setMemberDraft] = useState<Set<string>>(
      () => new Set(task.memberClerkUserIds),
    );

    useEffect(() => {
      setMemberDraft(new Set(task.memberClerkUserIds));
    }, [task.memberClerkUserIds]);

    const membersChanged =
      task.memberClerkUserIds.length !== memberDraft.size ||
      task.memberClerkUserIds.some((id) => !memberDraft.has(id));

    return (
      <li className="space-y-3 rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="font-medium">{task.title}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={btnSecondaryClass}
              onClick={() => void archiveTask(task.id)}
            >
              Archive
            </button>
            <button
              type="button"
              className={btnSecondaryClass}
              onClick={() => void deleteTask(task.id)}
            >
              Delete
            </button>
          </div>
        </div>
        <ul className="space-y-2 text-sm">
          {task.subtasks.map((s) => (
            <li key={s.id} className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={s.done}
                onChange={(e) =>
                  void toggleSubtask(task.id, s.id, e.target.checked)
                }
              />
              <span>{s.label || s.rosterEntryId}</span>
            </li>
          ))}
        </ul>
        {inviteOptions.length > 0 ? (
          <fieldset className="space-y-2 border-t border-border pt-2 text-sm">
            <legend className="font-medium">Coordinators on this task</legend>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {inviteOptions.map((opt) => (
                <label
                  key={opt.clerkUserId}
                  className="flex cursor-pointer items-center gap-1.5"
                >
                  <input
                    type="checkbox"
                    checked={memberDraft.has(opt.clerkUserId)}
                    onChange={(e) => {
                      setMemberDraft((prev) => {
                        const next = new Set(prev);
                        if (e.target.checked) next.add(opt.clerkUserId);
                        else next.delete(opt.clerkUserId);
                        return next;
                      });
                    }}
                  />
                  {opt.name}
                </label>
              ))}
            </div>
            <label className="flex cursor-pointer items-center gap-1.5 text-muted-foreground">
              <input
                type="checkbox"
                checked={memberDraft.has(task.createdByClerkUserId)}
                disabled
              />
              Creator (always on task)
            </label>
            {membersChanged ? (
              <button
                type="button"
                className={btnSecondaryClass}
                onClick={() =>
                  void saveMembers(task.id, [
                    task.createdByClerkUserId,
                    ...[...memberDraft].filter(
                      (id) => id !== task.createdByClerkUserId,
                    ),
                  ])
                }
              >
                Save members
              </button>
            ) : null}
          </fieldset>
        ) : null}
      </li>
    );
  }

  const schoolName = schools.find((s) => s.id === schoolId)?.name;

  const schoolPicker =
    schools.length > 1 ? (
      <div className="space-y-2">
        <label htmlFor="coord-tasks-school" className="text-sm font-medium">
          School
        </label>
        <select
          id="coord-tasks-school"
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
    ) : null;

  return (
    <>
      <div className="space-y-4">
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <CollapsibleSection
          title="Create bulk task"
          open={createSectionOpen}
          onOpenChange={onCreateSectionOpenChange}
        >
          {schoolPicker}
          {schoolId ? (
            <button
              type="button"
              className="btn-primary !w-auto"
              onClick={() => setBulkModalOpen(true)}
            >
              Bulk create (by birth month)
            </button>
          ) : null}
          {message ? (
            <p className="text-muted-foreground" role="status">
              {message}
            </p>
          ) : null}

          {pendingSelection && selectionCount > 0 ? (
            <form
              onSubmit={onCreate}
              className="space-y-3 rounded-lg border border-dashed border-border p-3"
            >
              <p className="font-medium">
                New task · {selectionCount} staff selected
              </p>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={useCustom}
                  onChange={(e) => setUseCustom(e.target.checked)}
                />
                Custom title
              </label>
              {useCustom ? (
                <input
                  className={fieldClass}
                  placeholder="Task title"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  required
                />
              ) : (
                <select
                  className={fieldClass}
                  value={templateKey}
                  onChange={(e) => setTemplateKey(e.target.value)}
                >
                  {templates.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.title}
                    </option>
                  ))}
                </select>
              )}
              {inviteOptions.length > 0 ? (
                <fieldset className="space-y-1">
                  <legend className="font-medium">Invite coordinators</legend>
                  {inviteOptions.map((opt) => (
                    <label
                      key={opt.clerkUserId}
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <input
                        type="checkbox"
                        checked={inviteIds.has(opt.clerkUserId)}
                        onChange={(e) => {
                          setInviteIds((prev) => {
                            const next = new Set(prev);
                            if (e.target.checked) next.add(opt.clerkUserId);
                            else next.delete(opt.clerkUserId);
                            return next;
                          });
                        }}
                      />
                      {opt.name}
                    </label>
                  ))}
                </fieldset>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={pending || selectionCount === 0}
                  className="btn-primary !w-auto disabled:opacity-50"
                >
                  Create task
                </button>
                <button
                  type="button"
                  className={btnSecondaryClass}
                  onClick={() => onClearPending()}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : null}
        </CollapsibleSection>

        <CollapsibleSection title={`Tasks — In progress (${active.length})`}>
          {active.length === 0 ? (
            <p className="text-muted-foreground">None</p>
          ) : (
            <ul className="space-y-2">
              {active.map((t) => (
                <TaskCard key={t.id} task={t} />
              ))}
            </ul>
          )}
        </CollapsibleSection>

        <CollapsibleSection title={`Tasks — Completed (${complete.length})`}>
          {complete.length === 0 ? (
            <p className="text-muted-foreground">None</p>
          ) : (
            <ul className="space-y-2">
              {complete.map((t) => (
                <TaskCard key={t.id} task={t} />
              ))}
            </ul>
          )}
        </CollapsibleSection>
      </div>

    <CoordinatorBulkTasksModal
      schoolId={schoolId}
      schoolName={schoolName}
      open={bulkModalOpen}
      onClose={() => setBulkModalOpen(false)}
      onCreated={() => {
        setBulkModalOpen(false);
        setMessage("Bulk tasks created");
        void load();
      }}
    />
    </>
  );
}