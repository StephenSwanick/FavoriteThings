import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { requireAuth, requireAnyRole } from "@/lib/api-auth";
import {
  Recipient,
  type RecipientType,
  type IRecipient,
} from "@/models/Recipient";
import { Grade } from "@/models/Grade";

const RECIPIENT_TYPES: RecipientType[] = [
  "teacher",
  "bus",
  "aide",
  "office",
  "other",
];

const FAVORITE_KEYS = [
  "coffee",
  "sweetTreat",
  "lunchSpot",
  "favoriteStore",
  "favoriteColor",
  "dietaryNotes",
  "wishlistUrl",
  "funFact",
  "room",
  "giftEmail",
] as const;

function pickFavorites(body: Record<string, unknown>) {
  const out: Partial<IRecipient> = {};
  for (const key of FAVORITE_KEYS) {
    const val = body[key];
    if (typeof val === "string" && val.trim()) {
      (out as Record<string, string>)[key] = val.trim();
    }
  }
  return out;
}

export async function GET() {
  const authResult = await requireAuth();
  if ("error" in authResult) return authResult.error;

  await connectDb();
  const recipients = await Recipient.find().sort({ displayName: 1 }).lean();
  return NextResponse.json(
    recipients.map((r) => ({
      id: String(r._id),
      schoolId: String(r.schoolId),
      gradeIds: r.gradeIds.map((g: Types.ObjectId) => String(g)),
      displayName: r.displayName,
      recipientType: r.recipientType,
      clerkUserId: r.clerkUserId,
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

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const displayName =
    typeof body.displayName === "string" ? body.displayName.trim() : "";
  const gradeId =
    typeof body.gradeId === "string" ? body.gradeId.trim() : "";
  const recipientType = body.recipientType as RecipientType;

  if (!displayName || !gradeId) {
    return NextResponse.json(
      { error: "displayName and gradeId are required" },
      { status: 400 },
    );
  }
  if (!RECIPIENT_TYPES.includes(recipientType)) {
    return NextResponse.json({ error: "Invalid recipientType" }, { status: 400 });
  }
  if (!Types.ObjectId.isValid(gradeId)) {
    return NextResponse.json({ error: "Invalid gradeId" }, { status: 400 });
  }

  await connectDb();
  const grade = await Grade.findById(gradeId);
  if (!grade) {
    return NextResponse.json({ error: "Grade not found" }, { status: 404 });
  }

  const clerkUserId =
    typeof body.clerkUserId === "string" ? body.clerkUserId.trim() : undefined;

  try {
    const recipient = await Recipient.create({
      schoolId: grade.schoolId,
      gradeIds: [grade._id],
      displayName,
      recipientType,
      clerkUserId: clerkUserId || undefined,
      ...pickFavorites(body),
    });
    return NextResponse.json(
      { id: String(recipient._id), displayName: recipient.displayName },
      { status: 201 },
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Create failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}