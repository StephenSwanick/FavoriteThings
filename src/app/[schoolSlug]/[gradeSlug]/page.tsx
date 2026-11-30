import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDb } from "@/lib/db";
import { School } from "@/models/School";
import { Grade } from "@/models/Grade";
import { Teacher } from "@/models/Teacher";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_NAME } from "@/lib/config";

type PageProps = {
  params: Promise<{ schoolSlug: string; gradeSlug: string }>;
};

export default async function GradeBoardPage({ params }: PageProps) {
  const { schoolSlug, gradeSlug } = await params;

  try {
    await connectDb();
  } catch {
    return (
      <div className="p-8 max-w-lg mx-auto text-sm text-muted-foreground">
        Set <code>MONGODB_URI</code> in <code>.env</code> and run{" "}
        <code>npm run seed</code>.
      </div>
    );
  }

  const school = await School.findOne({ slug: schoolSlug }).lean();
  if (!school) notFound();

  const grade = await Grade.findOne({
    schoolId: school._id,
    slug: gradeSlug,
  }).lean();
  if (!grade) notFound();

  const teachers = await Teacher.find({ gradeId: grade._id })
    .sort({ name: 1 })
    .lean();

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b px-4 py-4">
        <Link href="/" className="text-xs text-muted-foreground hover:underline">
          {APP_NAME}
        </Link>
        <h1 className="mt-1 text-xl font-semibold">{grade.name}</h1>
        <p className="text-sm text-muted-foreground">{school.name}</p>
      </header>

      <ul className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
        {teachers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No teachers yet.</p>
        ) : (
          teachers.map((t) => (
            <li key={String(t._id)}>
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">
                      {t.name}
                      {t.room ? (
                        <span className="font-normal text-muted-foreground">
                          {" "}
                          · {t.room}
                        </span>
                      ) : null}
                    </CardTitle>
                    {t.treatDelivered ? (
                      <Badge variant="secondary">Treat delivered</Badge>
                    ) : t.treatParentName ? (
                      <Badge>Treat claimed</Badge>
                    ) : (
                      <Badge variant="outline">Needs treat</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  {t.coffee ? (
                    <p>
                      <span className="text-muted-foreground">Coffee: </span>
                      {t.coffee}
                    </p>
                  ) : null}
                  {t.favoriteStore ? (
                    <p>
                      <span className="text-muted-foreground">Store: </span>
                      {t.favoriteStore}
                    </p>
                  ) : null}
                  {t.dietaryNotes ? (
                    <p>
                      <span className="text-muted-foreground">Dietary: </span>
                      {t.dietaryNotes}
                    </p>
                  ) : null}
                  {t.treatParentName ? (
                    <p className="text-muted-foreground">
                      This week: {t.treatDescription ?? "Treat"} (
                      {t.treatParentName})
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}