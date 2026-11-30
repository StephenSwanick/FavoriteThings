import "dotenv/config";
import { connectDb } from "../src/lib/db";
import { School } from "../src/models/School";
import { Grade } from "../src/models/Grade";
import { Teacher } from "../src/models/Teacher";

async function main() {
  await connectDb();

  const school =
    (await School.findOne({ slug: "oakwood" })) ??
    (await School.create({
      name: "Oakwood Elementary",
      slug: "oakwood",
    }));

  const grade =
    (await Grade.findOne({ schoolId: school._id, slug: "third-grade" })) ??
    (await Grade.create({
      schoolId: school._id,
      name: "3rd Grade",
      slug: "third-grade",
      joinCode: "OAK3",
    }));

  const teachers = [
    {
      name: "Ms. Rivera",
      room: "12",
      coffee: "Dunkin iced latte, oat milk, no sugar",
      favoriteStore: "Target",
      dietaryNotes: "Nut-free treats only",
      sweetTreat: "Dark chocolate",
    },
    {
      name: "Mr. Chen",
      room: "14",
      coffee: "Black coffee",
      favoriteStore: "Starbucks",
      lunchSpot: "Panera — Fuji apple salad",
    },
  ];

  for (const t of teachers) {
    await Teacher.findOneAndUpdate(
      { gradeId: grade._id, name: t.name },
      { ...t, schoolId: school._id, gradeId: grade._id },
      { upsert: true, new: true },
    );
  }

  console.log("Seed complete.");
  console.log("Grade board: /oakwood/third-grade");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});