import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import { requireFtAdmin } from "@/lib/api-auth";
import { ensureAdminRolesDocument } from "@/lib/admin-roles";
import { getDataDbName } from "@/lib/data-db";
import {
  mergeSchoolAccessAssignment,
  mergeSchoolAccessBySchool,
} from "@/lib/school-access";
import { School } from "@/models/School";
import { User, type ISchoolAccess } from "@/models/User";

export async function POST(request: Request) {
  const authResult = await requireFtAdmin();
  if (authResult instanceof NextResponse) return authResult;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email =
    typeof (body as { email?: string }).email === "string"
      ? (body as { email: string }).email.trim().toLowerCase()
      : "";
  const schoolId =
    typeof (body as { schoolId?: string }).schoolId === "string"
      ? (body as { schoolId: string }).schoolId.trim()
      : "";

  if (!email || !schoolId) {
    return NextResponse.json(
      { error: "email and schoolId are required" },
      { status: 400 },
    );
  }

  if (!mongoose.isValidObjectId(schoolId)) {
    return NextResponse.json({ error: "Invalid schoolId" }, { status: 400 });
  }

  await connectDb();
  await ensureAdminRolesDocument();

  const database = getDataDbName();
  const school = await School.findById(schoolId);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const existing = await User.findOne({ email });
  if (!existing) {
    return NextResponse.json(
      {
        error:
          "No user with that email. They must sign in once so their account exists.",
      },
      { status: 404 },
    );
  }

  const schoolAccess = mergeSchoolAccessBySchool(
    mergeSchoolAccessAssignment({
      schoolAccess: existing.schoolAccess,
      schoolId,
      role: "school_admin",
      assignedByClerkId: authResult.userId,
    }),
  );

  let user;
  try {
    user = await User.findOneAndUpdate(
      { email },
      { $set: { schoolAccess } },
      { new: true, runValidators: true },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not save school access";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({
    database,
    user: {
      id: String(user._id),
      email: user.email,
      name: user.name ?? "",
      schoolAccess: (user.schoolAccess ?? []).map((a: ISchoolAccess) => ({
        schoolId: String(a.schoolId),
        roles: a.roles,
        status: a.status,
      })),
    },
    school: {
      id: String(school._id),
      name: school.name,
      slug: school.slug,
    },
  });
}