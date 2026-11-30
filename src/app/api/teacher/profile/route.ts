import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { Teacher } from "@/models/Teacher";

export async function PUT(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDb();
  const body = await req.json();

  const teacher = await Teacher.findOneAndUpdate(
    { clerkUserId: userId },
    {
      coffee: body.coffee,
      sweetTreat: body.sweetTreat,
      lunchSpot: body.lunchSpot,
      favoriteStore: body.favoriteStore,
      favoriteColor: body.favoriteColor,
      dietaryNotes: body.dietaryNotes,
      giftEmail: body.giftEmail,
      wishlistUrl: body.wishlistUrl,
      funFact: body.funFact,
    },
    { new: true },
  );

  if (!teacher) {
    return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}