export const instant = false;

import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex flex-1 items-center justify-center py-12">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <SignIn />
      </Suspense>
    </div>
  );
}