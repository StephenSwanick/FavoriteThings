import type {
  ISchoolCustomGrade,
  ISchoolGradesTemplate,
} from "@/lib/grade-catalog-types";

export function gradesTemplateForMongo(
  template: ISchoolGradesTemplate,
): ISchoolGradesTemplate {
  const customGrades: ISchoolCustomGrade[] = (template.customGrades ?? []).map(
    (g) => ({
      key: g.key,
      label: g.label.trim(),
    }),
  );
  return {
    enabledPlatformGradeKeys: [...(template.enabledPlatformGradeKeys ?? [])],
    customGrades,
  };
}