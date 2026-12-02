"use client";

import { useEffect, useState } from "react";
import {
  dashboardCardSectionClass,
  dashboardSectionTitleClass,
  dashboardViewOnlySectionClass,
} from "./dashboard-ui";

export function CollapsibleSection({
  title,
  children,
  viewOnly = false,
  defaultOpen = false,
  open: openControlled,
  onOpenChange,
}: {
  title: string;
  children: React.ReactNode;
  viewOnly?: boolean;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [openInternal, setOpenInternal] = useState(defaultOpen);
  const open = openControlled ?? openInternal;

  useEffect(() => {
    if (openControlled === undefined) {
      setOpenInternal(defaultOpen);
    }
  }, [defaultOpen, openControlled]);

  function setOpen(next: boolean) {
    if (openControlled === undefined) setOpenInternal(next);
    onOpenChange?.(next);
  }

  const shellClass = viewOnly
    ? dashboardViewOnlySectionClass
    : dashboardCardSectionClass;

  return (
    <section className={shellClass}>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 p-3 text-left"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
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