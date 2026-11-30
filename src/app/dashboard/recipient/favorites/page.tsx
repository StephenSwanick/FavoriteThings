export const instant = false;

import Link from "next/link";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { connectDb } from "@/lib/db";
import { syncUserFromClerk } from "@/lib/user-sync";
import { Recipient } from "@/models/Recipient";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RecipientFavoritesForm } from "./RecipientFavoritesForm";

export default async function RecipientFavoritesPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const clerkUser = await currentUser();
  if (!clerkUser) redirect("/sign-in");

  await connectDb();
  const dbUser = await syncUserFromClerk(clerkUser);

  let recipient =
    (await Recipient.findOne({ clerkUserId: userId })) ??
    (await Recipient.findOne({ giftEmail: dbUser.email }));

  if (!recipient) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-8 space-y-4">
        <Link href="/dashboard" className="text-sm text-primary hover:underline">
          ← Back to dashboard
        </Link>
        <Card>
          <CardHeader>
            <CardTitle>No recipient profile</CardTitle>
            <CardDescription>
              Ask your grade coordinator to link your account, or create a
              recipient record with your gift email.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const initial = {
    id: String(recipient._id),
    displayName: recipient.displayName,
    coffee: recipient.coffee ?? "",
    sweetTreat: recipient.sweetTreat ?? "",
    lunchSpot: recipient.lunchSpot ?? "",
    favoriteStore: recipient.favoriteStore ?? "",
    favoriteColor: recipient.favoriteColor ?? "",
    dietaryNotes: recipient.dietaryNotes ?? "",
    wishlistUrl: recipient.wishlistUrl ?? "",
    funFact: recipient.funFact ?? "",
    room: recipient.room ?? "",
    giftEmail: recipient.giftEmail ?? "",
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 space-y-4">
      <Link href="/dashboard" className="text-sm text-primary hover:underline">
        ← Back to dashboard
      </Link>
      <RecipientFavoritesForm initial={initial} />
    </div>
  );
}