"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TeacherFormState } from "./actions";

export function TeacherProfileForm({
  initial,
}: {
  initial: TeacherFormState;
}) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await fetch("/api/teacher/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state),
    });
    setSaving(false);
    if (!res.ok) {
      setError("Could not save. Try again.");
      return;
    }
    router.refresh();
  }

  function field<K extends keyof TeacherFormState>(key: K, label: string, multiline = false) {
    const value = state[key];
    return (
      <div className="space-y-1.5">
        <Label htmlFor={key}>{label}</Label>
        {multiline ? (
          <Textarea
            id={key}
            rows={2}
            value={value}
            onChange={(e) => setState((s) => ({ ...s, [key]: e.target.value }))}
          />
        ) : (
          <Input
            id={key}
            value={value}
            onChange={(e) => setState((s) => ({ ...s, [key]: e.target.value }))}
          />
        )}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {field("coffee", "Coffee order")}
      {field("sweetTreat", "Sweet treat")}
      {field("lunchSpot", "Lunch spot")}
      {field("favoriteStore", "Favorite store (gift cards)")}
      {field("favoriteColor", "Favorite color")}
      {field("dietaryNotes", "Dietary notes", true)}
      {field("giftEmail", "Email for digital gifts")}
      {field("wishlistUrl", "Wishlist link (products, not gift cards)")}
      {field("funFact", "Fun fact", true)}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Button type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}