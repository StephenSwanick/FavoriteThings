export const RECIPIENT_TYPES = [
  "teacher",
  "aide",
  "bus",
  "office",
  "other",
] as const;

export type RecipientType = (typeof RECIPIENT_TYPES)[number];

export const LINK_STATUSES = ["unlinked", "invited", "linked"] as const;
export type LinkStatus = (typeof LINK_STATUSES)[number];

export const SCHOOL_ROSTER_STATUSES = ["active", "inactive"] as const;
export type SchoolRosterStatus = (typeof SCHOOL_ROSTER_STATUSES)[number];

export type FavoriteAnswerValue = string | { choice: string; otherText?: string };

/** One staff row embedded on `schools.schoolRoster`. */
export interface ISchoolRosterEntry {
  firstName: string;
  lastName: string;
  birthMonth: number;
  birthDay: number;
  birthYear?: number;
  recipientType: RecipientType;
  schoolWide: boolean;
  gradeCatalogKeys: string[];
  workEmail?: string;
  giftEmail?: string;
  locationLabel?: string;
  favoriteAnswers?: Record<string, FavoriteAnswerValue>;
  linkStatus: LinkStatus;
  linkedProfileId?: import("mongoose").Types.ObjectId;
  clerkUserId?: string;
  status: SchoolRosterStatus;
}

/** @deprecated Alias — entries live on the school document. */
export type ISchoolRoster = ISchoolRosterEntry;

export function isRecipientType(value: string): value is RecipientType {
  return (RECIPIENT_TYPES as readonly string[]).includes(value);
}

export function parseSchoolWide(raw: string): boolean {
  const v = raw.trim().toLowerCase();
  return v === "true" || v === "yes" || v === "1" || v === "y";
}

export function parseGradeCatalogKeysCell(raw: string): string[] {
  if (!raw.trim()) return [];
  return raw
    .split(/[|;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function isValidBirthDate(
  month: number,
  day: number,
  year?: number,
): boolean {
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  if (!Number.isInteger(day) || day < 1 || day > 31) return false;
  if (year !== undefined) {
    if (!Number.isInteger(year) || year < 1900 || year > 2100) return false;
    const d = new Date(year, month - 1, day);
    return (
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day
    );
  }
  const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1]!;
}

export function validatePlacement(
  schoolWide: boolean,
  gradeCatalogKeys: string[],
): string | null {
  if (schoolWide) return null;
  if (gradeCatalogKeys.length === 0) {
    return "select at least one grade team, or set All with no grade teams";
  }
  return null;
}

export function filterFavoriteAnswers(
  raw: Record<string, unknown> | undefined,
  allowedKeys: Set<string>,
): Record<string, FavoriteAnswerValue> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, FavoriteAnswerValue> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!allowedKeys.has(key)) continue;
    if (typeof value === "string" && value.trim()) {
      out[key] = value.trim();
    } else if (value && typeof value === "object") {
      const o = value as Record<string, unknown>;
      if (typeof o.choice === "string" && o.choice.trim()) {
        out[key] = {
          choice: o.choice.trim(),
          ...(typeof o.otherText === "string" && o.otherText.trim()
            ? { otherText: o.otherText.trim() }
            : {}),
        };
      }
    }
  }
  return out;
}

const EMAIL_LOOSE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function optionalEmail(value: string | undefined): string | undefined {
  const v = value?.trim();
  if (!v) return undefined;
  if (!EMAIL_LOOSE.test(v)) return undefined;
  return v.toLowerCase();
}