"use client";

import { useCallback, useEffect, useState } from "react";

type SchoolRow = {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  status: string;
};

const fieldClass =
  "w-full min-h-11 rounded-lg border border-border bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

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

function FtAdminSchoolsPanel() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [timezone, setTimezone] = useState("America/New_York");
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [database, setDatabase] = useState<string>("");
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();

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
  }, [loadSchools]);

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
  }

  return (
    <div className="space-y-6">
      {database ? (
        <p className="text-sm text-muted-foreground">
          Mongo database: <span className="font-medium text-foreground">{database}</span>
          .schools
        </p>
      ) : null}
      <form
        onSubmit={onCreate}
        className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-sm"
      >
        <h2 className="text-base font-semibold">Create school</h2>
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
      <div className="space-y-2">
        <h3 className="text-sm font-medium">Schools</h3>
        <ul className="divide-y divide-border rounded-lg border border-border bg-card text-sm">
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
      </div>
    </div>
  );
}

export type DashboardRoleTabsProps = {
  isFtAdmin: boolean;
};

export function DashboardRoleTabs({ isFtAdmin }: DashboardRoleTabsProps) {
  if (!isFtAdmin) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-center shadow-sm">
        <p className="text-base font-medium">No workspace yet</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Role tabs and school tools appear when access is assigned.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Role tabs">
        <span className="shrink-0 rounded-full border border-accent bg-accent px-4 py-2 text-sm font-medium text-accent-foreground">
          FT Admin
        </span>
      </nav>
      <FtAdminSchoolsPanel />
    </div>
  );
}