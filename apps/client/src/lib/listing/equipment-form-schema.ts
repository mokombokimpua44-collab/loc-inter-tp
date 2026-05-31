import { z } from "zod";
import type { ToolCategory } from "@/lib/database.types";

export const LISTING_CATEGORY_VALUES = [
  "btp",
  "nacelle_elevateur",
  "terrassement",
  "compactage",
  "beton_mortier",
  "energie_air",
  "echafaudage",
  "manutention",
  "decoupe_percage",
  "forage",
  "aspiration_nettoyage",
  "plomberie",
  "autre",
] as const satisfies readonly ToolCategory[];

const categoryEnum = z.enum(LISTING_CATEGORY_VALUES);

const conditionEnum = z.enum([
  "neuf",
  "tres_bon",
  "bon",
  "usage_chantier",
  "a_restaurer",
]);

const optionalCoord = z.preprocess(
  (v) => (v === "" || v == null ? undefined : v),
  z.coerce.number().finite().optional()
);

export const equipmentListingSchema = z
  .object({
    title: z.string().min(3, "Titre trop court"),
    category: categoryEnum,
    description: z.string().min(10, "Décrivez le matériel (10 caractères min.)"),
    price_per_day_eur: z.coerce
      .number()
      .refine((n) => Number.isFinite(n) && n > 0, "Prix / jour requis (€)"),
    deposit_eur: z.coerce
      .number()
      .refine((n) => Number.isFinite(n) && n >= 0, "Caution invalide"),
    location_city: z.string().min(2, "Ville requise"),
    location_lat: optionalCoord,
    location_lng: optionalCoord,
    availability_start: z.string().min(1, "Date de début requise"),
    availability_end: z.string().min(1, "Date de fin requise"),
    condition_grade: conditionEnum,
    eco_label: z.boolean(),
    agence_id: z.string().uuid("Agence requise"),
  })
  .superRefine((data, ctx) => {
    const a = Date.parse(data.availability_start);
    const b = Date.parse(data.availability_end);
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      ctx.addIssue({
        code: "custom",
        message: "Dates invalides",
        path: ["availability_end"],
      });
      return;
    }
    if (b < a) {
      ctx.addIssue({
        code: "custom",
        message: "La fin doit être après le début",
        path: ["availability_end"],
      });
    }
  });

export type EquipmentListingFormValues = z.infer<typeof equipmentListingSchema>;

export const CONDITION_OPTIONS: { value: z.infer<typeof conditionEnum>; label: string }[] =
  [
    { value: "neuf", label: "Neuf / quasi neuf" },
    { value: "tres_bon", label: "Très bon état" },
    { value: "bon", label: "Bon état" },
    { value: "usage_chantier", label: "Usage chantier (marques d’usage)" },
    { value: "a_restaurer", label: "À restaurer / pour pièces" },
  ];
