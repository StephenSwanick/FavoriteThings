import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { requireAuth, requireAnyRole } from "@/lib/api-auth";
import { Grade } from "@/models/Grade";

export async function GET(req: Request) {
  const authResult = await requireAuth();
  if ("error" in authResult) return authResult.error;

  const { searchParams } = new URL(req.url);
  const schoolId = searchParams.get("schoolId");

  await connectDb();
  const filter =
    schoolId && Types.ObjectId.isValid(schoolId)
      ? { schoolId: new Types.ObjectId(schoolId) }
      : {};

  const grades = await Grade.find(filter).sort({ name: 1 }).lean();
  return NextResponse.json(
    grades.map((g) => ({
      id: String(g._id),
      schoolId: String(g.schoolId),
      name: g.name,
      slug: g.slug,
      joinCode: g.joinCode,
    })),
  );
}

export async function POST(req: Request) {
  const authResult = await requireAnyRole([
    "ft_admin",
    "school_admin",
    "coordinator",
  ]);
  if ("error" in authResult) return authResult.error;

  let body: {
    schoolId?: string;
    name?: string;
    slug?: string;
    joinCode?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { schoolId, name, slug, joinCode } = body;
  if (!schoolId || !name?.trim() || !slug?.trim() || !joinCode?.trim()) {
    return NextResponse.json(
      { error: "schoolId, name, slug, and joinCode are required" },
      { status: 400 },
    );
  }
  if (!Types.ObjectId.isValid(schoolId)) {
    return NextResponse.json({ error: "Invalid schoolId" }, { status: 400 });
  }

  await connectDb();
  try {
    const grade = await Grade.create({
      schoolId: new Types.ObjectId(schoolId),
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      joinCode: joinCode.trim(),
    });
    return NextResponse.json(
      {
        id: String(grade._id),
        schoolId: String(grade.schoolId),
        name: grade.name,
        slug: grade.slug,
        joinCode: grade.joinCode,
      },
      { status: 201 },
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Create failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}