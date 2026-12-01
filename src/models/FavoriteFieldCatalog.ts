import { Schema } from "mongoose";
import { registerModel } from "@/lib/register-model";
import type {
  FavoriteFieldType,
  IPlatformFavoriteField,
  PlatformFieldStatus,
} from "@/lib/favorite-field-types";

export interface IFavoriteFieldCatalogDocument {
  _id: string;
  fields: IPlatformFavoriteField[];
}

export const FAVORITE_FIELDS_DOC_ID = "favoriteFields";

const selectConfigSchema = new Schema(
  {
    options: { type: [String], required: true },
    otherOptionKey: { type: String, default: "other" },
  },
  { _id: false },
);

const platformFieldSchema = new Schema<IPlatformFavoriteField>(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    fieldType: {
      type: String,
      enum: [
        "short_text",
        "long_text",
        "url",
        "single_select",
        "single_select_with_other",
      ] as FavoriteFieldType[],
      required: true,
    },
    helpText: String,
    defaultRequired: { type: Boolean, default: false },
    select: selectConfigSchema,
    status: {
      type: String,
      enum: ["active", "deprecated"] as PlatformFieldStatus[],
      default: "active",
    },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const catalogSchema = new Schema<IFavoriteFieldCatalogDocument>(
  {
    _id: { type: String, required: true },
    fields: { type: [platformFieldSchema], default: [] },
  },
  { collection: "admin", versionKey: false },
);

export const FavoriteFieldCatalog = registerModel<IFavoriteFieldCatalogDocument>(
  "FavoriteFieldCatalog",
  catalogSchema,
);

export const DEFAULT_PLATFORM_FAVORITE_FIELDS: IPlatformFavoriteField[] = [
  {
    key: "coffee",
    label: "Coffee or drink order",
    fieldType: "short_text",
    order: 10,
    status: "active",
  },
  {
    key: "sweet_treat",
    label: "Favorite sweet treat",
    fieldType: "short_text",
    order: 20,
    status: "active",
  },
  {
    key: "dietary_notes",
    label: "Dietary notes & allergies",
    fieldType: "long_text",
    defaultRequired: true,
    helpText: "Include serious allergies caregivers must know.",
    order: 30,
    status: "active",
  },
  {
    key: "favorite_color",
    label: "Favorite color",
    fieldType: "single_select_with_other",
    select: {
      options: ["Black", "Blue", "Green", "Red", "White", "other"],
      otherOptionKey: "other",
    },
    order: 40,
    status: "active",
  },
  {
    key: "favorite_store",
    label: "Favorite gift card store",
    fieldType: "short_text",
    order: 50,
    status: "active",
  },
  {
    key: "wishlist_url",
    label: "Wishlist or product link",
    fieldType: "url",
    order: 60,
    status: "active",
  },
];