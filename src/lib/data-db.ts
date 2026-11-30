/** Mongo database on the shared cluster: `dev` (Clerk Development) or `prod` (Clerk Production). */
export function getDataDbName(): "dev" | "prod" {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  return key.startsWith("pk_live_") ? "prod" : "dev";
}