import type { IPlatformGradeLevel } from "@/lib/grade-catalog-types";
import type { ISchoolFavoritesTemplate } from "@/lib/favorite-field-types";
import type { ISchoolGradesTemplate } from "@/lib/grade-catalog-types";
import { serializeFavoritesTemplate, serializeGradesTemplate } from "@/models/School";
import type { ISchool } from "@/models/School";

export function effectiveGradesTemplate(
  school: Pick<ISchool, "gradesTemplate">,
): ISchoolGradesTemplate {
  return serializeGradesTemplate(school.gradesTemplate);
}

export function effectiveGradeKeySet(school: Pick<ISchool, "gradesTemplate">): Set<string> {
  const t = effectiveGradesTemplate(school);
  const keys = new Set<string>();
  for (const k of t.enabledPlatformGradeKeys) keys.add(k);
  for (const g of t.customGrades) keys.add(g.key);
  return keys;
}

export function gradeLabelsForSchool(
  school: Pick<ISchool, "gradesTemplate">,
  platformLevels: IPlatformGradeLevel[],
): { key: string; label: string }[] {
  const t = effectiveGradesTemplate(school);
  const byKey = new Map(platformLevels.map((l) => [l.key, l.label]));
  const list: { key: string; label: string }[] = [];
  for (const k of t.enabledPlatformGradeKeys) {
    list.push({ key: k, label: byKey.get(k) ?? k });
  }
  for (const g of t.customGrades) {
    list.push({ key: g.key, label: g.label });
  }
  return list;
}

export function effectiveFavoritesTemplate(
  school: Pick<ISchool, "favoritesTemplate">,
): ISchoolFavoritesTemplate {
  return serializeFavoritesTemplate(school.favoritesTemplate);
}

export function effectiveFavoriteFieldKeySet(
  school: Pick<ISchool, "favoritesTemplate">,
): Set<string> {
  const t = effectiveFavoritesTemplate(school);
  const keys = new Set<string>();
  for (const k of t.enabledPlatformFieldKeys) keys.add(k);
  for (const f of t.customFields) keys.add(f.key);
  return keys;
}

export function filterGradeCatalogKeys(
  raw: string[],
  allowed: Set<string>,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of raw.map((s) => s.trim()).filter(Boolean)) {
    if (!allowed.has(k) || seen.has(k)) continue;
    seen.add(k);
    out.push(k);
  }
  return out;
}