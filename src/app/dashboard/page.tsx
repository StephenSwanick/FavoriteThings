export const instant = false;

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b px-4 py-3 flex items-center justify-between max-w-4xl mx-auto w-full">
        <Link href="/" className="font-semibold">
          Favorite Things
        </Link>
      </header>
      <main className="mx-auto w-full max-w-4xl px-4 py-8" />
    </div>
  );
}