import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { syncUserFromClerk } from "@/lib/user-sync";
import { isFtAdminEmail } from "@/lib/ft-admin";
import type { IUser } from "@/models/User";

export type AuthContext = {
  userId: string;
  dbUser: IUser;
};

export async function requireAuth(): Promise<AuthContext | NextResponse> {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const clerkUser = await currentUser();
  if (!clerkUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const dbUser = await syncUserFromClerk(clerkUser);
  return { userId, dbUser: dbUser.toObject() as IUser };
}

export async function requireFtAdmin(): Promise<AuthContext | NextResponse> {
  const result = await requireAuth();
  if (result instanceof NextResponse) return result;
  if (!isFtAdminEmail(result.dbUser.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return result;
}