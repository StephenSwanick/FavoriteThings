export const instant = false;

import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { syncUserFromClerk } from "@/lib/user-sync";
import { isFtAdminEmail } from "@/lib/ft-admin";
import { DashboardRoleTabs } from "./DashboardRoleTabs";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const clerkUser = await currentUser();
  if (!clerkUser) redirect("/sign-in");

  const dbUser = await syncUserFromClerk(clerkUser);
  const isFtAdmin = isFtAdminEmail(dbUser.email);

  const email =
    clerkUser.emailAddresses.find(
      (e) => e.id === clerkUser.primaryEmailAddressId,
    )?.emailAddress ?? clerkUser.emailAddresses[0]?.emailAddress;

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <AppHeader />
      <main className="app-container flex flex-1 flex-col gap-6 py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          {email ? (
            <p className="text-sm text-muted-foreground">{email}</p>
          ) : null}
        </div>
        <DashboardRoleTabs isFtAdmin={isFtAdmin} />
      </main>
    </div>
  );
}