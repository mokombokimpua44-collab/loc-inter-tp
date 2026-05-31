import type { ToolCategory } from "@/lib/database.types";
import { LISTING_CATEGORY_VALUES } from "@/lib/listing/equipment-form-schema";

const LABELS: Record<ToolCategory, string> = {
  btp: "BTP — général / divers",
  nacelle_elevateur: "Nacelles & élévation",
  terrassement: "Terrassement & engins",
  compactage: "Compactage",
  beton_mortier: "Béton & mortier",
  energie_air: "Énergie & air comprimé",
  echafaudage: "Échafaudages",
  manutention: "Manutention",
  decoupe_percage: "Découpe & perçage",
  forage: "Forage & carottage",
  aspiration_nettoyage: "Aspiration & nettoyage",
  plomberie: "Plomberie & chauffage",
  autre: "Autre",
};

export const BTP_LISTING_CATEGORIES: { value: ToolCategory; label: string }[] =
  LISTING_CATEGORY_VALUES.map((value) => ({
    value,
    label: LABELS[value],
  }));

export function categoryLabel(value: ToolCategory): string {
  return LABELS[value] ?? value;
}
