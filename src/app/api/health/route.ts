import { isDbConfigured } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    mongoConfigured: isDbConfigured(),
    clerkConfigured: Boolean(process.env.CLERK_SECRET_KEY),
  });
}