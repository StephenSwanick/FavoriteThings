export const instant = false;

import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { connectDb } from "@/lib/db";
import { syncUserFromClerk } from "@/lib/user-sync";
import { isFtAdminEmail } from "@/lib/ft-admin";
import {
  coordinatorSchoolIds,
  schoolAdminSchoolIds,
  userIsCoordinator,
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
  const isCoordinator = userIsCoordinator(userRecord);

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

  function schoolsForRoleIds(ids: string[]) {
    return schoolsForAccess
      .filter((s) => ids.includes(String(s._id)))
      .map((s) => ({
        id: String(s._id),
        name: s.name,
        slug: s.slug,
      }));
  }

  const schoolAdminSchools = isSchoolAdmin
    ? schoolsForRoleIds(schoolAdminSchoolIds(userRecord))
    : [];

  const coordinatorSchools = isCoordinator
    ? schoolsForRoleIds(coordinatorSchoolIds(userRecord))
    : [];

  const configuredFtAdmin = process.env.FT_ADMIN_EMAIL?.toLowerCase().trim();
  const signedInEmail = dbUser.email.toLowerCase().trim();
  const ftAdminEmailMismatch =
    !isFtAdmin &&
    Boolean(configuredFtAdmin) &&
    configuredFtAdmin !== signedInEmail;

  const accessEmptyHint =
    accessLines.length === 0
      ? "No school roles yet. FT Admin uses FT_ADMIN_EMAIL; School Admin and Coordinator are assigned under FT Admin → Assign."
      : undefined;

  const accessWarning = ftAdminEmailMismatch
    ? `FT Admin is configured for ${configuredFtAdmin}, but you are signed in as ${signedInEmail}.`
    : undefined;

  return (
    <div className="flex min-h-full flex-1 flex-col text-sm">
      <AppHeader
        accessLines={accessLines}
        accessEmptyHint={accessEmptyHint}
        accessWarning={accessWarning}
      />
      <main className="app-container flex flex-1 flex-col gap-4 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <DashboardRoleTabs
          isFtAdmin={isFtAdmin}
          isSchoolAdmin={isSchoolAdmin}
          isCoordinator={isCoordinator}
          schoolAdminSchools={schoolAdminSchools}
          coordinatorSchools={coordinatorSchools}
          hasWorkspaceAccess={hasWorkspaceAccess}
        />
      </main>
    </div>
  );
}