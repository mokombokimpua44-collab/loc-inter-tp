export type ChantierPrefill = {
  q?: string;
  ville?: string;
  start?: string;
  end?: string;
};

export function buildReserveMessage(title: string, chantier?: ChantierPrefill) {
  const bits: string[] = [`Je cherche à louer "${title}".`];
  if (chantier?.q?.trim()) bits.push(`Recherche catalogue : ${chantier.q.trim()}.`);
  if (chantier?.ville?.trim()) bits.push(`Ville / zone : ${chantier.ville.trim()}.`);
  if (chantier?.start && chantier?.end) {
    bits.push(`Dates souhaitées : ${chantier.start} au ${chantier.end}.`);
  } else if (chantier?.start) {
    bits.push(`Début souhaité : ${chantier.start}.`);
  }
  bits.push("Contact : téléphone ou email.");
  return bits.join(" ");
}
