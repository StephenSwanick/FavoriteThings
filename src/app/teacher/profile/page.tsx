import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { connectDb } from "@/lib/db";
import { Teacher } from "@/models/Teacher";
import { User } from "@/models/User";
import { TeacherProfileForm } from "./TeacherProfileForm";
import { APP_NAME } from "@/lib/config";

export default async function TeacherProfilePage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const clerkUser = await currentUser();
  const email =
    clerkUser?.primaryEmailAddress?.emailAddress ??
    clerkUser?.emailAddresses[0]?.emailAddress;

  if (!email) {
    return (
      <p className="p-8 text-sm text-muted-foreground">
        Add an email to your Clerk account, then reload.
      </p>
    );
  }

  await connectDb();

  await User.findOneAndUpdate(
    { clerkUserId: userId },
    {
      clerkUserId: userId,
      email,
      name:
        [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") ||
        undefined,
      role: "teacher",
    },
    { upsert: true, new: true },
  );

  let teacher = await Teacher.findOne({ clerkUserId: userId });

  if (!teacher) {
    return (
      <div className="mx-auto max-w-lg p-8 space-y-4">
        <h1 className="text-xl font-semibold">Not linked yet</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Your coordinator must add you to a grade and attach your Clerk
          account (coming in coordinator dashboard). Until then, browse the
          public grade board.
        </p>
        <Link href="/" className="text-sm underline">
          Back to {APP_NAME}
        </Link>
      </div>
    );
  }

  const plain = {
    id: String(teacher._id),
    name: teacher.name,
    room: teacher.room ?? "",
    giftEmail: teacher.giftEmail ?? email,
    coffee: teacher.coffee ?? "",
    sweetTreat: teacher.sweetTreat ?? "",
    lunchSpot: teacher.lunchSpot ?? "",
    favoriteStore: teacher.favoriteStore ?? "",
    favoriteColor: teacher.favoriteColor ?? "",
    dietaryNotes: teacher.dietaryNotes ?? "",
    wishlistUrl: teacher.wishlistUrl ?? "",
    funFact: teacher.funFact ?? "",
  };

  return (
    <div className="mx-auto w-full max-w-lg p-4 py-8">
      <Link href="/" className="text-xs text-muted-foreground hover:underline">
        {APP_NAME}
      </Link>
      <h1 className="mt-2 text-xl font-semibold">Your favorite things</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Parents see this on your grade board. Update anytime.
      </p>
      <TeacherProfileForm initial={plain} />
    </div>
  );
}