import { connectDb } from "@/lib/db";
import {
  DEFAULT_PLATFORM_FAVORITE_FIELDS,
  FAVORITE_FIELDS_DOC_ID,
  FavoriteFieldCatalog,
} from "@/models/FavoriteFieldCatalog";
import type { IPlatformFavoriteField } from "@/lib/favorite-field-types";

export const FAVORITE_FIELDS_MONGO_COLLECTION = "admin";

export async function ensureFavoriteFieldCatalog(): Promise<
  IPlatformFavoriteField[]
> {
  await connectDb();
  let doc = await FavoriteFieldCatalog.findById(FAVORITE_FIELDS_DOC_ID);
  if (!doc) {
    doc = await FavoriteFieldCatalog.create({
      _id: FAVORITE_FIELDS_DOC_ID,
      fields: DEFAULT_PLATFORM_FAVORITE_FIELDS,
    });
  }
  return [...doc.fields].sort(
    (a, b) => a.order - b.order || a.label.localeCompare(b.label),
  );
}

export function activePlatformFields(
  fields: IPlatformFavoriteField[],
): IPlatformFavoriteField[] {
  return fields.filter((f) => f.status === "active");
}