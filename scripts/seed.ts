import "dotenv/config";
import { connectDb } from "../src/lib/db";
import { School } from "../src/models/School";
import { Grade } from "../src/models/Grade";

async function main() {
  await connectDb();

  let school = await School.findOne({ slug: "oakwood" });
  if (!school) {
    school = await School.create({
      name: "Oakwood Elementary",
      slug: "oakwood",
    });
    console.log("Created school:", school.name);
  } else {
    console.log("School already exists:", school.name);
  }

  let grade = await Grade.findOne({
    schoolId: school._id,
    slug: "third-grade",
  });
  if (!grade) {
    grade = await Grade.create({
      schoolId: school._id,
      name: "Third Grade",
      slug: "third-grade",
      joinCode: "OAK3RD",
    });
    console.log("Created grade:", grade.name);
  } else {
    console.log("Grade already exists:", grade.name);
  }
}

main()
  .then(() => {
    console.log("Seed complete.");
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
