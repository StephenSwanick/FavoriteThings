import { connectDb } from "@/lib/db";
import {
  DEFAULT_PLATFORM_GRADE_LEVELS,
  GRADE_LEVELS_DOC_ID,
  GradeLevelCatalog,
} from "@/models/GradeLevelCatalog";
import type { IPlatformGradeLevel } from "@/lib/grade-catalog-types";

export async function ensureGradeLevelCatalog(): Promise<IPlatformGradeLevel[]> {
  await connectDb();
  let doc = await GradeLevelCatalog.findById(GRADE_LEVELS_DOC_ID);
  if (!doc) {
    doc = await GradeLevelCatalog.create({
      _id: GRADE_LEVELS_DOC_ID,
      levels: DEFAULT_PLATFORM_GRADE_LEVELS,
    });
  }
  return [...doc.levels].sort(
    (a, b) => a.order - b.order || a.label.localeCompare(b.label),
  );
}

export function activePlatformGradeLevels(
  levels: IPlatformGradeLevel[],
): IPlatformGradeLevel[] {
  return levels.filter((l) => l.status === "active");
}