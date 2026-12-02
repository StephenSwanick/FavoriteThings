import { normalizeCustomGradeKey } from "@/lib/grade-catalog-types";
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

function normalizeGradeTokenFromSpreadsheet(token: string): string {
  const t = token.trim();
  if (/^\d+(\.0+)?$/.test(t)) return String(parseInt(t, 10));
  return t;
}

function resolveOneGradeCatalogToken(
  rawToken: string,
  allowed: Set<string>,
  template: ISchoolGradesTemplate,
  platformLabels: Map<string, string>,
): string | null {
  const token = normalizeGradeTokenFromSpreadsheet(rawToken);
  if (allowed.has(token)) return token;

  const customKey = normalizeCustomGradeKey(token);
  if (allowed.has(customKey)) return customKey;

  const lower = token.toLowerCase();
  for (const g of template.customGrades) {
    if (allowed.has(g.key) && g.label.toLowerCase() === lower) return g.key;
    if (allowed.has(g.key) && g.key.toLowerCase() === lower) return g.key;
  }

  for (const k of template.enabledPlatformGradeKeys) {
    if (!allowed.has(k)) continue;
    if (k === token) return k;
    const label = platformLabels.get(k);
    if (label?.toLowerCase() === lower) return k;
  }

  return null;
}

/** Map spreadsheet cells (5, Admin, custom.admin) → enabled catalog keys. */
export function resolveGradeCatalogKeys(
  raw: string[],
  school: Pick<ISchool, "gradesTemplate">,
  platformLevels: IPlatformGradeLevel[] = [],
): { keys: string[]; rejected: string[] } {
  const allowed = effectiveGradeKeySet(school);
  const template = effectiveGradesTemplate(school);
  const platformLabels = new Map(platformLevels.map((l) => [l.key, l.label]));
  const seen = new Set<string>();
  const keys: string[] = [];
  const rejected: string[] = [];

  for (const rawToken of raw.map((s) => s.trim()).filter(Boolean)) {
    const resolved = resolveOneGradeCatalogToken(
      rawToken,
      allowed,
      template,
      platformLabels,
    );
    if (!resolved) {
      rejected.push(rawToken);
      continue;
    }
    if (!seen.has(resolved)) {
      seen.add(resolved);
      keys.push(resolved);
    }
  }

  return { keys, rejected };
}