/**
 * Génère supabase/migrations/20260420000005_matexchange_catalog.sql
 * Inspiré des familles d'engins (type matexchange.fr), prix attractifs.
 */
import { writeFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const TENANT_VENDEE = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const TENANT_LOC = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const AG_VENDEE = [
  "44444444-4444-4444-4444-444444444401",
  "44444444-4444-4444-4444-444444444402",
  "44444444-4444-4444-4444-444444444403",
];
const AG_LOC = [
  "11111111-1111-1111-1111-111111111101",
  "11111111-1111-1111-1111-111111111102",
];

const IMG = [
  "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&q=80",
  "https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=800&q=80",
  "https://images.unsplash.com/photo-1590644368507-1d8090c8a8b0?w=800&q=80",
  "https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=800&q=80",
  "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&q=80",
  "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&q=80",
  "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&q=80",
  "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=800&q=80",
];

/** slug, titre, sous-catégorie, prix/j (centimes), description courte */
const ROWS = [
  ["bulldozer-chenilles", "Bulldozer sur chenilles", "Bulldozer", 18900, "Puissance chantier, lame standard."],
  ["camion-benne-pl-15t", "Camion benne PL 15 t", "Camion benne", 14500, "Transport granulats, benne hydraulique."],
  ["camion-benne-vl", "Camion benne VL < 3T5", "Camion benne", 8900, "Accès centre-ville, chargement VRAC."],
  ["camion-ampliroll", "Camion benne ampliroll", "Camion benne", 16500, "Polybenne, manutention rapide."],
  ["aspiratrice-terr", "Aspiratrice de terrassement", "Assainissement", 22000, "Aspiration sols et déblais."],
  ["balayeuse-indus", "Balayeuse de voirie / chantier", "Balayeuse", 9800, "Nettoyage grandes surfaces."],
  ["camion-grue-pl", "Camion grue PL", "Camion grue", 17500, "Livraison avec levage intégré."],
  ["gravillonneur", "Gravillonneur", "Enrobé", 21000, "Répartition gravillons / liants."],
  ["malaxeur-beton", "Malaxeur béton automoteur", "Béton", 13500, "Production petits volumes."],
  ["marquage-sol", "Machine marquage au sol", "Signalisation", 7200, "Traçage parking / voirie."],
  ["plateau-porte-engin", "Plateau porte-engin", "Transport", 15500, "Transport engins 6–12 t."],
  ["repandeuse-emulsion", "Répandeuse émulsion", "Enrobé", 24500, "Étalement liants."],
  ["chargeuse-pneus", "Chargeuse sur pneus", "Chargeuse", 12500, "Manutention VRAC."],
  ["chargeuse-chenilles", "Chargeuse sur chenilles", "Chargeuse", 13900, "Adhérence terrain difficile."],
  ["chargeuse-compacte-pneus", "Chargeuse compacte sur pneus", "Chargeuse", 9900, "Chantiers restreints."],
  ["chariot-fixe", "Chariot télescopique fixe", "Chariot", 8900, "Manutention palettes chantier."],
  ["chariot-variable", "Chariot télescopique portée variable", "Chariot", 10200, "Hauteur et portée étendues."],
  ["compacteur-pneus", "Compacteur sur pneus", "Compacteur", 11200, "Graves et sols meubles."],
  ["compacteur-mono", "Compacteur vibrant monocylindre", "Compacteur", 6800, "Tranchées et sols."],
  ["compacteur-tandem", "Compacteur vibrant tandem", "Compacteur", 14900, "Grande surface."],
  ["decapeuse-auto", "Décapeuse automotrice", "Décapeuse", 28900, "Terrassement finition."],
  ["finisseur-chenilles", "Finisseur sur chenilles", "Finisseur", 32000, "Enrobés larges couches."],
  ["finisseur-pneus", "Finisseur sur pneus", "Finisseur", 29500, "Souplesse et vitesse."],
  ["foreuse-ancrage", "Foreuse ancrages / micropieux", "Forage", 19800, "Fondations spéciales."],
  ["fraiseuse-chenilles", "Fraiseuse sur chenilles", "Fraiseuse", 26500, "Reprofilage enrobé."],
  ["fraiseuse-roues", "Fraiseuse sur roues", "Fraiseuse", 23800, "Urbanisme et voirie."],
  ["grue-mobile-telescopique", "Grue mobile flèche télescopique", "Grue", 22500, "Levage polyvalent."],
  ["grue-mobile-routiere", "Grue mobile routière", "Grue", 21500, "Déplacements rapides."],
  ["grue-chenilles-telescopique", "Grue sur chenilles télescopique", "Grue", 27800, "Terrains meubles."],
  ["grue-chenilles-treillis", "Grue sur chenilles treillis", "Grue", 31000, "Gros levages."],
  ["concasseur-mobile", "Concasseur mobile", "Concassage", 35000, "Recyclage gravats."],
  ["arroseuse-chantier", "Arroseuse de chantier", "Arrosage", 5900, "Réduction poussière."],
  ["pulvimixeur", "Pulvimixeur", "Stabilisation", 18500, "Sol-ciment."],
  ["mini-pelle-chenilles-1t", "Mini-pelle chenilles 1 t", "Mini-pelle", 6900, "Accès étroit, 3 godets."],
  ["mini-pelle-chenilles-3t", "Mini-pelle chenilles 3 t", "Mini-pelle", 9900, "Terrassement local."],
  ["mini-pelle-pneus", "Mini-pelle sur pneus", "Mini-pelle", 9200, "Déplacements rapides."],
  ["nacelle-araignee", "Nacelle araignée chenilles", "Nacelles", 16500, "Pente / escaliers."],
  ["nacelle-articulee-porteur", "Nacelle articulée sur porteur", "Nacelles", 14200, "Hauteur 12–16 m."],
  ["nacelle-tractee", "Nacelle articulée tractée", "Nacelles", 11800, "Remorquage léger."],
  ["nacelle-ciseaux-auto", "Nacelle ciseaux automotrice", "Nacelles", 9900, "Intérieur / dallage."],
  ["nacelle-telescopique-auto", "Nacelle télescopique automotrice", "Nacelles", 17800, "Grande hauteur."],
  ["nacelle-telescopique-porteur", "Nacelle télescopique sur porteur", "Nacelles", 15200, "Portée horizontale."],
  ["niveleuse", "Niveleuse", "Niveleuse", 21500, "Finition terrassement."],
  ["pelle-cables", "Pelle mécanique à câbles", "Pelle", 28900, "Terrassement profond."],
  ["pelle-araignee", "Pelle hydraulique araignée", "Pelle", 24800, "Démolition sélective."],
  ["pelle-cameleon", "Pelle hydraulique caméléon", "Pelle", 26500, "Rail/route."],
  ["pelle-forage", "Pelle forages et puits", "Pelle", 22500, "Brise-roche intégré."],
  ["pelle-chenilles-std", "Pelle hydraulique sur chenilles", "Pelle", 18900, "Standard 20–24 t."],
  ["pelle-chenilles-demo", "Pelle chenilles démolition", "Pelle", 23500, "Bras long, protection."],
  ["pelle-long-portee", "Pelle chenilles longue portée", "Pelle", 25500, "Déblais profonds."],
  ["pelle-pneus", "Pelle hydraulique sur pneus", "Pelle", 17500, "Manœuvrabilité."],
  ["pompe-beton-camion", "Pompe à béton sur camion", "Béton", 19500, "Projection grande hauteur."],
  ["pompe-beton-remorque", "Pompe à béton remorque", "Béton", 14800, "Chantiers moyens."],
  ["repandeur-gravillonneur", "Répandeur gravillonneur", "Enrobé", 20500, "Gravillonnage simultané."],
  ["tombereau-articule", "Tombereau articulé", "Tombereau", 16500, "Terrassement VRAC."],
  ["tombereau-rigide-4x2", "Tombereau rigide 4x2", "Tombereau", 13500, "Route et chantier."],
  ["tombereau-rigide-4x4", "Tombereau rigide 4x4", "Tombereau", 14900, "Accès difficile."],
  ["tombereau-chenilles", "Tombereau sur chenilles", "Tombereau", 22500, "Terrain très meuble."],
  ["tracteur-benne", "Tracteur avec benne", "Tracteur", 11200, "Agraire / chantier."],
  ["tracteur-4x4", "Tracteur de chantier 4x4", "Tracteur", 9800, "Remorquage et traction."],
  ["semi-benne", "Semi-benne", "Semi", 15500, "Transport lourd."],
  ["semi-enrobes", "Semi-benne enrobés", "Semi", 17500, "Température contrôlée."],
  ["semi-porte-engin-2", "Semi porte-engin 2 essieux", "Semi", 14500, "Engins légers."],
  ["semi-porte-engin-3", "Semi porte-engin 3 essieux", "Semi", 16500, "Engins moyens."],
  ["semi-porte-engin-4", "Semi porte-engin 4 essieux", "Semi", 18500, "Engins lourds."],
  ["tractopelle", "Tractopelle", "Tractopelle", 8900, "Terrassement léger."],
  ["mini-trancheuse", "Mini-trancheuse", "Trancheuse", 11200, "Réseaux étroits."],
  ["trancheuse-chenilles", "Trancheuse sur chenilles", "Trancheuse", 19800, "Réseaux profonds."],
  ["trancheuse-pneus", "Trancheuse sur pneus", "Trancheuse", 17500, "Voirie."],
  ["finitisseur-table-telescopique", "Finisseur table télescopique", "Finisseur", 30500, "Largeur variable."],
  ["chargeuse-compact-chenilles", "Chargeuse compacte chenilles", "Chargeuse", 10500, "Faible empreinte."],
  ["camion-assainissement", "Camion assainissement", "Assainissement", 18500, "Vidange et transport."],
  ["camion-porteur", "Camion porteur polyvalent", "Camion", 12500, "Plateau / benne."],
  ["grue-mobile-routiere-fl", "Grue mobile routière flèche télescopique", "Grue", 20500, "Classique TP."],
  ["machine-coulis-enrobe", "Machine à coulis enrobé froid", "Enrobé", 17800, "Réparation voirie."],
  ["mat-beton-mise-oeuvre", "Matériel mise en œuvre béton", "Béton", 8900, "Pompe secondaire / vibrateurs."],
  ["traitement-sol", "Matériel traitement de sol", "Sol", 21500, "Stabilisation et lixiviation."],
  ["motobasculeur", "Motobasculeur", "Transport", 7200, "VRAC petits volumes."],
  ["porteur-multibenne", "Porteur multibenne", "Transport", 13800, "Ampliroll compact."],
  ["compacteur-pied-mouton", "Compacteur monocylindre pied de mouton", "Compacteur", 7500, "Sols très durs."],
  ["decapeuse-2-essieux", "Décapeuse autochargeuse 2 essieux", "Décapeuse", 27500, "Grande capacité."],
  ["foreuse-standard", "Foreuse standard", "Forage", 18500, "Micropieux et ancrages."],
  ["concasseur-chenilles", "Concasseur mobile chenilles", "Concassage", 33500, "Mobilité terrain."],
  ["mini-pelle-moins-6t", "Mini-pelle hydraulique < 6 t", "Mini-pelle", 8500, "Polyvalence urbaine."],
  ["nacelle-12m-promo", "Nacelle articulée 12 m — promo", "Nacelles", 12900, "Parc neuf, tarif attractif."],
  ["pelle-20t", "Pelle hydraulique 20 t chenilles", "Pelle", 19900, "Chantier standard."],
  ["chargeuse-4m3", "Chargeuse 4 m³", "Chargeuse", 14200, "Carrière et stockage."],
  ["compacteur-tandem-voie", "Compacteur tandem voie étroite", "Compacteur", 13800, "Voirie résidentielle."],
  ["finisseur-8m", "Finisseur 8 m chenilles", "Finisseur", 28500, "Couches épaisses."],
  ["tombereau-30t", "Tombereau rigide 30 t", "Tombereau", 15900, "Export terre."],
  ["semi-lowbed", "Semi surbaissé porte-engins", "Semi", 17500, "Hauteur réduite."],
  ["bulldozer-moyen", "Bulldozer moyen", "Bulldozer", 17500, "Terrassement général."],
  ["camion-benne-8x4", "Camion benne 8x4", "Camion benne", 15200, "Gros volumes."],
  ["fraiseuse-1m", "Fraiseuse 1 m de large", "Fraiseuse", 22800, "Reprofilage urbain."],
  ["grue-auxiliaire", "Grue auxiliaire de chargement", "Grue", 19800, "Manutention camion."],
  ["nacelle-15m", "Nacelle articulée 15 m", "Nacelles", 15900, "Hauteur travail étendue."],
  ["mini-pelle-2t-promo", "Mini-pelle 2 t — promo", "Mini-pelle", 7900, "Meilleur rapport qualité-prix."],
  ["plaque-vib-200kg", "Plaque vibrante 200 kg", "Compacteur", 4200, "Sol et tranchées."],
  ["rouleau-pneus-12t", "Rouleau compacteur pneus 12 t", "Compacteur", 12800, "Enrobés finition."],
  ["sondeuse", "Sondeuse géotechnique", "Forage", 16500, "Reconnaissance sols."],
  ["treuil-cable", "Treuil et tirage câbles", "Manutention", 6200, "Pose réseaux."],
  ["groupe-electro-20kva", "Groupe électrogène 20 kVA", "Énergie", 4800, "Alimentation chantier."],
  ["light-tower", "Tour d'éclairage LED", "Éclairage", 3900, "Chantier de nuit."],
  ["nettoyeur-hp-200", "Nettoyeur HP 200 bar", "Nettoyage", 3500, "Décapage et nettoyage."],
];

function esc(s) {
  return s.replace(/'/g, "''");
}

let sql = `-- Catalogue étendu type place de marché BTP (familles proches matexchange.fr) — prix attractifs
-- Prérequis : migrations 00–04 appliquées

`;

sql += `update public.tools
set price_per_day_cents = case slug
  when 'vendee-nacelle-12m' then 12900
  when 'vendee-mini-pelle-18' then 7900
  when 'vendee-mini-pelle-25' then 9200
  when 'vendee-nacelle-15m' then 14900
  when 'vendee-nacelle-ciseaux-10m' then 8900
  when 'vendee-chariot-telescopique' then 10900
  when 'vendee-plaque-vib' then 3200
  when 'vendee-group-electro' then 3800
  else price_per_day_cents
end
where tenant_id = '${TENANT_VENDEE}' and slug like 'vendee-%';

`;

function buildInsertBlock(tenantId, agList) {
  const values = ROWS.map((r, i) => {
    const [slug, title, sub, price, desc] = r;
    const ag = agList[i % agList.length];
    const img = IMG[i % IMG.length];
    const st = ["available", "available", "limited", "available"][i % 4];
    return `  ('${tenantId}', 'mx-${esc(slug)}', '${esc(title)}', '${esc(desc)}', 'btp', '${esc(sub)}', ${price}, '${ag}', array['${img}']::text[], '{}'::jsonb, '${st}', true)`;
  });

  return `insert into public.tools (tenant_id, slug, title, description, category, subcategory, price_per_day_cents, agence_id, images, specs, stock_status, is_published)
values
${values.join(",\n")}
on conflict (tenant_id, slug) do update set
  title = excluded.title,
  description = excluded.description,
  price_per_day_cents = excluded.price_per_day_cents,
  images = excluded.images,
  stock_status = excluded.stock_status,
  is_published = true;

`;
}

sql += buildInsertBlock(TENANT_VENDEE, AG_VENDEE);
sql += `-- Même catalogue pour le tenant white-label LOC INTER TP (catalogue public)\n`;
sql += buildInsertBlock(TENANT_LOC, AG_LOC);

const out = join(root, "supabase", "migrations", "20260420000005_matexchange_catalog.sql");
writeFileSync(out, sql, "utf8");
console.log("Wrote", out, ROWS.length, "tools");
