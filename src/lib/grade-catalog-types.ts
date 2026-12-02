export type GradeLevelStatus = "active" | "deprecated";

export interface IPlatformGradeLevel {
  key: string;
  label: string;
  order: number;
  status: GradeLevelStatus;
}

export interface ISchoolCustomGrade {
  key: string;
  label: string;
}

export interface ISchoolGradesTemplate {
  enabledPlatformGradeKeys: string[];
  customGrades: ISchoolCustomGrade[];
}

const PLATFORM_KEY = /^(pk|k|[1-9]|1[0-2])$/;
const CUSTOM_KEY = /^custom\.[a-z][a-z0-9_]*$/;

export function normalizeCustomGradeKey(raw: string): string {
  const base = raw.trim().toLowerCase().replace(/^custom\./, "");
  const slug = base.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return `custom.${slug}`;
}

export function isValidPlatformGradeKey(key: string): boolean {
  return PLATFORM_KEY.test(key);
}

export function isValidCustomGradeKey(key: string): boolean {
  return CUSTOM_KEY.test(key);
}

export function validateCustomGradeInput(
  input: Partial<ISchoolCustomGrade>,
): string | null {
  if (!input.key || !isValidCustomGradeKey(input.key)) {
    return "custom key must look like custom.bus_drivers";
  }
  if (!input.label?.trim()) return "label is required";
  return null;
}