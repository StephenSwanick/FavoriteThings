"use client";

import { useState } from "react";
import {
  CoordinatorTasksPanel,
  type PendingTaskSelection,
} from "./CoordinatorTasksPanel";
import { CoordinatorStaffRosterPanel } from "./CoordinatorStaffRosterPanel";
import { CollapsibleSection } from "./CollapsibleSection";

export function CoordinatorPanel({
  schools,
}: {
  schools: { id: string; name: string; slug: string }[];
}) {
  const [pendingSelection, setPendingSelection] =
    useState<PendingTaskSelection | null>(null);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);

  return (
    <div className="space-y-4">
      {schools.length > 1 ? (
        <CollapsibleSection title="Your schools">
          <ul className="list-inside list-disc text-sm text-foreground">
            {schools.map((s) => (
              <li key={s.id}>
                {s.name}{" "}
                <span className="text-muted-foreground">({s.slug})</span>
              </li>
            ))}
          </ul>
        </CollapsibleSection>
      ) : null}

      <CoordinatorStaffRosterPanel
        schools={schools}
        onCreateTask={(payload) => {
          setPendingSelection(payload);
          setCreateTaskOpen(true);
        }}
      />

      <CoordinatorTasksPanel
        schools={schools}
        pendingSelection={pendingSelection}
        onClearPending={() => setPendingSelection(null)}
        createSectionOpen={createTaskOpen}
        onCreateSectionOpenChange={setCreateTaskOpen}
      />
    </div>
  );
}