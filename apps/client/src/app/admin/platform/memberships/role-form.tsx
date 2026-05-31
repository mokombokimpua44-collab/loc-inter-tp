"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function MembershipRoleForm({
  membershipId,
  currentSlug,
  roleOptions,
}: {
  membershipId: string;
  currentSlug: string;
  roleOptions: string[];
}) {
  const router = useRouter();
  const [value, setValue] = useState(currentSlug);
  const [loading, setLoading] = useState(false);

  async function save() {
    if (value === currentSlug) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/memberships", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ membershipId, roleSlug: value }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(body.error ?? "Échec");
      }
      toast.success("Rôle mis à jour");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={value}
        onValueChange={(v) => {
          if (v) setValue(v);
        }}
      >
        <SelectTrigger className="w-[140px] h-8 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {roleOptions.map((r) => (
            <SelectItem key={r} value={r}>
              {r}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="button" size="sm" variant="secondary" disabled={loading} onClick={() => void save()}>
        Enregistrer
      </Button>
    </div>
  );
}
