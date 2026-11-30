export function isFtAdminEmail(email: string): boolean {
  const allow = process.env.FT_ADMIN_EMAIL?.toLowerCase().trim();
  if (!allow) return false;
  return email.toLowerCase().trim() === allow;
}