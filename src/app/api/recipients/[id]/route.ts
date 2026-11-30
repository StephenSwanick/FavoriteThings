import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { requireAuth } from "@/lib/api-auth";
import { hasRole } from "@/lib/roles";
import { Recipient } from "@/models/Recipient";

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
  "displayName",
] as const;

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Params) {
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const authResult = await requireAuth();
  if ("error" in authResult) return authResult.error;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  await connectDb();
  const recipient = await Recipient.findById(id);
  if (!recipient) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const canEdit =
    recipient.clerkUserId === authResult.userId ||
    hasRole(authResult.dbUser.roles, "coordinator") ||
    hasRole(authResult.dbUser.roles, "ft_admin") ||
    hasRole(authResult.dbUser.roles, "school_admin");

  if (!canEdit) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  for (const key of FAVORITE_KEYS) {
    if (key in body) {
      const val = body[key];
      const next = typeof val === "string" ? val.trim() : "";
      recipient.set(key, next);
    }
  }

  if (canEdit && !recipient.clerkUserId) {
    recipient.clerkUserId = authResult.userId;
  }

  await recipient.save();

  return NextResponse.json({
    id: String(recipient._id),
    displayName: recipient.displayName,
  });
}