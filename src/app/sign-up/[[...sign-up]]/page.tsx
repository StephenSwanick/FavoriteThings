export const instant = false;

import { auth } from "@clerk/nextjs/server";
import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";

export default async function SignUpPage() {
  const { userId } = await auth();
  if (userId) redirect("/dashboard");

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <AppHeader showAuth={false} />
      <main className="app-container flex flex-1 items-center justify-center py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">Loading…</p>
          }
        >
          <SignUp
            fallbackRedirectUrl="/dashboard"
            signInFallbackRedirectUrl="/dashboard"
          />
        </Suspense>
      </main>
    </div>
  );
}