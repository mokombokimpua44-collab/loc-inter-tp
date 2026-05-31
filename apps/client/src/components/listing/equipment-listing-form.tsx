"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import {
  BTP_LISTING_CATEGORIES,
  categoryLabel,
} from "@/lib/listing/btp-categories";
import {
  CONDITION_OPTIONS,
  equipmentListingSchema,
  type EquipmentListingFormValues,
} from "@/lib/listing/equipment-form-schema";
import { slugifyTitle, uniqueSlugPart } from "@/lib/listing/slug";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ListingPhotoManager,
  draftUrlsToPhotoItems,
  listingPhotosToDraftUrls,
  type ListingPhotoItem,
} from "@/components/listing/listing-photo-manager";
import { cn } from "@/lib/utils";

const DRAFT_PREFIX = "locinter-equipment-draft-v1:";

function draftKey(userId: string) {
  return `${DRAFT_PREFIX}${userId}`;
}

function eachAvailabilityDay(startIso: string, endIso: string): string[] {
  const out: string[] = [];
  const cur = new Date(`${startIso}T12:00:00`);
  const end = new Date(`${endIso}T12:00:00`);
  let n = 0;
  while (cur <= end && n < 400) {
    out.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
    n += 1;
  }
  return out;
}

function fieldRing(err?: boolean) {
  return cn(
    err && "!border-accent-orange ring-2 ring-accent-orange/45"
  );
}

type Props = {
  tenantId: string;
  userId: string;
  defaultAgencyId: string;
  agencies: { id: string; nom: string }[];
};

export function EquipmentListingForm({
  tenantId,
  userId,
  defaultAgencyId,
  agencies,
}: Props) {
  const router = useRouter();
  const [photos, setPhotos] = useState<ListingPhotoItem[]>([]);
  const photosRef = useRef(photos);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    reset,
    getValues,
  } = useForm<EquipmentListingFormValues>({
    resolver: zodResolver(
      equipmentListingSchema
    ) as Resolver<EquipmentListingFormValues>,
    defaultValues: {
      title: "",
      category: "btp",
      description: "",
      price_per_day_eur: 0,
      deposit_eur: 0,
      location_city: "",
      location_lat: undefined,
      location_lng: undefined,
      availability_start: "",
      availability_end: "",
      condition_grade: "bon",
      eco_label: false,
      agence_id: defaultAgencyId,
    },
  });

  const restoreDraft = useCallback(() => {
    try {
      const raw = localStorage.getItem(draftKey(userId));
      if (!raw) return;
      const data = JSON.parse(raw) as EquipmentListingFormValues & {
        _imageUrls?: string[];
      };
      const { _imageUrls, ...values } = data;
      reset(values);
      if (_imageUrls?.length) {
        setPhotos(draftUrlsToPhotoItems(_imageUrls.slice(0, 10)));
      }
    } catch {
      /* ignore */
    }
  }, [reset, userId]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      restoreDraft();
    }, 0);
    return () => window.clearTimeout(t);
  }, [restoreDraft]);

  useEffect(() => {
    const id = window.setInterval(() => {
      try {
        const v = getValues();
        const draft = {
          ...v,
          _imageUrls: listingPhotosToDraftUrls(photosRef.current),
        };
        localStorage.setItem(draftKey(userId), JSON.stringify(draft));
      } catch {
        /* ignore */
      }
    }, 30_000);
    return () => window.clearInterval(id);
  }, [getValues, userId]);

  async function uploadOne(file: File): Promise<string> {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "equipment");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = (await res.json()) as { publicUrl?: string; error?: string };
    if (!res.ok) throw new Error(data.error ?? "Échec envoi photo");
    return data.publicUrl as string;
  }

  const onValid = async (values: EquipmentListingFormValues) => {
    setSubmitting(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Session expirée — reconnectez-vous");
        return;
      }

      const imageUrls: string[] = [];
      for (const p of photos) {
        if (p.kind === "url") imageUrls.push(p.url);
        else imageUrls.push(await uploadOne(p.file));
      }

      const baseSlug = slugifyTitle(values.title) || "annonce";
      let slug = `${baseSlug}-${uniqueSlugPart()}`;
      let inserted: { id: string; slug: string } | null = null;

      for (let attempt = 0; attempt < 4 && !inserted; attempt++) {
        const row = {
          tenant_id: tenantId,
          owner_id: user.id,
          slug,
          title: values.title,
          description: values.description,
          category: values.category,
          subcategory: categoryLabel(values.category),
          price_per_day_cents: Math.round(values.price_per_day_eur * 100),
          deposit_cents: Math.round(values.deposit_eur * 100),
          agence_id: values.agence_id,
          images: imageUrls,
          specs: {
            condition: values.condition_grade,
            eco_label: values.eco_label ? "1" : "0",
          },
          stock_status: "available" as const,
          is_published: true,
          location_city: values.location_city,
          location_lat: values.location_lat ?? null,
          location_lng: values.location_lng ?? null,
          availability_start: values.availability_start,
          availability_end: values.availability_end,
          condition_grade: values.condition_grade,
          eco_label: values.eco_label,
        };

        const { data, error } = await supabase
          .from("tools")
          .insert(row)
          .select("id, slug")
          .single();

        if (!error && data) {
          inserted = data;
          break;
        }
        const msg = error?.message ?? "";
        if (
          msg.includes("duplicate") ||
          msg.includes("unique") ||
          error?.code === "23505"
        ) {
          slug = `${baseSlug}-${uniqueSlugPart()}`;
          continue;
        }
        toast.error(msg || "Impossible d’enregistrer l’annonce");
        return;
      }

      if (!inserted) {
        toast.error("Impossible de générer un identifiant unique");
        return;
      }

      const days = eachAvailabilityDay(
        values.availability_start,
        values.availability_end
      );
      if (days.length) {
        const rows = days.map((d) => ({
          tool_id: inserted!.id,
          d,
          status: "full" as const,
        }));
        const { error: availErr } = await supabase
          .from("tool_date_availability")
          .upsert(rows, { onConflict: "tool_id,d" });
        if (availErr) {
          console.warn(availErr);
        }
      }

      localStorage.removeItem(draftKey(userId));
      toast.success("Annonce publiée !");
      router.push(`/outil/${inserted.slug}`);
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur inattendue");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onValid)}
      className="mx-auto max-w-3xl space-y-8 pb-16"
      noValidate
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Nouvelle annonce
          </h1>
          <p className="text-muted-foreground mt-1 text-base">
            Mode terrain : champs larges, brouillon auto toutes les 30 s.
          </p>
        </div>
        <Button type="button" variant="outline" className="min-h-12" asChild>
          <Link href="/dashboard/loueur">Retour</Link>
        </Button>
      </div>

      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold">Informations</h2>
        <div className="space-y-2">
          <Label htmlFor="title" className="text-base">
            Titre <span className="text-accent-orange">*</span>
          </Label>
          <Input
            id="title"
            className={cn(
              "min-h-14 px-4 text-lg md:text-lg",
              fieldRing(!!errors.title)
            )}
            aria-invalid={!!errors.title}
            {...register("title")}
          />
          {errors.title ? (
            <p className="text-base font-medium text-accent-orange">
              {errors.title.message}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="category" className="text-base">
              Catégorie BTP <span className="text-accent-orange">*</span>
            </Label>
            <select
              id="category"
              className={cn(
                "min-h-14 w-full rounded-lg border border-input bg-background px-3 text-lg outline-none",
                "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40",
                fieldRing(!!errors.category)
              )}
              aria-invalid={!!errors.category}
              {...register("category")}
            >
              {BTP_LISTING_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            {errors.category ? (
              <p className="text-base font-medium text-accent-orange">
                {errors.category.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="description" className="text-base">
              Description <span className="text-accent-orange">*</span>
            </Label>
            <Textarea
              id="description"
              rows={5}
              className={cn(
                "min-h-36 px-4 py-3 text-lg md:text-lg",
                fieldRing(!!errors.description)
              )}
              aria-invalid={!!errors.description}
              {...register("description")}
            />
            {errors.description ? (
              <p className="text-base font-medium text-accent-orange">
                {errors.description.message}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold">Tarifs</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="price" className="text-base">
              Prix / jour (€) <span className="text-accent-orange">*</span>
            </Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              min={0}
              inputMode="decimal"
              className={cn(
                "min-h-14 px-4 text-lg",
                fieldRing(!!errors.price_per_day_eur)
              )}
              aria-invalid={!!errors.price_per_day_eur}
              {...register("price_per_day_eur")}
            />
            {errors.price_per_day_eur ? (
              <p className="text-base font-medium text-accent-orange">
                {errors.price_per_day_eur.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="deposit" className="text-base">
              Caution / dépôt (€) <span className="text-accent-orange">*</span>
            </Label>
            <Input
              id="deposit"
              type="number"
              step="0.01"
              min={0}
              inputMode="decimal"
              className={cn(
                "min-h-14 px-4 text-lg",
                fieldRing(!!errors.deposit_eur)
              )}
              aria-invalid={!!errors.deposit_eur}
              {...register("deposit_eur")}
            />
            {errors.deposit_eur ? (
              <p className="text-base font-medium text-accent-orange">
                {errors.deposit_eur.message}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold">Localisation</h2>
        <div className="space-y-2">
          <Label htmlFor="city" className="text-base">
            Ville <span className="text-accent-orange">*</span>
          </Label>
          <Input
            id="city"
            className={cn(
              "min-h-14 px-4 text-lg",
              fieldRing(!!errors.location_city)
            )}
            aria-invalid={!!errors.location_city}
            {...register("location_city")}
          />
          {errors.location_city ? (
            <p className="text-base font-medium text-accent-orange">
              {errors.location_city.message}
            </p>
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="lat" className="text-base">
              GPS latitude (optionnel)
            </Label>
            <Input
              id="lat"
              type="number"
              step="any"
              inputMode="decimal"
              className={cn(
                "min-h-14 px-4 text-lg",
                fieldRing(!!errors.location_lat)
              )}
              aria-invalid={!!errors.location_lat}
              {...register("location_lat")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lng" className="text-base">
              GPS longitude (optionnel)
            </Label>
            <Input
              id="lng"
              type="number"
              step="any"
              inputMode="decimal"
              className={cn(
                "min-h-14 px-4 text-lg",
                fieldRing(!!errors.location_lng)
              )}
              aria-invalid={!!errors.location_lng}
              {...register("location_lng")}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="agence_id" className="text-base">
            Point de retrait / agence <span className="text-accent-orange">*</span>
          </Label>
          <select
            id="agence_id"
            className={cn(
              "min-h-14 w-full rounded-lg border border-input bg-background px-3 text-lg",
              fieldRing(!!errors.agence_id)
            )}
            aria-invalid={!!errors.agence_id}
            {...register("agence_id")}
          >
            {agencies.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nom}
              </option>
            ))}
          </select>
          {errors.agence_id ? (
            <p className="text-base font-medium text-accent-orange">
              {errors.agence_id.message}
            </p>
          ) : null}
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold">Disponibilité</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="start" className="text-base">
              Du <span className="text-accent-orange">*</span>
            </Label>
            <Input
              id="start"
              type="date"
              className={cn(
                "min-h-14 px-4 text-lg",
                fieldRing(!!errors.availability_start)
              )}
              aria-invalid={!!errors.availability_start}
              {...register("availability_start")}
            />
            {errors.availability_start ? (
              <p className="text-base font-medium text-accent-orange">
                {errors.availability_start.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="end" className="text-base">
              Au <span className="text-accent-orange">*</span>
            </Label>
            <Input
              id="end"
              type="date"
              className={cn(
                "min-h-14 px-4 text-lg",
                fieldRing(!!errors.availability_end)
              )}
              aria-invalid={!!errors.availability_end}
              {...register("availability_end")}
            />
            {errors.availability_end ? (
              <p className="text-base font-medium text-accent-orange">
                {errors.availability_end.message}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold">État & labels</h2>
        <div className="space-y-2">
          <Label htmlFor="condition_grade" className="text-base">
            État <span className="text-accent-orange">*</span>
          </Label>
          <select
            id="condition_grade"
            className={cn(
              "min-h-14 w-full rounded-lg border border-input bg-background px-3 text-lg",
              fieldRing(!!errors.condition_grade)
            )}
            aria-invalid={!!errors.condition_grade}
            {...register("condition_grade")}
          >
            {CONDITION_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          {errors.condition_grade ? (
            <p className="text-base font-medium text-accent-orange">
              {errors.condition_grade.message}
            </p>
          ) : null}
        </div>
        <div className="flex min-h-14 items-center gap-3 rounded-lg border border-input bg-background px-4 py-3">
          <Controller
            name="eco_label"
            control={control}
            render={({ field }) => (
              <Checkbox
                checked={field.value}
                onCheckedChange={(v) => field.onChange(v === true)}
                className="size-6"
              />
            )}
          />
          <Label className="cursor-pointer text-base font-normal">
            Label éco / faible émission (RE2020, matériel électrique, etc.)
          </Label>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold">Photos</h2>
        <ListingPhotoManager
          items={photos}
          onChange={setPhotos}
          disabled={submitting}
        />
      </section>

      <div className="flex flex-wrap gap-3">
        <Button
          type="submit"
          variant="cta"
          className="min-h-14 flex-1 px-8 text-lg font-semibold sm:flex-none"
          disabled={submitting}
        >
          {submitting ? "Publication…" : "Publier l’annonce"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="min-h-14 text-lg"
          disabled={submitting}
          onClick={() => {
            try {
              const v = getValues();
              localStorage.setItem(
                draftKey(userId),
                JSON.stringify({
                  ...v,
                  _imageUrls: listingPhotosToDraftUrls(photosRef.current),
                })
              );
              toast.success("Brouillon enregistré");
            } catch {
              toast.error("Impossible d’enregistrer");
            }
          }}
        >
          Sauver maintenant
        </Button>
      </div>
    </form>
  );
}
