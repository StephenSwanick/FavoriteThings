"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type RecipientFavoritesInitial = {
  id: string;
  displayName: string;
  coffee?: string;
  sweetTreat?: string;
  lunchSpot?: string;
  favoriteStore?: string;
  favoriteColor?: string;
  dietaryNotes?: string;
  wishlistUrl?: string;
  funFact?: string;
  room?: string;
  giftEmail?: string;
};

const FIELDS: {
  key: keyof RecipientFavoritesInitial;
  label: string;
  multiline?: boolean;
}[] = [
  { key: "displayName", label: "Display name" },
  { key: "room", label: "Room" },
  { key: "giftEmail", label: "Gift email" },
  { key: "coffee", label: "Coffee" },
  { key: "sweetTreat", label: "Sweet treat" },
  { key: "lunchSpot", label: "Lunch spot" },
  { key: "favoriteStore", label: "Favorite store" },
  { key: "favoriteColor", label: "Favorite color" },
  { key: "wishlistUrl", label: "Wishlist URL" },
  { key: "dietaryNotes", label: "Dietary notes", multiline: true },
  { key: "funFact", label: "Fun fact", multiline: true },
];

export function RecipientFavoritesForm({
  initial,
}: {
  initial: RecipientFavoritesInitial;
}) {
  const [values, setValues] = useState(initial);
  const [message, setMessage] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setMessage(undefined);
    setError(undefined);
    try {
      const res = await fetch(`/api/recipients/${initial.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setMessage("Favorites saved.");
      setValues((v) => ({ ...v, displayName: data.displayName ?? v.displayName }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>My favorites</CardTitle>
        <CardDescription>
          Parents and coordinators use this list when planning gifts and notes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map(({ key, label, multiline }) => (
              <div key={key} className="space-y-2 sm:col-span-1">
                <Label htmlFor={key}>{label}</Label>
                {multiline ? (
                  <Textarea
                    id={key}
                    value={(values[key] as string) ?? ""}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, [key]: e.target.value }))
                    }
                  />
                ) : (
                  <Input
                    id={key}
                    value={(values[key] as string) ?? ""}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, [key]: e.target.value }))
                    }
                    required={key === "displayName"}
                  />
                )}
              </div>
            ))}
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save favorites"}
          </Button>
          {message && (
            <p className="text-sm text-muted-foreground">{message}</p>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </form>
      </CardContent>
    </Card>
  );
}