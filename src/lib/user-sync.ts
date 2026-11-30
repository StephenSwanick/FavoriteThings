import type { User as ClerkUser } from "@clerk/backend";
import { connectDb } from "@/lib/db";
import type { AppRole } from "@/lib/roles";
import { User } from "@/models/User";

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

  let user = await User.findOne({ clerkUserId: clerkUser.id });
  const ftAdminEmail = process.env.FT_ADMIN_EMAIL?.toLowerCase().trim();
  const bootstrapFtAdmin =
    ftAdminEmail && email.toLowerCase() === ftAdminEmail;

  if (!user) {
    const initialRoles: AppRole[] = bootstrapFtAdmin
      ? [
          "ft_admin",
          "school_admin",
          "coordinator",
          "parent",
          "recipient",
        ]
      : ["parent"];

    user = await User.create({
      clerkUserId: clerkUser.id,
      email,
      name: name || undefined,
      roles: initialRoles,
    });
    return user;
  }

  user.email = email;
  if (name) user.name = name;

  if (bootstrapFtAdmin) {
    const all: AppRole[] = [
      "ft_admin",
      "school_admin",
      "coordinator",
      "parent",
      "recipient",
    ];
    user.roles = [...new Set([...user.roles, ...all])];
    await user.save();
  }

  return user;
}

export async function getUserByClerkId(clerkUserId: string) {
  await connectDb();
  return User.findOne({ clerkUserId });
}