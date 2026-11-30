import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { requireAuth, requireAnyRole } from "@/lib/api-auth";
import { School } from "@/models/School";

export async function GET() {
  const authResult = await requireAuth();
  if ("error" in authResult) return authResult.error;

  await connectDb();
  const schools = await School.find().sort({ name: 1 }).lean();
  return NextResponse.json(
    schools.map((s) => ({
      id: String(s._id),
      name: s.name,
      slug: s.slug,
      invitePolicy: s.invitePolicy,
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

  let body: { name?: string; slug?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = body.name?.trim();
  const slug = body.slug?.trim().toLowerCase();
  if (!name || !slug) {
    return NextResponse.json(
      { error: "name and slug are required" },
      { status: 400 },
    );
  }

  await connectDb();
  try {
    const school = await School.create({ name, slug });
    return NextResponse.json(
      {
        id: String(school._id),
        name: school.name,
        slug: school.slug,
      },
      { status: 201 },
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Create failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}