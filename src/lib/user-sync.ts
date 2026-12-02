import type { User as ClerkUser } from "@clerk/backend";
import { connectDb } from "@/lib/db";
import { isFtAdminEmail } from "@/lib/ft-admin";
import { mergeSchoolAccessBySchool } from "@/lib/school-access";
import { reconcileCoordinatorRolesFromSchoolRosters } from "@/lib/reconcile-coordinator-access";
import type { IUser } from "@/models/User";
import { User } from "@/models/User";

const SYNC_SAVE_ATTEMPTS = 4;

function isMongooseVersionError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "name" in err &&
    (err as { name: string }).name === "VersionError"
  );
}

function applyClerkProfile(
  user: IUser & { clerkUserId: string; email: string },
  clerkUser: ClerkUser,
  normalizedEmail: string,
  platformRoles: { ft_admin: boolean },
) {
  const name = [clerkUser.firstName, clerkUser.lastName]
    .filter(Boolean)
    .join(" ");
  const imageUrl = clerkUser.imageUrl ?? undefined;

  user.clerkUserId = clerkUser.id;
  user.email = normalizedEmail;
  if (name) user.name = name;
  if (imageUrl) user.imageUrl = imageUrl;
  user.platformRoles = platformRoles;
  user.lastSeenAt = new Date();
}

export async function syncUserFromClerk(clerkUser: ClerkUser) {
  await connectDb();
  const email =
    clerkUser.emailAddresses.find(
      (e) => e.id === clerkUser.primaryEmailAddressId,
    )?.emailAddress ?? clerkUser.emailAddresses[0]?.emailAddress;

  if (!email) throw new Error("Clerk user has no email");

  const name = [clerkUser.firstName, clerkUser.lastName]
    .filter(Boolean)
    .join(" ");

  const normalizedEmail = email.toLowerCase().trim();
  const imageUrl = clerkUser.imageUrl ?? undefined;
  const platformRoles = { ft_admin: isFtAdminEmail(normalizedEmail) };

  let user =
    (await User.findOne({ clerkUserId: clerkUser.id })) ??
    (await User.findOne({ email: normalizedEmail }));

  if (!user) {
    user = await User.create({
      clerkUserId: clerkUser.id,
      email: normalizedEmail,
      name: name || undefined,
      imageUrl,
      platformRoles,
      schoolAccess: [],
      lastSeenAt: new Date(),
    });
    const reconciled = await reconcileCoordinatorRolesFromSchoolRosters({
      clerkUserId: clerkUser.id,
      email: normalizedEmail,
      userId: user._id,
      schoolAccess: user.schoolAccess,
    });
    user.schoolAccess = mergeSchoolAccessBySchool(reconciled);
    user.markModified("schoolAccess");
    await user.save();
    return user;
  }

  for (let attempt = 0; attempt < SYNC_SAVE_ATTEMPTS; attempt++) {
    if (attempt > 0) {
      user =
        (await User.findOne({ clerkUserId: clerkUser.id })) ??
        (await User.findOne({ email: normalizedEmail }));
      if (!user) {
        throw new Error("User disappeared during sync");
      }
    }

    applyClerkProfile(user, clerkUser, normalizedEmail, platformRoles);

    const reconciled = await reconcileCoordinatorRolesFromSchoolRosters({
      clerkUserId: clerkUser.id,
      email: normalizedEmail,
      userId: user._id,
      schoolAccess: user.schoolAccess,
    });
    user.schoolAccess = mergeSchoolAccessBySchool(reconciled);
    user.markModified("schoolAccess");

    try {
      await user.save();
      return user;
    } catch (err) {
      if (isMongooseVersionError(err) && attempt < SYNC_SAVE_ATTEMPTS - 1) {
        continue;
      }
      throw err;
    }
  }

  throw new Error("syncUserFromClerk: save retries exhausted");
}