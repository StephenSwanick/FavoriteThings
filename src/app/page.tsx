import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_NAME } from "@/lib/config";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b px-4 py-3 flex items-center justify-between max-w-3xl mx-auto w-full">
        <span className="font-semibold tracking-tight">{APP_NAME}</span>
        <div className="flex items-center gap-2">
          <SignedOut>
            <SignInButton mode="modal">
              <Button variant="outline" size="sm">
                Sign in
              </Button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/teacher/profile">My favorites</Link>
            </Button>
            <UserButton />
          </SignedIn>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-12">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Favorites, treats, and class gifts
          </h1>
          <p className="mt-3 text-muted-foreground leading-relaxed max-w-xl">
            Teachers keep one profile—coffee order, allergies, stores parents
            actually use. Grade coordinators run cookie delivery and gift pools
            without another dusty spreadsheet.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Demo grade board</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <p className="text-sm text-muted-foreground flex-1">
              After you run <code className="text-xs">npm run seed</code>, open
              the sample school page.
            </p>
            <Button asChild>
              <Link href="/oakwood/third-grade">oakwood / third-grade</Link>
            </Button>
          </CardContent>
        </Card>

        <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
          <li>MongoDB Atlas URI in <code>.env</code></li>
          <li>Clerk application keys (Favorite Things)</li>
          <li>
            <code>npm run seed</code> then <code>npm run dev -- -p 3847</code>
          </li>
        </ol>
      </main>
    </div>
  );
}