import { NextResponse } from "next/server";
import {
  activeTaskTemplates,
  ensureTaskTemplateCatalog,
} from "@/lib/task-template-catalog";
import { resolveCoordinatorStaffScope } from "@/lib/coordinator-staff-auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const schoolIdParam = url.searchParams.get("schoolId") ?? undefined;

  const authResult = await resolveCoordinatorStaffScope(schoolIdParam);
  if (authResult instanceof NextResponse) return authResult;

  const templates = activeTaskTemplates(await ensureTaskTemplateCatalog());
  return NextResponse.json({
    schoolId: authResult.schoolId,
    templates: templates.map((t) => ({
      key: t.key,
      title: t.title,
      description: t.description,
    })),
  });
}