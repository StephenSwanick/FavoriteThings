/** Shared School / FT Admin dashboard typography (compact). */
export const fieldClass =
  "w-full min-h-9 rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export const dashboardSectionTitleClass = "text-sm font-semibold";

/** Editable coordinator / school-admin workspace blocks. */
export const dashboardCardSectionClass =
  "rounded-lg border border-border bg-card shadow-sm";

/** Read-only oversight blocks — outline-forward (same fill family as card). */
export const dashboardViewOnlySectionClass =
  "rounded-lg border-2 border-border-view-only bg-card shadow-none";

export async function readApiJson<T>(res: Response): Promise<T | null> {
  const text = await res.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export function apiErrorMessage(
  res: Response,
  data: { error?: string } | null,
  fallback: string,
): string {
  return data?.error ?? `${fallback} (HTTP ${res.status})`;
}

/** Inline catalog keys — sans-serif, not browser default <code>. */
export const inlineKeyClass = "font-medium text-foreground";