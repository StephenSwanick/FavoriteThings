export const instant = false;

import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { AppHeader } from "@/components/app-header";

export default function SignUpPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <AppHeader showAuth={false} />
      <main className="app-container flex flex-1 items-center justify-center py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">Loading…</p>
          }
        >
          <SignUp />
        </Suspense>
      </main>
    </div>
  );
}