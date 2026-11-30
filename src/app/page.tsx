import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16">
      <main className="w-full max-w-lg space-y-8 text-center">
        <p className="text-sm font-medium text-muted-foreground tracking-wide uppercase">
          School appreciation made simple
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">Favorite Things</h1>
        <p className="text-muted-foreground text-lg leading-relaxed">
          Collect favorite treats, gifts, and notes for teachers and staff so
          parents and coordinators can celebrate them thoughtfully.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/sign-in" className={cn(buttonVariants({ size: "lg" }))}>
            Sign in
          </Link>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            Dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}