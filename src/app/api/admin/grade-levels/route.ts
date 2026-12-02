import { NextResponse } from "next/server";
import { requireFtAdmin } from "@/lib/api-auth";
import { getDataDbName } from "@/lib/data-db";
import { ensureGradeLevelCatalog } from "@/lib/grade-level-catalog";
import { GRADE_LEVELS_DOC_ID } from "@/models/GradeLevelCatalog";

export async function GET() {
  const authResult = await requireFtAdmin();
  if (authResult instanceof NextResponse) return authResult;

  const levels = await ensureGradeLevelCatalog();
  return NextResponse.json({
    database: getDataDbName(),
    collection: "admin",
    documentId: GRADE_LEVELS_DOC_ID,
    levels,
  });
}