export const instant = false;

import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { syncUserFromClerk } from "@/lib/user-sync";
import { RoleDashboard } from "./RoleDashboard";
import Link from "next/link";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const clerkUser = await currentUser();
  if (!clerkUser) redirect("/sign-in");

  const dbUser = await syncUserFromClerk(clerkUser);

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b px-4 py-3 flex items-center justify-between max-w-4xl mx-auto w-full">
        <Link href="/" className="font-semibold">
          Favorite Things
        </Link>
        <span className="text-sm text-muted-foreground">{dbUser.email}</span>
      </header>
      <main className="mx-auto w-full max-w-4xl px-4 py-8">
        <RoleDashboard
          roles={dbUser.roles}
          userId={String(dbUser._id)}
          clerkUserId={userId}
        />
      </main>
    </div>
  );
}