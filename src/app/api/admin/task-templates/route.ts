import { NextResponse } from "next/server";
import { requireFtAdmin } from "@/lib/api-auth";
import { getDataDbName } from "@/lib/data-db";
import {
  ensureTaskTemplateCatalog,
  TASK_TEMPLATES_MONGO_COLLECTION,
} from "@/lib/task-template-catalog";
import { normalizeTaskTemplateKey, type ITaskTemplate } from "@/lib/task-template-types";
import {
  TASK_TEMPLATES_DOC_ID,
  TaskTemplateCatalog,
} from "@/models/TaskTemplateCatalog";

export async function GET() {
  const authResult = await requireFtAdmin();
  if (authResult instanceof NextResponse) return authResult;

  const templates = await ensureTaskTemplateCatalog();
  return NextResponse.json({
    database: getDataDbName(),
    collection: TASK_TEMPLATES_MONGO_COLLECTION,
    documentId: TASK_TEMPLATES_DOC_ID,
    templates,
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

  const raw = body as Record<string, unknown>;
  const key = normalizeTaskTemplateKey(String(raw.key ?? raw.title ?? ""));
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const description =
    typeof raw.description === "string" ? raw.description.trim() : undefined;
  const order =
    typeof raw.order === "number" && Number.isFinite(raw.order) ? raw.order : 100;

  if (!key) {
    return NextResponse.json({ error: "key is required" }, { status: 400 });
  }
  if (!title) {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }

  await ensureTaskTemplateCatalog();
  const fresh = await TaskTemplateCatalog.findById(TASK_TEMPLATES_DOC_ID);
  if (!fresh) {
    return NextResponse.json({ error: "Catalog missing" }, { status: 500 });
  }

  if (fresh.templates.some((t) => t.key === key)) {
    return NextResponse.json({ error: "Template key already exists" }, { status: 409 });
  }

  const next: ITaskTemplate = {
    key,
    title,
    description: description || undefined,
    order,
    status: "active",
  };
  fresh.templates.push(next);
  fresh.markModified("templates");
  await fresh.save();

  return NextResponse.json({ template: next }, { status: 201 });
}