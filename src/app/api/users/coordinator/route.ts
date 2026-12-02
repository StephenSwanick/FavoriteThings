import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import { resolveAssignCoordinatorScope } from "@/lib/assign-coordinator-auth";
import { ensureAdminRolesDocument } from "@/lib/admin-roles";
import { getDataDbName } from "@/lib/data-db";
import {
  activeCoordinatorByWorkEmail,
  coordinatorRosterEntryForAssign,
} from "@/lib/school-coordinator-roster-match";
import { mergeSchoolAccessAssignment } from "@/lib/school-access";
import { School } from "@/models/School";
import { User, type ISchoolAccess } from "@/models/User";

/** FT Admin, School Admin, or Coordinator: grant coordinator on `users.schoolAccess` for that school. */
export async function POST(request: Request) {

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = body as {
    email?: string;
    schoolId?: string;
    coordinatorEntryId?: string;
  };
  const schoolId =
    typeof raw.schoolId === "string" ? raw.schoolId.trim() : "";
  const coordinatorEntryId =
    typeof raw.coordinatorEntryId === "string"
      ? raw.coordinatorEntryId.trim()
      : "";
  let email =
    typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";

  if (!schoolId) {
    return NextResponse.json({ error: "schoolId is required" }, { status: 400 });
  }
  if (!email && !coordinatorEntryId) {
    return NextResponse.json(
      { error: "email or coordinatorEntryId is required" },
      { status: 400 },
    );
  }

  if (!mongoose.isValidObjectId(schoolId)) {
    return NextResponse.json({ error: "Invalid schoolId" }, { status: 400 });
  }

  const authResult = await resolveAssignCoordinatorScope(schoolId);
  if (authResult instanceof NextResponse) return authResult;

  await connectDb();
  await ensureAdminRolesDocument();

  const database = getDataDbName();
  const school = await School.findById(schoolId);
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  if (!authResult.isFtAdmin) {
    const roster = coordinatorRosterEntryForAssign(school, {
      email: email || undefined,
      entryId: coordinatorEntryId || undefined,
    });
    if (!roster.ok) {
      return NextResponse.json({ error: roster.error }, { status: 400 });
    }
    email = roster.entry.workEmail.trim().toLowerCase();
  } else if (coordinatorEntryId) {
    const roster = coordinatorRosterEntryForAssign(school, {
      entryId: coordinatorEntryId,
    });
    if (roster.ok) {
      email = roster.entry.workEmail.trim().toLowerCase();
    }
  }

  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }

  const existing = await User.findOne({ email });
  if (!existing) {
    const rosterEntry = activeCoordinatorByWorkEmail(school, email);
    if (rosterEntry) {
      rosterEntry.linkStatus = "invited";
      school.markModified("schoolCoordinators");
      await school.save();
    }
    return NextResponse.json(
      {
        error:
          "No Clerk account yet for that email. They should sign in once; you can try again after that. The roster row is marked invited.",
      },
      { status: 404 },
    );
  }

  const schoolAccess = mergeSchoolAccessAssignment({
    schoolAccess: existing.schoolAccess,
    schoolId,
    role: "coordinator",
    assignedByClerkId: authResult.userId,
  });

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

  const rosterEntry = activeCoordinatorByWorkEmail(school, email);
  if (rosterEntry) {
    rosterEntry.linkStatus = "linked";
    rosterEntry.clerkUserId = existing.clerkUserId;
    rosterEntry.linkedProfileId = existing._id;
    school.markModified("schoolCoordinators");
    await school.save();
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