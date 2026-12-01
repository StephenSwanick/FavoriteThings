import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { requireFtAdmin } from "@/lib/api-auth";
import { getDataDbName } from "@/lib/data-db";
import {
  fieldTypeNeedsOptions,
  normalizePlatformFieldKey,
  validatePlatformFieldInput,
  type IPlatformFavoriteField,
} from "@/lib/favorite-field-types";
import {
  ensureFavoriteFieldCatalog,
  FAVORITE_FIELDS_MONGO_COLLECTION,
} from "@/lib/favorite-field-catalog";
import {
  FAVORITE_FIELDS_DOC_ID,
  FavoriteFieldCatalog,
} from "@/models/FavoriteFieldCatalog";

export async function GET() {
  const authResult = await requireFtAdmin();
  if (authResult instanceof NextResponse) return authResult;

  const fields = await ensureFavoriteFieldCatalog();
  return NextResponse.json({
    database: getDataDbName(),
    collection: FAVORITE_FIELDS_MONGO_COLLECTION,
    documentId: FAVORITE_FIELDS_DOC_ID,
    fields,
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
  const key = normalizePlatformFieldKey(String(raw.key ?? ""));
  const label = typeof raw.label === "string" ? raw.label.trim() : "";
  const fieldType = raw.fieldType as IPlatformFavoriteField["fieldType"];
  const helpText =
    typeof raw.helpText === "string" ? raw.helpText.trim() : undefined;
  const defaultRequired = Boolean(raw.defaultRequired);
  const order =
    typeof raw.order === "number" && Number.isFinite(raw.order)
      ? raw.order
      : 100;
  const options = Array.isArray(raw.options)
    ? raw.options.map((o) => String(o).trim()).filter(Boolean)
    : typeof raw.options === "string"
      ? raw.options
          .split(/[,\n]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const otherOptionKey =
    typeof raw.otherOptionKey === "string" && raw.otherOptionKey.trim()
      ? raw.otherOptionKey.trim()
      : "other";

  const candidate: IPlatformFavoriteField = {
    key,
    label,
    fieldType,
    helpText: helpText || undefined,
    defaultRequired,
    order,
    status: "active",
    ...(fieldTypeNeedsOptions(fieldType)
      ? { select: { options, otherOptionKey } }
      : {}),
  };

  const validation = validatePlatformFieldInput(candidate);
  if (validation) {
    return NextResponse.json({ error: validation }, { status: 400 });
  }

  await connectDb();
  const catalog = await FavoriteFieldCatalog.findById(FAVORITE_FIELDS_DOC_ID);
  if (!catalog) {
    await ensureFavoriteFieldCatalog();
  }
  const doc = await FavoriteFieldCatalog.findById(FAVORITE_FIELDS_DOC_ID);
  if (!doc) {
    return NextResponse.json({ error: "Catalog missing" }, { status: 500 });
  }

  if (doc.fields.some((f) => f.key === key)) {
    return NextResponse.json({ error: "key already exists" }, { status: 409 });
  }

  doc.fields.push(candidate);
  await doc.save();

  return NextResponse.json({ field: candidate }, { status: 201 });
}