import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { requireRole } from "@/lib/api-auth";
import { APP_ROLES, type AppRole } from "@/lib/roles";
import { User } from "@/models/User";

export async function POST(req: Request) {
  const authResult = await requireRole("ft_admin");
  if ("error" in authResult) return authResult.error;

  let body: { email?: string; roles?: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase();
  const roles = body.roles;
  if (!email || !Array.isArray(roles) || roles.length === 0) {
    return NextResponse.json(
      { error: "email and roles are required" },
      { status: 400 },
    );
  }

  const validRoles = roles.filter((r): r is AppRole =>
    (APP_ROLES as readonly string[]).includes(r),
  );
  if (validRoles.length !== roles.length) {
    return NextResponse.json({ error: "Invalid role in list" }, { status: 400 });
  }

  await connectDb();
  const user = await User.findOne({ email });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  user.roles = [...new Set(validRoles)];
  await user.save();

  return NextResponse.json({
    id: String(user._id),
    email: user.email,
    roles: user.roles,
  });
}