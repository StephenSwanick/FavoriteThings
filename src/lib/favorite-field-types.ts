export const FAVORITE_FIELD_TYPES = [
  "short_text",
  "long_text",
  "url",
  "single_select",
  "single_select_with_other",
] as const;

export type FavoriteFieldType = (typeof FAVORITE_FIELD_TYPES)[number];

export type PlatformFieldStatus = "active" | "deprecated";

export interface IFavoriteSelectConfig {
  options: string[];
  /** Option value that opens free-text (default `other`). */
  otherOptionKey?: string;
}

export interface IPlatformFavoriteField {
  key: string;
  label: string;
  fieldType: FavoriteFieldType;
  helpText?: string;
  defaultRequired?: boolean;
  select?: IFavoriteSelectConfig;
  status: PlatformFieldStatus;
  order: number;
}

export interface ISchoolFieldOverride {
  label?: string;
  required?: boolean;
  helpText?: string;
}

export interface ISchoolCustomFavoriteField {
  key: string;
  label: string;
  fieldType: FavoriteFieldType;
  required?: boolean;
  helpText?: string;
  select?: IFavoriteSelectConfig;
}

export interface ISchoolFavoritesTemplate {
  enabledPlatformFieldKeys: string[];
  overrides: Record<string, ISchoolFieldOverride>;
  customFields: ISchoolCustomFavoriteField[];
}

const PLATFORM_KEY = /^[a-z][a-z0-9_]*$/;
const CUSTOM_KEY = /^custom\.[a-z][a-z0-9_]*$/;

export function normalizePlatformFieldKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

export function normalizeCustomFieldKey(raw: string): string {
  const base = raw.trim().toLowerCase().replace(/^custom\./, "");
  const slug = base.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return `custom.${slug}`;
}

export function isValidPlatformFieldKey(key: string): boolean {
  return PLATFORM_KEY.test(key);
}

export function isValidCustomFieldKey(key: string): boolean {
  return CUSTOM_KEY.test(key);
}

export function fieldTypeNeedsOptions(
  fieldType: FavoriteFieldType,
): boolean {
  return (
    fieldType === "single_select" || fieldType === "single_select_with_other"
  );
}

export function parseOptionsInput(raw: string): string[] {
  return raw
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function validatePlatformFieldInput(
  input: Partial<IPlatformFavoriteField>,
): string | null {
  if (!input.key || !isValidPlatformFieldKey(input.key)) {
    return "key must be lowercase snake_case (e.g. favorite_color)";
  }
  if (!input.label?.trim()) return "label is required";
  if (!input.fieldType || !FAVORITE_FIELD_TYPES.includes(input.fieldType)) {
    return "invalid fieldType";
  }
  if (fieldTypeNeedsOptions(input.fieldType)) {
    const options = input.select?.options ?? [];
    if (options.length < 2) {
      return "select fields need at least two options";
    }
    if (input.fieldType === "single_select_with_other") {
      const otherKey = input.select?.otherOptionKey?.trim() || "other";
      if (!options.includes(otherKey)) {
        return `options must include the other key "${otherKey}"`;
      }
    }
  }
  return null;
}

export function validateCustomFieldInput(
  input: Partial<ISchoolCustomFavoriteField>,
): string | null {
  if (!input.key || !isValidCustomFieldKey(input.key)) {
    return "custom key must look like custom.favorite_season";
  }
  if (!input.label?.trim()) return "label is required";
  if (!input.fieldType || !FAVORITE_FIELD_TYPES.includes(input.fieldType)) {
    return "invalid fieldType";
  }
  if (fieldTypeNeedsOptions(input.fieldType)) {
    const options = input.select?.options ?? [];
    if (options.length < 2) return "select fields need at least two options";
    if (input.fieldType === "single_select_with_other") {
      const otherKey = input.select?.otherOptionKey?.trim() || "other";
      if (!options.includes(otherKey)) {
        return `options must include the other key "${otherKey}"`;
      }
    }
  }
  return null;
}