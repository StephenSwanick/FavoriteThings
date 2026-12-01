import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { requireFtAdmin } from "@/lib/api-auth";
import {
  normalizePlatformFieldKey,
  validatePlatformFieldInput,
  type IPlatformFavoriteField,
  type PlatformFieldStatus,
} from "@/lib/favorite-field-types";
import { ensureFavoriteFieldCatalog } from "@/lib/favorite-field-catalog";
import { FAVORITE_FIELDS_DOC_ID, FavoriteFieldCatalog } from "@/models/FavoriteFieldCatalog";

type RouteParams = { params: Promise<{ key: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const authResult = await requireFtAdmin();
  if (authResult instanceof NextResponse) return authResult;

  const { key: keyParam } = await params;
  const key = normalizePlatformFieldKey(keyParam);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  await connectDb();
  await ensureFavoriteFieldCatalog();
  const doc = await FavoriteFieldCatalog.findById(FAVORITE_FIELDS_DOC_ID);
  if (!doc) {
    return NextResponse.json({ error: "Catalog missing" }, { status: 500 });
  }

  const index = doc.fields.findIndex((f) => f.key === key);
  if (index < 0) {
    return NextResponse.json({ error: "field not found" }, { status: 404 });
  }

  const existing = doc.fields[index];
  const existingPlain = JSON.parse(
    JSON.stringify(existing),
  ) as IPlatformFavoriteField;
  const raw = body as Record<string, unknown>;

  const updated: IPlatformFavoriteField = {
    ...existingPlain,
    label:
      typeof raw.label === "string" && raw.label.trim()
        ? raw.label.trim()
        : existing.label,
    helpText:
      typeof raw.helpText === "string" ? raw.helpText.trim() : existing.helpText,
    defaultRequired:
      typeof raw.defaultRequired === "boolean"
        ? raw.defaultRequired
        : existing.defaultRequired,
    order:
      typeof raw.order === "number" && Number.isFinite(raw.order)
        ? raw.order
        : existing.order,
    status:
      raw.status === "active" || raw.status === "deprecated"
        ? (raw.status as PlatformFieldStatus)
        : existing.status,
  };

  const validation = validatePlatformFieldInput(updated);
  if (validation) {
    return NextResponse.json({ error: validation }, { status: 400 });
  }

  doc.fields[index] = updated;
  await doc.save();

  return NextResponse.json({ field: updated });
}