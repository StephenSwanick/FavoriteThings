import type {
  ISchoolCustomFavoriteField,
  ISchoolFavoritesTemplate,
  ISchoolFieldOverride,
} from "@/lib/favorite-field-types";

/** Plain shape for MongoDB (Compass-friendly overrides object, not Map). */
export function favoritesTemplateForMongo(
  template: ISchoolFavoritesTemplate,
): ISchoolFavoritesTemplate {
  const overrides: Record<string, ISchoolFieldOverride> = {};
  if (template.overrides instanceof Map) {
    for (const [k, v] of template.overrides.entries()) {
      overrides[k] = v as ISchoolFieldOverride;
    }
  } else {
    Object.assign(overrides, template.overrides ?? {});
  }

  const customFields: ISchoolCustomFavoriteField[] = (
    template.customFields ?? []
  ).map((c) => ({
    key: c.key,
    label: c.label,
    fieldType: c.fieldType,
    required: Boolean(c.required),
    ...(c.helpText ? { helpText: c.helpText } : {}),
    ...(c.select?.options?.length
      ? {
          select: {
            options: [...c.select.options],
            ...(c.select.otherOptionKey
              ? { otherOptionKey: c.select.otherOptionKey }
              : {}),
          },
        }
      : {}),
  }));

  return {
    enabledPlatformFieldKeys: [...(template.enabledPlatformFieldKeys ?? [])],
    overrides,
    customFields,
  };
}