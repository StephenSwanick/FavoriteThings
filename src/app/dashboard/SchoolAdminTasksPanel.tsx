"use client";

import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage, fieldClass, readApiJson } from "./dashboard-ui";

type SchoolOption = { id: string; name: string; slug: string };

type SerializedSchoolTask = {
  id: string;
  title: string;
  status: string;
  memberClerkUserIds: string[];
  subtasks: { label: string; done: boolean }[];
  completedAt?: string;
};

export function SchoolAdminTasksPanel({
  schools,
}: {
  schools: SchoolOption[];
}) {
  const [schoolId, setSchoolId] = useState("");
  const [tasks, setTasks] = useState<SerializedSchoolTask[]>([]);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!schoolId && schools.length > 0) setSchoolId(schools[0].id);
  }, [schools, schoolId]);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const res = await fetch(
      `/api/school/school-tasks?view=school_admin&includeArchived=1&schoolId=${encodeURIComponent(schoolId)}`,
    );
    const data = await readApiJson<{
      tasks?: SerializedSchoolTask[];
      error?: string;
    }>(res);
    if (!res.ok) {
      setError(apiErrorMessage(res, data, "Could not load tasks"));
      return;
    }
    setTasks(data?.tasks ?? []);
    setError(undefined);
  }, [schoolId]);

  useEffect(() => {
    void load();
  }, [load]);

  const active = tasks.filter((t) => t.status === "active");
  const complete = tasks.filter((t) => t.status === "complete");
  const archived = tasks.filter((t) => t.status === "archived");

  function TaskBlock({ list, heading }: { list: SerializedSchoolTask[]; heading: string }) {
    if (list.length === 0) return null;
    return (
      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">{heading}</p>
        <ul className="divide-y divide-border rounded-lg border border-border-view-only bg-card/60 text-sm">
          {list.map((t) => (
            <li key={t.id} className="space-y-2 p-3">
              <p className="font-medium">{t.title}</p>
              <ul className="list-inside list-disc text-muted-foreground">
                {t.subtasks.map((s, i) => (
                  <li key={i}>
                    {s.label || "Staff"}{" "}
                    {s.done ? (
                      <span className="text-foreground">· done</span>
                    ) : null}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                {t.memberClerkUserIds.length} coordinator
                {t.memberClerkUserIds.length === 1 ? "" : "s"} on task
              </p>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        View only. To create or check off tasks, assign yourself the Coordinator
        role for this school.
      </p>

      {schools.length > 1 ? (
        <div className="space-y-2">
          <label htmlFor="sa-tasks-school" className="text-sm font-medium">
            School
          </label>
          <select
            id="sa-tasks-school"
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

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      {tasks.length === 0 && !error ? (
        <p className="text-sm text-muted-foreground">No coordinator tasks yet.</p>
      ) : (
        <div className="space-y-4">
          <TaskBlock list={active} heading="In progress" />
          <TaskBlock list={complete} heading="Completed" />
          <TaskBlock list={archived} heading="Archived" />
        </div>
      )}
    </div>
  );
}