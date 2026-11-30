import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { requireFtAdmin } from "@/lib/api-auth";
import { describeUserAccess } from "@/lib/access-summary";
import { getDataDbName } from "@/lib/data-db";
import { School } from "@/models/School";
import { User, type ISchoolAccess } from "@/models/User";

export async function GET() {
  const authResult = await requireFtAdmin();
  if (authResult instanceof NextResponse) return authResult;

  await connectDb();
  const [users, schools] = await Promise.all([
    User.find()
      .sort({ email: 1 })
      .select("email name schoolAccess platformRoles")
      .lean(),
    School.find().select("name").lean(),
  ]);

  const schoolNamesById = Object.fromEntries(
    schools.map((s) => [String(s._id), s.name]),
  );

  return NextResponse.json({
    database: getDataDbName(),
    users: users.map((u) => {
      const record = {
        platformRoles: u.platformRoles,
        schoolAccess: u.schoolAccess,
      };
      return {
        id: String(u._id),
        email: u.email,
        name: u.name ?? "",
        platformRoles: u.platformRoles ?? { ft_admin: false },
        schoolAccess: (u.schoolAccess ?? []).map((a: ISchoolAccess) => ({
          schoolId: String(a.schoolId),
          roles: a.roles,
          status: a.status,
        })),
        accessSummary: describeUserAccess(record, schoolNamesById),
      };
    }),
  });
}