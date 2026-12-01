export const instant = false;

import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";

export default async function Home() {
  const { userId } = await auth();
  if (userId) redirect("/dashboard");
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <AppHeader showAuth={false} />
      <main className="app-container flex flex-1 flex-col justify-center py-12 pb-[max(3rem,env(safe-area-inset-bottom))]">
        <div className="space-y-8 text-center">
          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground">
              School appreciation, simplified
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Favorite Things
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              A calm place for grade teams to share staff favorites and
              coordinate treats—built for your phone first.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/sign-in" className="btn-primary">
              Sign in
            </Link>
            <Link href="/sign-up" className="btn-secondary">
              Create account
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            Product plans live in{" "}
            <span className="font-medium text-foreground">docs/DISCUSSION.md</span>
            .
          </p>
        </div>
      </main>
    </div>
  );
}