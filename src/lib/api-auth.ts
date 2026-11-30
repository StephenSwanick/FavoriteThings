import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { hasRole, type AppRole } from "@/lib/roles";
import { syncUserFromClerk } from "@/lib/user-sync";
import type { IUser } from "@/models/User";
import type { Types } from "mongoose";

type DbUser = IUser & { _id: Types.ObjectId };

type AuthSuccess = {
  userId: string;
  dbUser: DbUser;
};

type AuthFailure = {
  error: NextResponse;
};

export async function requireAuth(): Promise<AuthSuccess | AuthFailure> {
  const { userId } = await auth();
  if (!userId) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const clerkUser = await currentUser();
  if (!clerkUser) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const dbUser = (await syncUserFromClerk(clerkUser)) as DbUser;
  return { userId, dbUser };
}

export async function requireRole(
  role: AppRole,
): Promise<AuthSuccess | AuthFailure> {
  const result = await requireAuth();
  if ("error" in result) return result;
  if (!hasRole(result.dbUser.roles, role)) {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return result;
}

export async function requireAnyRole(
  roles: AppRole[],
): Promise<AuthSuccess | AuthFailure> {
  const result = await requireAuth();
  if ("error" in result) return result;
  const ok = roles.some((r) => hasRole(result.dbUser.roles, r));
  if (!ok) {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return result;
}