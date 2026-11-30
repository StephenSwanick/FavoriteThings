"use client";

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";

type AppHeaderProps = {
  showAuth?: boolean;
};

export function AppHeader({ showAuth = true }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-card/90 backdrop-blur-sm supports-[backdrop-filter]:bg-card/80">
      <div className="app-container flex h-14 items-center justify-between">
        <Link
          href="/"
          className="text-base font-semibold tracking-tight text-foreground"
        >
          Favorite Things
        </Link>
        {showAuth ? (
          <UserButton
            appearance={{
              elements: { avatarBox: "h-9 w-9" },
            }}
          />
        ) : null}
      </div>
    </header>
  );
}