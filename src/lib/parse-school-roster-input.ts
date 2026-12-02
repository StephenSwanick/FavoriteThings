import {
  filterFavoriteAnswers,
  isRecipientType,
  isValidBirthDate,
  optionalEmail,
  parseGradeCatalogKeysCell,
  validatePlacement,
  type FavoriteAnswerValue,
  type ISchoolRoster,
  type RecipientType,
  type SchoolRosterStatus,
} from "@/lib/school-roster-types";
import type { IPlatformGradeLevel } from "@/lib/grade-catalog-types";
import {
  effectiveFavoriteFieldKeySet,
  resolveGradeCatalogKeys,
} from "@/lib/school-template-keys";
import type { ISchool } from "@/models/School";

export type SchoolRosterInput = {
  firstName: string;
  lastName: string;
  birthMonth: number;
  birthDay: number;
  birthYear?: number;
  recipientType: RecipientType;
  gradeCatalogKeys: string[];
  workEmail?: string;
  giftEmail?: string;
  locationLabel?: string;
  favoriteAnswers: Record<string, FavoriteAnswerValue>;
  status: "active" | "inactive";
};

export type ParseRosterResult =
  | { ok: true; value: SchoolRosterInput }
  | { ok: false; error: string };

function parseMonthDayYear(
  rawMonth: unknown,
  rawDay: unknown,
  rawYear: unknown,
): { birthMonth: number; birthDay: number; birthYear?: number } | string {
  const birthMonth = Number(String(rawMonth ?? "").trim());
  const birthDay = Number(String(rawDay ?? "").trim());
  const yearRaw = String(rawYear ?? "").trim();
  const birthYear = yearRaw ? Number(yearRaw) : undefined;
  if (!isValidBirthDate(birthMonth, birthDay, birthYear)) {
    return "invalid birth month/day/year";
  }
  return { birthMonth, birthDay, birthYear };
}

export function parseSchoolRosterRecord(
  school: Pick<ISchool, "gradesTemplate" | "favoritesTemplate">,
  raw: Record<string, unknown>,
  opts?: {
    allowFavoriteAnswers?: boolean;
    linked?: boolean;
    platformGradeLevels?: IPlatformGradeLevel[];
  },
): ParseRosterResult {
  const firstName = String(raw.firstName ?? "").trim();
  const lastName = String(raw.lastName ?? "").trim();
  if (!firstName) return { ok: false, error: "firstName is required" };
  if (!lastName) return { ok: false, error: "lastName is required" };

  const birthParsed = parseMonthDayYear(
    raw.birthMonth,
    raw.birthDay,
    raw.birthYear,
  );
  if (typeof birthParsed === "string") {
    return { ok: false, error: birthParsed };
  }

  const RECIPIENT_ALIASES: Record<string, RecipientType> = {
    admin: "office",
    driver: "bus",
    "bus driver": "bus",
  };
  const typeRaw = String(raw.recipientType ?? "").trim().toLowerCase();
  const recipientType = RECIPIENT_ALIASES[typeRaw] ?? typeRaw;
  if (!isRecipientType(recipientType)) {
    return {
      ok: false,
      error: `recipientType must be one of: teacher, aide, bus, office, other (aliases: admin→office, driver→bus)`,
    };
  }

  if (
    raw.schoolWide === true ||
    String(raw.schoolWide ?? "").trim().toLowerCase() === "true"
  ) {
    return {
      ok: false,
      error:
        "schoolWide is removed; set gradeCatalogKeys (e.g. Admin or 5) for each person.",
    };
  }

  const gradeCellRaw = Array.isArray(raw.gradeCatalogKeys)
    ? raw.gradeCatalogKeys.map(String)
    : parseGradeCatalogKeysCell(String(raw.gradeCatalogKeys ?? ""));

  const REJECTED_GRADE_TOKENS = new Set([
    "all",
    "school-wide",
    "schoolwide",
    "whole school",
  ]);
  const gradeKeysRaw: string[] = [];
  for (const token of gradeCellRaw) {
    const t = token.trim();
    if (!t) continue;
    if (REJECTED_GRADE_TOKENS.has(t.toLowerCase())) {
      return {
        ok: false,
        error: `gradeCatalogKeys cannot be "${t}" — use a school grade team (e.g. Admin, 5).`,
      };
    }
    gradeKeysRaw.push(t);
  }

  const { keys: gradeCatalogKeys, rejected } = resolveGradeCatalogKeys(
    gradeKeysRaw,
    school,
    opts?.platformGradeLevels ?? [],
  );
  if (rejected.length > 0) {
    return {
      ok: false,
      error: `gradeCatalogKeys not recognized or not enabled: ${rejected.join(", ")}. Use a key (5, custom.admin) or the custom label (Admin).`,
    };
  }
  if (gradeKeysRaw.length > 0 && gradeCatalogKeys.length === 0) {
    return { ok: false, error: "gradeCatalogKeys: no valid keys for this school" };
  }

  const placement = validatePlacement(gradeCatalogKeys);
  if (placement) return { ok: false, error: placement };

  const workEmail = optionalEmail(
    typeof raw.workEmail === "string" ? raw.workEmail : undefined,
  );
  if (raw.workEmail && typeof raw.workEmail === "string" && raw.workEmail.trim() && !workEmail) {
    return { ok: false, error: "invalid workEmail" };
  }

  let giftEmail = optionalEmail(
    typeof raw.giftEmail === "string" ? raw.giftEmail : undefined,
  );
  if (raw.giftEmail && typeof raw.giftEmail === "string" && raw.giftEmail.trim() && !giftEmail) {
    return { ok: false, error: "invalid giftEmail" };
  }
  if (!giftEmail && workEmail) giftEmail = workEmail;

  const locationLabel =
    typeof raw.locationLabel === "string" && raw.locationLabel.trim()
      ? raw.locationLabel.trim()
      : undefined;

  let favoriteAnswers: Record<string, FavoriteAnswerValue> = {};
  if (opts?.allowFavoriteAnswers !== false && !opts?.linked) {
    const allowedFav = effectiveFavoriteFieldKeySet(school);
    const favRaw =
      raw.favoriteAnswers && typeof raw.favoriteAnswers === "object"
        ? (raw.favoriteAnswers as Record<string, unknown>)
        : {};
    const fromRow: Record<string, unknown> = { ...favRaw };
    for (const key of allowedFav) {
      if (raw[key] !== undefined && raw[key] !== "") {
        fromRow[key] = raw[key];
      }
    }
    favoriteAnswers = filterFavoriteAnswers(fromRow, allowedFav);
  }

  const statusRaw = String(raw.status ?? "active").trim().toLowerCase();
  const status = statusRaw === "inactive" ? "inactive" : "active";

  return {
    ok: true,
    value: {
      firstName,
      lastName,
      ...birthParsed,
      recipientType,
      gradeCatalogKeys,
      workEmail,
      giftEmail,
      locationLabel,
      favoriteAnswers,
      status,
    },
  };
}

export type SerializedSchoolRoster = {
  id: string;
  schoolId: string;
  firstName: string;
  lastName: string;
  birthMonth: number;
  birthDay: number;
  birthYear?: number;
  recipientType: RecipientType;
  gradeCatalogKeys: string[];
  workEmail?: string;
  giftEmail?: string;
  locationLabel?: string;
  favoriteAnswers: Record<string, FavoriteAnswerValue>;
  linkStatus: ISchoolRoster["linkStatus"];
  linkedProfileId?: string;
  clerkUserId?: string;
  status: SchoolRosterStatus;
};

export function serializeSchoolRoster(
  doc: ISchoolRoster & { _id?: { toString(): string } },
  schoolId: string,
): SerializedSchoolRoster {
  return {
    id: doc._id ? doc._id.toString() : "",
    schoolId,
    firstName: doc.firstName,
    lastName: doc.lastName,
    birthMonth: doc.birthMonth,
    birthDay: doc.birthDay,
    birthYear: doc.birthYear,
    recipientType: doc.recipientType,
    gradeCatalogKeys: [...(doc.gradeCatalogKeys ?? [])],
    workEmail: doc.workEmail,
    giftEmail: doc.giftEmail,
    locationLabel: doc.locationLabel,
    favoriteAnswers: { ...(doc.favoriteAnswers ?? {}) },
    linkStatus: doc.linkStatus,
    linkedProfileId: doc.linkedProfileId
      ? String(doc.linkedProfileId)
      : undefined,
    clerkUserId: doc.clerkUserId,
    status: doc.status,
  };
}