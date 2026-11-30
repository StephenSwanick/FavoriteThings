import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16">
      <main className="w-full max-w-lg space-y-6 text-center">
        <h1 className="text-2xl font-semibold">Favorite Things</h1>
        <p className="text-muted-foreground text-sm">
          Planning repo. Product context: docs/DISCUSSION.md
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href="/sign-in" className="underline text-sm">
            Sign in
          </Link>
          <Link href="/dashboard" className="underline text-sm">
            Dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}