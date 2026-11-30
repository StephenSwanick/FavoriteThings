import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { requireFtAdmin } from "@/lib/api-auth";
import { getDataDbName } from "@/lib/data-db";
import { School } from "@/models/School";

export async function GET() {
  const authResult = await requireFtAdmin();
  if (authResult instanceof NextResponse) return authResult;

  await connectDb();
  const schools = await School.find().sort({ name: 1 }).lean();
  return NextResponse.json({
    database: getDataDbName(),
    schools: schools.map((s) => ({
      id: String(s._id),
      name: s.name,
      slug: s.slug,
      timezone: s.timezone,
      status: s.status,
    })),
  });
}

export async function POST(request: Request) {
  const authResult = await requireFtAdmin();
  if (authResult instanceof NextResponse) return authResult;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name =
    typeof (body as { name?: string }).name === "string"
      ? (body as { name: string }).name.trim()
      : "";
  const slug =
    typeof (body as { slug?: string }).slug === "string"
      ? (body as { slug: string }).slug.trim().toLowerCase()
      : "";
  const timezone =
    typeof (body as { timezone?: string }).timezone === "string" &&
    (body as { timezone: string }).timezone.trim()
      ? (body as { timezone: string }).timezone.trim()
      : "America/New_York";

  if (!name || !slug) {
    return NextResponse.json({ error: "name and slug are required" }, { status: 400 });
  }

  await connectDb();
  const existing = await School.findOne({ slug });
  if (existing) {
    return NextResponse.json({ error: "slug already exists" }, { status: 409 });
  }

  const school = await School.create({
    name,
    slug,
    timezone,
    status: "active",
  });

  return NextResponse.json(
    {
      school: {
        id: String(school._id),
        name: school.name,
        slug: school.slug,
        timezone: school.timezone,
        status: school.status,
      },
    },
    { status: 201 },
  );
}