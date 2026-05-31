"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function SearchBar() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [city, setCity] = useState("La Roche-sur-Yon");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  function submit() {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (category !== "all") p.set("category", category);
    if (city.trim()) p.set("ville", city.trim());
    if (start) p.set("start", start);
    if (end) p.set("end", end);
    router.push(`/catalogue?${p.toString()}`);
  }

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
        <div className="lg:col-span-2">
          <label className="text-xs font-medium text-muted-foreground">
            Recherche
          </label>
          <div className="relative mt-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="nacelle, mini-pelle, carotteuse…"
              className="pl-9"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">
            Catégorie
          </label>
          <Select
            value={category}
            onValueChange={(v) => v && setCategory(v)}
          >
            <SelectTrigger className="mt-1 w-full">
              <SelectValue placeholder="Toutes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              <SelectItem value="btp">BTP</SelectItem>
              <SelectItem value="plomberie">Plomberie</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">
            Ville / zone
          </label>
          <Input
            className="mt-1"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">
            Début
          </label>
          <Input
            className="mt-1"
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="text-xs font-medium text-muted-foreground">
              Fin
            </label>
            <Input
              className="mt-1"
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </div>
          <Button type="button" className="w-full sm:w-auto" onClick={submit}>
            Voir le catalogue
          </Button>
        </div>
      </div>
    </div>
  );
}
