import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { ensureAdminRolesDocument } from "@/lib/admin-roles";
import { getDataDbName } from "@/lib/data-db";

export async function GET() {
  const authResult = await requireAuth();
  if (authResult instanceof NextResponse) return authResult;

  const roles = await ensureAdminRolesDocument();
  return NextResponse.json({
    database: getDataDbName(),
    collection: "admin",
    documentId: "roles",
    roles,
  });
}