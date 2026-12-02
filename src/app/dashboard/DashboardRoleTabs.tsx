"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FtAdminFavoriteFieldsPanel } from "./FtAdminFavoriteFieldsPanel";
import { FtAdminGradeLevelsPanel } from "./FtAdminGradeLevelsPanel";
import { FtAdminTaskTemplatesPanel } from "./FtAdminTaskTemplatesPanel";
import { SchoolAdminTasksPanel } from "./SchoolAdminTasksPanel";
import { SchoolAdminFavoritesTemplatePanel } from "./SchoolAdminFavoritesTemplatePanel";
import { SchoolAdminGradesTemplatePanel } from "./SchoolAdminGradesTemplatePanel";
import { AssignCoordinatorRoleForm } from "./AssignCoordinatorRoleForm";
import { CoordinatorPanel } from "./CoordinatorPanel";
import { SchoolAdminCoordinatorsPanel } from "./SchoolAdminCoordinatorsPanel";
import { SchoolAdminSchoolRosterPanel } from "./SchoolAdminSchoolRosterPanel";
import { CollapsibleSection } from "./CollapsibleSection";
import { fieldClass } from "./dashboard-ui";

type SchoolRow = {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  status: string;
};

type UserRow = {
  id: string;
  email: string;
  name: string;
  accessSummary: string[];
  schoolAccess: {
    schoolId: string;
    roles: Record<string, boolean>;
    status: string;
  }[];
};

const tabActiveClass =
  "shrink-0 rounded-full border border-accent bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground";

const tabIdleClass =
  "shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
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

function FtAdminAssignSchoolAdmin({
  schools,
  onAssigned,
}: {
  schools: SchoolRow[];
  onAssigned: () => void;
}) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [schoolId, setSchoolId] = useState("");
  const [userId, setUserId] = useState("");
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [pending, setPending] = useState(false);
  const router = useRouter();

  const loadUsers = useCallback(async () => {
    const res = await fetch("/api/users");
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Could not load users");
      return;
    }
    const data = (await res.json()) as { users: UserRow[] };
    setUsers(data.users);
    setError(undefined);
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (!schoolId && schools.length > 0) {
      setSchoolId(schools[0].id);
    }
  }, [schools, schoolId]);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === userId),
    [users, userId],
  );

  async function onAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUser || !schoolId) return;
    setPending(true);
    setError(undefined);
    setMessage(undefined);
    const res = await fetch("/api/users/school-admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: selectedUser.email, schoolId }),
    });
    const data = (await res.json()) as {
      error?: string;
      database?: string;
      school?: { name: string };
    };
    setPending(false);
    if (!res.ok) {
      setError(data.error ?? "Assign failed");
      return;
    }
    const dbNote = data.database ? ` Saved to ${data.database}.users` : "";
    const schoolNote = data.school?.name ? ` at ${data.school.name}.` : ".";
    setMessage(
      `School Admin assigned to ${selectedUser.email}${schoolNote}${dbNote} Refresh the page (or switch tabs) to see the School Admin pill.`,
    );
    await loadUsers();
    onAssigned();
    router.refresh();
  }

  return (
    <form onSubmit={onAssign} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        User must have signed in at least once. Role is stored on their account
        for the selected school.
      </p>
      {schools.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Create a school first, then assign an admin.
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <label htmlFor="assign-school" className="text-sm font-medium">
              School
            </label>
            <select
              id="assign-school"
              className={fieldClass}
              value={schoolId}
              onChange={(e) => setSchoolId(e.target.value)}
              required
            >
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="assign-user" className="text-sm font-medium">
              User
            </label>
            <select
              id="assign-user"
              className={fieldClass}
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              required
            >
              <option value="" disabled>
                Select a user…
              </option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.email}
                  {u.name ? ` (${u.name})` : ""}
                  {u.accessSummary.length > 0
                    ? ` — ${u.accessSummary.join("; ")}`
                    : " — no school roles"}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="btn-primary"
            disabled={pending || !userId || !schoolId}
          >
            {pending ? "Assigning…" : "Assign School Admin"}
          </button>
        </>
      )}
      <Message error={error} message={message} />
    </form>
  );
}

function FtAdminSchoolsPanel() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [timezone, setTimezone] = useState("America/New_York");
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [database, setDatabase] = useState<string>("");
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [refreshKey, setRefreshKey] = useState(0);

  const loadSchools = useCallback(async () => {
    const res = await fetch("/api/schools");
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Could not load schools");
      return;
    }
    const data = (await res.json()) as {
      schools: SchoolRow[];
      database: string;
    };
    setSchools(data.schools);
    setDatabase(data.database);
    setError(undefined);
  }, []);

  useEffect(() => {
    void loadSchools();
  }, [loadSchools, refreshKey]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    setMessage(undefined);
    const res = await fetch("/api/schools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, slug, timezone }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Create failed");
      return;
    }
    setMessage("School created");
    setName("");
    setSlug("");
    await loadSchools();
    setRefreshKey((k) => k + 1);
  }

  async function onDelete(id: string, schoolName: string) {
    if (!confirm(`Delete school “${schoolName}”?`)) return;
    setError(undefined);
    setMessage(undefined);
    const res = await fetch(`/api/schools/${id}`, { method: "DELETE" });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Delete failed");
      return;
    }
    setMessage("School deleted");
    await loadSchools();
    setRefreshKey((k) => k + 1);
  }

  return (
    <div className="space-y-6">
      {database ? (
        <p className="text-sm text-muted-foreground">
          Mongo database:{" "}
          <span className="font-medium text-foreground">{database}</span>
          {" "}
          · collections <span className="font-medium">admin</span> (roles, favoriteFields, gradeLevels, taskTemplates),{" "}
          <span className="font-medium">schools</span> (incl.{" "}
          <span className="font-medium">schoolRoster</span>),{" "}
          <span className="font-medium">users</span>
        </p>
      ) : null}
      <CollapsibleSection title="Favorite field catalog">
        <FtAdminFavoriteFieldsPanel />
      </CollapsibleSection>
      <CollapsibleSection title="Grade level catalog">
        <FtAdminGradeLevelsPanel />
      </CollapsibleSection>
      <CollapsibleSection title="Task templates">
        <FtAdminTaskTemplatesPanel />
      </CollapsibleSection>
      <CollapsibleSection title="Assign School Admin">
        <FtAdminAssignSchoolAdmin
          schools={schools}
          onAssigned={() => setRefreshKey((k) => k + 1)}
        />
      </CollapsibleSection>
      <CollapsibleSection title="Assign Coordinator">
        <AssignCoordinatorRoleForm
          schools={schools}
          onAssigned={() => setRefreshKey((k) => k + 1)}
        />
      </CollapsibleSection>
      <CollapsibleSection title="Create school">
        <form onSubmit={onCreate} className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="school-name" className="text-sm font-medium">
            Name
          </label>
          <input
            id="school-name"
            className={fieldClass}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slug || slug === slugify(name)) {
                setSlug(slugify(e.target.value));
              }
            }}
            required
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="school-slug" className="text-sm font-medium">
            Slug
          </label>
          <input
            id="school-slug"
            className={fieldClass}
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            required
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="school-tz" className="text-sm font-medium">
            Timezone
          </label>
          <input
            id="school-tz"
            className={fieldClass}
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary">
          Add school
        </button>
        <Message error={error} message={message} />
        </form>
      </CollapsibleSection>
      <CollapsibleSection title="Schools">
        <ul className="divide-y divide-border rounded-lg border border-border bg-muted/30 text-sm">
          {schools.length === 0 ? (
            <li className="p-4 text-muted-foreground">No schools yet</li>
          ) : (
            schools.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="font-medium">{s.name}</p>
                  <p className="text-muted-foreground">
                    {s.slug} · {s.timezone}
                  </p>
                </div>
                <button
                  type="button"
                  className="shrink-0 text-sm font-medium text-red-700 underline-offset-2 hover:underline"
                  onClick={() => void onDelete(s.id, s.name)}
                >
                  Delete
                </button>
              </li>
            ))
          )}
        </ul>
      </CollapsibleSection>
    </div>
  );
}

function SchoolAdminPanel({
  schools,
}: {
  schools: { id: string; name: string; slug: string }[];
}) {
  if (schools.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No school assigned. Ask an FT Admin to grant School Admin access.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {schools.length > 1 ? (
        <CollapsibleSection title="Your schools">
          <ul className="space-y-1">
            {schools.map((s) => (
              <li key={s.id} className="font-medium">
                {s.name}{" "}
                <span className="font-normal text-muted-foreground">
                  ({s.slug})
                </span>
              </li>
            ))}
          </ul>
        </CollapsibleSection>
      ) : null}
      <CollapsibleSection title="School staff roster">
        <SchoolAdminSchoolRosterPanel schools={schools} />
      </CollapsibleSection>
      <CollapsibleSection title="Grade coordinators">
        <SchoolAdminCoordinatorsPanel schools={schools} />
      </CollapsibleSection>
      <CollapsibleSection title="Favorites template">
        <SchoolAdminFavoritesTemplatePanel schools={schools} />
      </CollapsibleSection>
      <CollapsibleSection title="Grades template">
        <SchoolAdminGradesTemplatePanel schools={schools} />
      </CollapsibleSection>
      <CollapsibleSection title="Coordinator tasks" viewOnly>
        <SchoolAdminTasksPanel schools={schools} />
      </CollapsibleSection>
    </div>
  );
}

export type DashboardRoleTabsProps = {
  isFtAdmin: boolean;
  isSchoolAdmin: boolean;
  isCoordinator: boolean;
  schoolAdminSchools: { id: string; name: string; slug: string }[];
  coordinatorSchools: { id: string; name: string; slug: string }[];
  hasWorkspaceAccess: boolean;
};

type WorkspaceTab = "ft_admin" | "school_admin" | "coordinator";

export function DashboardRoleTabs({
  isFtAdmin,
  isSchoolAdmin,
  isCoordinator,
  schoolAdminSchools,
  coordinatorSchools,
  hasWorkspaceAccess,
}: DashboardRoleTabsProps) {
  const tabs = useMemo(() => {
    const list: { id: WorkspaceTab; label: string }[] = [];
    if (isFtAdmin) list.push({ id: "ft_admin", label: "FT Admin" });
    if (isSchoolAdmin) list.push({ id: "school_admin", label: "School Admin" });
    if (isCoordinator) list.push({ id: "coordinator", label: "Coordinator" });
    return list;
  }, [isFtAdmin, isSchoolAdmin, isCoordinator]);

  const [active, setActive] = useState<WorkspaceTab>(
    tabs[0]?.id ?? "ft_admin",
  );

  useEffect(() => {
    if (tabs.length > 0 && !tabs.some((t) => t.id === active)) {
      setActive(tabs[0].id);
    }
  }, [tabs, active]);

  if (tabs.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-4 text-center text-sm shadow-sm">
        <p className="font-medium">No workspace yet</p>
        <p className="mt-2 text-muted-foreground">
          {hasWorkspaceAccess
            ? "Refresh the page after a role change if a tab is missing."
            : "FT Admin requires your email to match FT_ADMIN_EMAIL in .env.local. School roles are stored on users.schoolAccess after Assign School Admin."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <nav
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
        aria-label="Role tabs"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={tab.id === active ? tabActiveClass : tabIdleClass}
            onClick={() => setActive(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      {active === "ft_admin" && isFtAdmin ? <FtAdminSchoolsPanel /> : null}
      {active === "school_admin" && isSchoolAdmin ? (
        <SchoolAdminPanel schools={schoolAdminSchools} />
      ) : null}
      {active === "coordinator" && isCoordinator ? (
        <CoordinatorPanel schools={coordinatorSchools} />
      ) : null}
    </div>
  );
}