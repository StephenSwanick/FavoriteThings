import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { requireFtAdmin } from "@/lib/api-auth";
import { TASK_TEMPLATES_DOC_ID, TaskTemplateCatalog } from "@/models/TaskTemplateCatalog";

type RouteContext = { params: Promise<{ key: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const authResult = await requireFtAdmin();
  if (authResult instanceof NextResponse) return authResult;

  const { key } = await context.params;
  const decoded = decodeURIComponent(key).trim();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = body as Record<string, unknown>;
  await connectDb();
  const doc = await TaskTemplateCatalog.findById(TASK_TEMPLATES_DOC_ID);
  if (!doc) {
    return NextResponse.json({ error: "Catalog not found" }, { status: 404 });
  }

  const idx = doc.templates.findIndex((t) => t.key === decoded);
  if (idx < 0) {
    return NextResponse.json({ error: "Template not found" }, { status: 404 });
  }

  const item = doc.templates[idx]!;
  if (typeof raw.title === "string" && raw.title.trim()) {
    item.title = raw.title.trim();
  }
  if (typeof raw.description === "string") {
    item.description = raw.description.trim() || undefined;
  }
  if (typeof raw.order === "number" && Number.isFinite(raw.order)) {
    item.order = raw.order;
  }
  if (raw.status === "active" || raw.status === "deprecated") {
    item.status = raw.status;
  }

  doc.templates[idx] = item;
  doc.markModified("templates");
  await doc.save();

  return NextResponse.json({ template: item });
}