"use client";

import { useState } from "react";
import { dashboardSectionTitleClass } from "./dashboard-ui";

export function CollapsibleSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <section className="rounded-lg border border-border bg-card shadow-sm">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 p-3 text-left"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={dashboardSectionTitleClass}>{title}</span>
        <span
          className={`text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        >
          ▼
        </span>
      </button>
      {open ? (
        <div className="space-y-3 border-t border-border p-3 text-sm">
          {children}
        </div>
      ) : null}
    </section>
  );
}