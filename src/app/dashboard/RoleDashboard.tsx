"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  APP_ROLES,
  ROLE_LABELS,
  type AppRole,
} from "@/lib/roles";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";

const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  ft_admin: "Manage app-wide settings and assign roles to users by email.",
  school_admin: "Oversee schools, policies, and coordinators for your district.",
  coordinator: "Create schools, grades, and recipient profiles for your community.",
  parent: "Browse grade rosters and view favorite-things lists for gift ideas.",
  recipient:
    "Keep your favorite treats, colors, and notes up to date for parents.",
};

type SchoolOption = { id: string; name: string; slug: string };
type GradeOption = {
  id: string;
  schoolId: string;
  name: string;
  slug: string;
  joinCode: string;
};

export type RoleDashboardProps = {
  roles: AppRole[];
  userId: string;
  clerkUserId: string;
};

function StatusMessage({ message, error }: { message?: string; error?: string }) {
  if (!message && !error) return null;
  return (
    <p
      className={`text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}
    >
      {error ?? message}
    </p>
  );
}

function StubPanel({ role }: { role: AppRole }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{ROLE_LABELS[role]}</CardTitle>
        <CardDescription>{ROLE_DESCRIPTIONS[role]}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          This workspace is a preview. Role-specific tools will expand here as
          the product grows.
        </p>
      </CardContent>
    </Card>
  );
}

function FtAdminPanel() {
  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState<AppRole[]>([]);
  const [message, setMessage] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [pending, setPending] = useState(false);

  function toggleRole(role: AppRole) {
    setSelected((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setMessage(undefined);
    setError(undefined);
    try {
      const res = await fetch("/api/users/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, roles: selected }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setMessage(`Updated roles for ${data.email}`);
      setEmail("");
      setSelected([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{ROLE_LABELS.ft_admin}</CardTitle>
        <CardDescription>{ROLE_DESCRIPTIONS.ft_admin}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ft-admin-email">User email</Label>
            <Input
              id="ft-admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="teacher@school.edu"
            />
          </div>
          <div className="space-y-2">
            <Label>Roles</Label>
            <div className="flex flex-col gap-2">
              {APP_ROLES.map((role) => (
                <label
                  key={role}
                  className="flex items-center gap-2 text-sm cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(role)}
                    onChange={() => toggleRole(role)}
                    className="size-4 rounded border-input"
                  />
                  {ROLE_LABELS[role]}
                </label>
              ))}
            </div>
          </div>
          <Button type="submit" disabled={pending || selected.length === 0}>
            {pending ? "Saving…" : "Save roles"}
          </Button>
          <StatusMessage message={message} error={error} />
        </form>
      </CardContent>
    </Card>
  );
}

function CoordinatorPanel() {
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [grades, setGrades] = useState<GradeOption[]>([]);
  const [schoolName, setSchoolName] = useState("");
  const [schoolSlug, setSchoolSlug] = useState("");
  const [gradeSchoolId, setGradeSchoolId] = useState("");
  const [gradeName, setGradeName] = useState("");
  const [gradeSlug, setGradeSlug] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [recipientGradeId, setRecipientGradeId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [recipientType, setRecipientType] = useState("teacher");
  const [favorites, setFavorites] = useState({
    coffee: "",
    sweetTreat: "",
    lunchSpot: "",
    favoriteStore: "",
    favoriteColor: "",
    dietaryNotes: "",
    wishlistUrl: "",
    funFact: "",
  });
  const [status, setStatus] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();

  const refreshSchools = useCallback(async () => {
    const res = await fetch("/api/schools");
    if (res.ok) setSchools(await res.json());
  }, []);

  const refreshGrades = useCallback(async (schoolId?: string) => {
    const url = schoolId
      ? `/api/grades?schoolId=${encodeURIComponent(schoolId)}`
      : "/api/grades";
    const res = await fetch(url);
    if (res.ok) setGrades(await res.json());
  }, []);

  useEffect(() => {
    void refreshSchools();
    void refreshGrades();
  }, [refreshSchools, refreshGrades]);

  async function createSchool(e: React.FormEvent) {
    e.preventDefault();
    setStatus(undefined);
    setError(undefined);
    const res = await fetch("/api/schools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: schoolName, slug: schoolSlug }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not create school");
      return;
    }
    setStatus(`Created school ${data.name}`);
    setSchoolName("");
    setSchoolSlug("");
    await refreshSchools();
  }

  async function createGrade(e: React.FormEvent) {
    e.preventDefault();
    setStatus(undefined);
    setError(undefined);
    const res = await fetch("/api/grades", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        schoolId: gradeSchoolId,
        name: gradeName,
        slug: gradeSlug,
        joinCode,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not create grade");
      return;
    }
    setStatus(`Created grade ${data.name}`);
    setGradeName("");
    setGradeSlug("");
    setJoinCode("");
    await refreshGrades(gradeSchoolId);
  }

  async function createRecipient(e: React.FormEvent) {
    e.preventDefault();
    setStatus(undefined);
    setError(undefined);
    const res = await fetch("/api/recipients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName,
        recipientType,
        gradeId: recipientGradeId,
        ...favorites,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not create recipient");
      return;
    }
    setStatus(`Created recipient ${data.displayName}`);
    setDisplayName("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{ROLE_LABELS.coordinator}</CardTitle>
        <CardDescription>{ROLE_DESCRIPTIONS.coordinator}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <form onSubmit={createSchool} className="space-y-3">
          <p className="font-medium text-sm">Create school</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="school-name">Name</Label>
              <Input
                id="school-name"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="school-slug">Slug</Label>
              <Input
                id="school-slug"
                value={schoolSlug}
                onChange={(e) => setSchoolSlug(e.target.value)}
                required
              />
            </div>
          </div>
          <Button type="submit">Create school</Button>
        </form>

        <Separator />

        <form onSubmit={createGrade} className="space-y-3">
          <p className="font-medium text-sm">Create grade</p>
          <div className="space-y-2">
            <Label htmlFor="grade-school">School</Label>
            <select
              id="grade-school"
              className="flex h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
              value={gradeSchoolId}
              onChange={(e) => {
                setGradeSchoolId(e.target.value);
                void refreshGrades(e.target.value);
              }}
              required
            >
              <option value="">Select school…</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="grade-name">Name</Label>
              <Input
                id="grade-name"
                value={gradeName}
                onChange={(e) => setGradeName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="grade-slug">Slug</Label>
              <Input
                id="grade-slug"
                value={gradeSlug}
                onChange={(e) => setGradeSlug(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="join-code">Join code</Label>
              <Input
                id="join-code"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                required
              />
            </div>
          </div>
          <Button type="submit">Create grade</Button>
        </form>

        <Separator />

        <form onSubmit={createRecipient} className="space-y-3">
          <p className="font-medium text-sm">Create recipient</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="recipient-name">Display name</Label>
              <Input
                id="recipient-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="recipient-type">Type</Label>
              <select
                id="recipient-type"
                className="flex h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
                value={recipientType}
                onChange={(e) => setRecipientType(e.target.value)}
              >
                <option value="teacher">Teacher</option>
                <option value="bus">Bus</option>
                <option value="aide">Aide</option>
                <option value="office">Office</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="recipient-grade">Grade</Label>
            <select
              id="recipient-grade"
              className="flex h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
              value={recipientGradeId}
              onChange={(e) => setRecipientGradeId(e.target.value)}
              required
            >
              <option value="">Select grade…</option>
              {grades.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.joinCode})
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-muted-foreground">Favorites (optional)</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(favorites) as (keyof typeof favorites)[]).map(
              (key) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={`fav-${key}`}>
                    {key === "sweetTreat"
                      ? "Sweet treat"
                      : key === "lunchSpot"
                        ? "Lunch spot"
                        : key === "favoriteStore"
                          ? "Favorite store"
                          : key === "favoriteColor"
                            ? "Favorite color"
                            : key === "dietaryNotes"
                              ? "Dietary notes"
                              : key === "wishlistUrl"
                                ? "Wishlist URL"
                                : key === "funFact"
                                  ? "Fun fact"
                                  : "Coffee"}
                  </Label>
                  {key === "dietaryNotes" || key === "funFact" ? (
                    <Textarea
                      id={`fav-${key}`}
                      value={favorites[key]}
                      onChange={(e) =>
                        setFavorites((f) => ({ ...f, [key]: e.target.value }))
                      }
                    />
                  ) : (
                    <Input
                      id={`fav-${key}`}
                      value={favorites[key]}
                      onChange={(e) =>
                        setFavorites((f) => ({ ...f, [key]: e.target.value }))
                      }
                    />
                  )}
                </div>
              ),
            )}
          </div>
          <Button type="submit">Create recipient</Button>
        </form>

        <StatusMessage message={status} error={error} />
      </CardContent>
    </Card>
  );
}

function RecipientPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{ROLE_LABELS.recipient}</CardTitle>
        <CardDescription>{ROLE_DESCRIPTIONS.recipient}</CardDescription>
      </CardHeader>
      <CardContent>
        <Link
          href="/dashboard/recipient/favorites"
          className={cn(buttonVariants())}
        >
          Edit my favorites
        </Link>
      </CardContent>
    </Card>
  );
}

function RolePanel({ role }: { role: AppRole }) {
  switch (role) {
    case "ft_admin":
      return <FtAdminPanel />;
    case "coordinator":
      return <CoordinatorPanel />;
    case "recipient":
      return <RecipientPanel />;
    default:
      return <StubPanel role={role} />;
  }
}

export function RoleDashboard({ roles }: RoleDashboardProps) {
  const uniqueRoles = [...new Set(roles)];

  if (uniqueRoles.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No roles assigned</CardTitle>
          <CardDescription>
            Contact your school coordinator to get access.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (uniqueRoles.length === 1) {
    return <RolePanel role={uniqueRoles[0]} />;
  }

  return (
    <Tabs defaultValue={uniqueRoles[0]}>
      <TabsList>
        {uniqueRoles.map((role) => (
          <TabsTrigger key={role} value={role}>
            {ROLE_LABELS[role]}
          </TabsTrigger>
        ))}
      </TabsList>
      {uniqueRoles.map((role) => (
        <TabsContent key={role} value={role}>
          <RolePanel role={role} />
        </TabsContent>
      ))}
    </Tabs>
  );
}