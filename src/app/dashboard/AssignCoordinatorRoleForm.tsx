"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { SerializedSchoolCoordinator } from "@/lib/parse-school-coordinator-input";
import { fieldClass } from "./dashboard-ui";

type SchoolOption = { id: string; name: string; slug: string };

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

/** Grant `coordinator` on users.schoolAccess (FT Admin, School Admin, or Coordinator). */
export function AssignCoordinatorRoleForm({
  schools,
  schoolIdOptional = false,
  requireRosterEntry = false,
  onAssigned,
}: {
  schools: SchoolOption[];
  schoolIdOptional?: boolean;
  /** School roles: pick from Grade coordinators list (no global user DB). */
  requireRosterEntry?: boolean;
  onAssigned?: () => void;
}) {
  const [schoolId, setSchoolId] = useState("");
  const [email, setEmail] = useState("");
  const [entryId, setEntryId] = useState("");
  const [roster, setRoster] = useState<SerializedSchoolCoordinator[]>([]);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [pending, setPending] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!schoolId && schools.length > 0) setSchoolId(schools[0].id);
  }, [schools, schoolId]);

  const effectiveSchoolId = schoolIdOptional ? schools[0]?.id : schoolId;

  const loadRoster = useCallback(async () => {
    if (!requireRosterEntry || !effectiveSchoolId) return;
    const q = new URLSearchParams({ schoolId: effectiveSchoolId });
    const res = await fetch(`/api/school/school-coordinators?${q}`);
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Could not load coordinator list");
      return;
    }
    const data = (await res.json()) as { entries: SerializedSchoolCoordinator[] };
    setRoster(data.entries.filter((e) => e.status === "active"));
    setError(undefined);
  }, [requireRosterEntry, effectiveSchoolId]);

  useEffect(() => {
    void loadRoster();
  }, [loadRoster]);

  async function onAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveSchoolId) return;

    setPending(true);
    setError(undefined);
    setMessage(undefined);

    const body: Record<string, string> = { schoolId: effectiveSchoolId };
    if (requireRosterEntry) {
      if (!entryId) {
        setPending(false);
        setError("Select a coordinator from the list");
        return;
      }
      body.coordinatorEntryId = entryId;
    } else {
      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail) {
        setPending(false);
        return;
      }
      body.email = trimmedEmail;
    }

    const res = await fetch("/api/users/coordinator", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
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
    const target =
      requireRosterEntry && entryId
        ? (roster.find((r) => r.id === entryId)?.workEmail ?? "coordinator")
        : email.trim().toLowerCase();
    const dbNote = data.database ? ` Saved to ${data.database}.users` : "";
    const schoolNote = data.school?.name ? ` at ${data.school.name}.` : ".";
    setMessage(`Coordinator login granted for ${target}${schoolNote}${dbNote}`);
    setEmail("");
    setEntryId("");
    await loadRoster();
    onAssigned?.();
    router.refresh();
  }

  const showSchoolPicker = !schoolIdOptional && schools.length > 1;
  const rosterChoices = roster.filter((e) => e.linkStatus !== "linked");

  return (
    <form onSubmit={onAssign} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {requireRosterEntry
          ? "Choose someone already on this school's Grade coordinators list. If they have not signed in yet, grant will mark them invited until their first login."
          : "FT Admin: enter email directly (optional bypass of school list)."}
      </p>
      {schools.length === 0 ? (
        <p className="text-sm text-muted-foreground">No school in scope.</p>
      ) : (
        <>
          {showSchoolPicker ? (
            <div className="space-y-2">
              <label htmlFor="assign-coord-school" className="text-sm font-medium">
                School
              </label>
              <select
                id="assign-coord-school"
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
          ) : schools.length === 1 ? (
            <p className="text-sm font-medium">{schools[0].name}</p>
          ) : null}

          {requireRosterEntry ? (
            <div className="space-y-2">
              <label htmlFor="assign-coord-entry" className="text-sm font-medium">
                Coordinator on school list
              </label>
              {roster.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No coordinators on the list yet — use Add coordinator above first.
                </p>
              ) : rosterChoices.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Everyone on the list is already linked. Add a new row or edit an
                  unlinked entry.
                </p>
              ) : (
                <select
                  id="assign-coord-entry"
                  className={fieldClass}
                  value={entryId}
                  onChange={(e) => setEntryId(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    Select…
                  </option>
                  {rosterChoices.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.firstName} {e.lastName} · {e.workEmail}
                      {e.gradeCatalogKeys.length
                        ? ` · ${e.gradeCatalogKeys.join(", ")}`
                        : ""}
                      {e.linkStatus === "invited" ? " · invited" : ""}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <label htmlFor="assign-coord-email" className="text-sm font-medium">
                Email
              </label>
              <input
                id="assign-coord-email"
                type="email"
                autoComplete="email"
                className={fieldClass}
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={
              pending ||
              !effectiveSchoolId ||
              (requireRosterEntry
                ? !entryId || rosterChoices.length === 0
                : !email.trim())
            }
          >
            {pending ? "Assigning…" : "Grant coordinator login"}
          </button>
        </>
      )}
      <Message error={error} message={message} />
    </form>
  );
}