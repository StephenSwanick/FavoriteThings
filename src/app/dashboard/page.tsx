export const instant = false;

import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { connectDb } from "@/lib/db";
import { syncUserFromClerk } from "@/lib/user-sync";
import { isFtAdminEmail } from "@/lib/ft-admin";
import {
  schoolAdminSchoolIds,
  userIsSchoolAdmin,
} from "@/lib/school-access";
import {
  describeUserAccess,
  userHasAnyAccess,
} from "@/lib/access-summary";
import { ensureAdminRolesDocument } from "@/lib/admin-roles";
import { School } from "@/models/School";
import type { ISchoolAccess } from "@/models/User";
import { DashboardRoleTabs } from "./DashboardRoleTabs";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const clerkUser = await currentUser();
  if (!clerkUser) redirect("/sign-in");

  const dbUser = await syncUserFromClerk(clerkUser);
  const userRecord = dbUser.toObject();
  const isFtAdmin = isFtAdminEmail(dbUser.email);
  const isSchoolAdmin = userIsSchoolAdmin(userRecord);

  await ensureAdminRolesDocument();

  await connectDb();
  const accessSchoolIds = (userRecord.schoolAccess ?? [])
    .filter((a: ISchoolAccess) => a.status === "active")
    .map((a: ISchoolAccess) => String(a.schoolId));
  const schoolsForAccess = accessSchoolIds.length
    ? await School.find({ _id: { $in: accessSchoolIds } })
        .sort({ name: 1 })
        .lean()
    : [];
  const schoolNamesById = Object.fromEntries(
    schoolsForAccess.map((s) => [String(s._id), s.name]),
  );
  const accessLines = describeUserAccess(userRecord, schoolNamesById);
  const hasWorkspaceAccess = userHasAnyAccess(userRecord, isFtAdmin);

  let schoolAdminSchools: { id: string; name: string; slug: string }[] = [];
  if (isSchoolAdmin) {
    const ids = schoolAdminSchoolIds(userRecord);
    schoolAdminSchools = schoolsForAccess
      .filter((s) => ids.includes(String(s._id)))
      .map((s) => ({
        id: String(s._id),
        name: s.name,
        slug: s.slug,
      }));
  }

  const configuredFtAdmin = process.env.FT_ADMIN_EMAIL?.toLowerCase().trim();
  const signedInEmail = dbUser.email.toLowerCase().trim();
  const ftAdminEmailMismatch =
    !isFtAdmin &&
    Boolean(configuredFtAdmin) &&
    configuredFtAdmin !== signedInEmail;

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
          {accessLines.length > 0 ? (
            <ul className="mt-2 list-inside list-disc text-sm text-foreground">
              {accessLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              No school roles in Mongo yet. FT Admin uses{" "}
              <code className="text-xs">FT_ADMIN_EMAIL</code>; School Admin is
              set under Assign School Admin.
            </p>
          )}
          {ftAdminEmailMismatch ? (
            <p className="mt-2 text-sm text-amber-800">
              FT Admin is configured for {configuredFtAdmin}, but you are signed
              in as {signedInEmail}.
            </p>
          ) : null}
        </div>
        <DashboardRoleTabs
          isFtAdmin={isFtAdmin}
          isSchoolAdmin={isSchoolAdmin}
          schoolAdminSchools={schoolAdminSchools}
          hasWorkspaceAccess={hasWorkspaceAccess}
        />
      </main>
    </div>
  );
}