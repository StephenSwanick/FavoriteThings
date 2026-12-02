"use client";

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";

export type AppHeaderAccessProps = {
  accessLines?: string[];
  accessEmptyHint?: string;
  accessWarning?: string;
};

type AppHeaderProps = {
  showAuth?: boolean;
} & AppHeaderAccessProps;

function HeaderAccessInfo({
  accessLines,
  accessEmptyHint,
  accessWarning,
}: AppHeaderAccessProps) {
  const hasLines = (accessLines?.length ?? 0) > 0;
  if (!hasLines && !accessEmptyHint && !accessWarning) return null;

  const titleText = hasLines
    ? accessLines!.join("\n")
    : (accessEmptyHint ?? "");

  return (
    <div className="group/access relative">
      <button
        type="button"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-xs font-semibold text-muted-foreground hover:bg-muted/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Your assigned roles"
        title={titleText}
      >
        i
      </button>
      <div
        className="pointer-events-none absolute right-0 top-full z-20 mt-1.5 w-[min(18rem,calc(100vw-2rem))] rounded-lg border border-border bg-card p-3 text-xs leading-relaxed text-foreground shadow-md opacity-0 transition-opacity group-hover/access:opacity-100 group-focus-within/access:opacity-100"
        role="tooltip"
      >
        {hasLines ? (
          <ul className="list-inside list-disc space-y-0.5 text-muted-foreground">
            {accessLines!.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : accessEmptyHint ? (
          <p className="text-muted-foreground">{accessEmptyHint}</p>
        ) : null}
        {accessWarning ? (
          <p className="mt-2 text-amber-800">{accessWarning}</p>
        ) : null}
      </div>
    </div>
  );
}

export function AppHeader({
  showAuth = true,
  accessLines,
  accessEmptyHint,
  accessWarning,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-card/90 backdrop-blur-sm supports-[backdrop-filter]:bg-card/80">
      <div className="app-container flex h-14 items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="text-sm font-semibold tracking-tight text-foreground"
        >
          Favorite Things
        </Link>
        <div className="flex items-center gap-2">
          <HeaderAccessInfo
            accessLines={accessLines}
            accessEmptyHint={accessEmptyHint}
            accessWarning={accessWarning}
          />
          {showAuth ? (
            <UserButton
              appearance={{
                elements: { avatarBox: "h-8 w-8" },
              }}
            />
          ) : null}
        </div>
      </div>
    </header>
  );
}