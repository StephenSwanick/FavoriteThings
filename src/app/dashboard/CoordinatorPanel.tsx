"use client";

import { AssignCoordinatorRoleForm } from "./AssignCoordinatorRoleForm";
import { CollapsibleSection } from "./CollapsibleSection";

export function CoordinatorPanel({
  schools,
}: {
  schools: { id: string; name: string; slug: string }[];
}) {
  return (
    <div className="space-y-4">
      <CollapsibleSection title="Grade coordinator">
        <p className="text-sm leading-snug text-muted-foreground">
          Treat checklists, delivery boards, and grade-scoped tools will live
          here. Your schools:
        </p>
        {schools.length === 0 ? (
          <p className="text-sm text-muted-foreground">No schools assigned.</p>
        ) : (
          <ul className="list-inside list-disc text-sm text-foreground">
            {schools.map((s) => (
              <li key={s.id}>
                {s.name}{" "}
                <span className="text-muted-foreground">({s.slug})</span>
              </li>
            ))}
          </ul>
        )}
      </CollapsibleSection>
      <CollapsibleSection title="Invite a coordinator">
        <AssignCoordinatorRoleForm
          schools={schools}
          schoolIdOptional={schools.length === 1}
          requireRosterEntry
        />
      </CollapsibleSection>
    </div>
  );
}