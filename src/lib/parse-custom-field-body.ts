import {
  fieldTypeNeedsOptions,
  normalizeCustomFieldKey,
  type FavoriteFieldType,
  type ISchoolCustomFavoriteField,
} from "@/lib/favorite-field-types";

function parseOptions(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((o) => String(o).trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    return raw
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export function parseSchoolCustomFieldFromBody(
  item: Record<string, unknown>,
): ISchoolCustomFavoriteField | null {
  const key =
    typeof item.key === "string"
      ? normalizeCustomFieldKey(item.key)
      : normalizeCustomFieldKey(String(item.label ?? ""));

  const fieldType = item.fieldType as FavoriteFieldType;
  if (!fieldType) return null;

  const select =
    item.select && typeof item.select === "object"
      ? (item.select as Record<string, unknown>)
      : undefined;

  let options = parseOptions(select?.options ?? item.options);

  const otherOptionKey =
    typeof select?.otherOptionKey === "string" && select.otherOptionKey.trim()
      ? select.otherOptionKey.trim()
      : typeof item.otherOptionKey === "string" && item.otherOptionKey.trim()
        ? item.otherOptionKey.trim()
        : "other";

  if (
    fieldType === "single_select_with_other" &&
    options.length > 0 &&
    !options.includes(otherOptionKey)
  ) {
    options = [...options, otherOptionKey];
  }

  return {
    key,
    label: typeof item.label === "string" ? item.label.trim() : "",
    fieldType,
    required: Boolean(item.required),
    helpText:
      typeof item.helpText === "string" ? item.helpText.trim() : undefined,
    ...(fieldTypeNeedsOptions(fieldType)
      ? {
          select: {
            options,
            otherOptionKey:
              fieldType === "single_select_with_other"
                ? otherOptionKey
                : undefined,
          },
        }
      : {}),
  };
}