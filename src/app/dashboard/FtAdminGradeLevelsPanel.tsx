"use client";

import { useCallback, useEffect, useState } from "react";
import { inlineKeyClass } from "./dashboard-ui";

type PlatformLevel = {
  key: string;
  label: string;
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

export function FtAdminGradeLevelsPanel() {
  const [levels, setLevels] = useState<PlatformLevel[]>([]);
  const [mongoHint, setMongoHint] = useState<string>("");
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/grade-levels");
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Could not load grade levels");
      return;
    }
    const data = (await res.json()) as {
      levels: PlatformLevel[];
      database?: string;
      collection?: string;
      documentId?: string;
    };
    setLevels(data.levels);
    if (data.database && data.collection && data.documentId) {
      setMongoHint(
        `Compass: database “${data.database}” → collection “${data.collection}” → document “${data.documentId}”. Schools enable keys on each doc in schools.gradesTemplate.`,
      );
    }
    setError(undefined);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      {mongoHint ? (
        <p className="text-sm text-muted-foreground">{mongoHint}</p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Platform grade levels (Pre-K through 12). Schools pick which apply and
          may add <span className={inlineKeyClass}>custom.*</span> groups (bus drivers,
          admin, etc.).
        </p>
      )}
      <ul className="divide-y divide-border rounded-lg border border-border bg-muted/20 text-sm leading-snug">
        {levels.length === 0 ? (
          <li className="p-4 text-muted-foreground">No levels loaded</li>
        ) : (
          levels.map((l) => (
            <li key={l.key} className="flex items-center justify-between p-4">
              <span>
                <span className="font-medium">{l.label}</span>{" "}
                <span className="text-muted-foreground">({l.key})</span>
              </span>
              {l.status === "deprecated" ? (
                <span className="text-muted-foreground">deprecated</span>
              ) : null}
            </li>
          ))
        )}
      </ul>
      <Message error={error} />
    </div>
  );
}