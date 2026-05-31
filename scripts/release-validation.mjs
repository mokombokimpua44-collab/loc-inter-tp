/**
 * Validation pré-livraison LOC INTER TP — à exécuter avant partage du lien public ou merge « release ».
 * Sortie 0 = contrôles automatisés OK ; sinon 1 avec détails.
 *
 * Usage : node scripts/release-validation.mjs
 *         SKIP_BUILD=1 node scripts/release-validation.mjs   (lint + URLs images uniquement)
 *         SKIP_IMAGE_HEAD=1 node scripts/release-validation.mjs
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const failures = [];
const warnings = [];

function fail(msg) {
  failures.push(msg);
  console.error(`\x1b[31m✖\x1b[0m ${msg}`);
}

function warn(msg) {
  warnings.push(msg);
  console.warn(`\x1b[33m⚠\x1b[0m ${msg}`);
}

function ok(msg) {
  console.log(`\x1b[32m✓\x1b[0m ${msg}`);
}

function read(p) {
  return fs.readFileSync(path.join(root, p), "utf8");
}

function sh(cmd) {
  execSync(cmd, { cwd: root, stdio: "inherit", env: process.env });
}

// --- 1) Lint ---
try {
  sh("npm run lint");
  ok("ESLint");
} catch {
  fail("ESLint a échoué.");
}

// --- 1b) Tests unitaires (isolation / permissions) ---
if (process.env.SKIP_TESTS === "1") {
  warn("Tests unitaires ignorés (SKIP_TESTS=1).");
} else {
  try {
    sh("npm run test:all");
    ok("Tests unitaires packages (shared + auth)");
  } catch {
    fail("Tests unitaires ont échoué.");
  }
}

// --- 2) Build production ---
if (process.env.SKIP_BUILD === "1") {
  warn("Build ignoré (SKIP_BUILD=1). Exécutez « npm run build » avant une vraie mise en ligne.");
} else {
  try {
    sh("npm run build");
    ok("Build monorepo (Turbo : apps/client + apps/admin)");
  } catch {
    fail("Build production a échoué.");
  }
}

// --- 3) Marque : pas de nom public interdit dans l’UI (app + components) ---
const uiRoots = ["apps/client/src/app", "apps/client/src/components"];
const bannedBrand = "BTP Agent Pro";
for (const dir of uiRoots) {
  const walk = (d) => {
    if (!fs.existsSync(path.join(root, d))) return;
    for (const name of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      const rel = `${d}/${name.name}`;
      const full = path.join(root, rel);
      if (name.isDirectory()) walk(rel);
      else if (/\.(tsx|jsx|ts|js)$/.test(name.name)) {
        const t = fs.readFileSync(full, "utf8");
        if (t.includes(bannedBrand)) {
          fail(`Texte interdit pour l’UI (« ${bannedBrand} ») dans ${rel}`);
        }
      }
    }
  };
  walk(dir);
}
if (!failures.some((f) => f.includes(bannedBrand))) {
  ok(`Aucune occurrence de « ${bannedBrand} » dans app/components`);
}

// --- 4) URLs Unsplash connues pour être retirées (404) ---
const deadIds = [
  "1504917595217-d002dc585bcf",
  "1542013936699-884328314987",
  "1581244277943-fe4a9c77794c",
  "1590644368507-1d8090c8a8b0",
];
const srcBundle = ["apps/client/src"];
for (const id of deadIds) {
  for (const dir of srcBundle) {
    const walk = (d) => {
      if (!fs.existsSync(path.join(root, d))) return;
      for (const name of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
        const rel = `${d}/${name.name}`;
        const full = path.join(root, rel);
        if (name.isDirectory()) walk(rel);
        else if (/\.(tsx|ts|js|css)$/.test(name.name)) {
          const t = fs.readFileSync(full, "utf8");
          if (t.includes(id)) fail(`URL Unsplash obsolète (${id}) dans ${rel}`);
        }
      }
    };
    walk(dir);
  }
}
if (!deadIds.some((id) => failures.some((f) => f.includes(id)))) {
  ok("Aucune URL Unsplash obsolète référencée dans le code source");
}

// --- 5) Vérification HTTP des images canoniques (src/lib/media/unsplash.ts) ---
if (process.env.SKIP_IMAGE_HEAD === "1") {
  warn("Vérification HEAD des images ignorée (SKIP_IMAGE_HEAD=1).");
} else {
  let unsplash;
  try {
    unsplash = read("apps/client/src/lib/media/unsplash.ts");
  } catch {
    fail("Fichier apps/client/src/lib/media/unsplash.ts introuvable.");
  }
  if (unsplash) {
    const q = "auto=format&fit=crop&w=1600&q=88";
    const ids = [
      ...new Set(
        [...unsplash.matchAll(/\bu\("([^"]+)"\)/g)]
          .map((m) => m[1])
          .filter((id) => /^\d+-[a-z0-9]+$/i.test(id))
      ),
    ];
    const urls = ids.map((id) => `https://images.unsplash.com/photo-${id}?${q}`);

    async function checkImageUrl(url) {
      try {
        let res = await fetch(url, {
          method: "HEAD",
          redirect: "follow",
          signal: AbortSignal.timeout(20000),
        });
        if (res.status === 405 || res.status === 501) {
          res = await fetch(url, {
            method: "GET",
            headers: { Range: "bytes=0-1023" },
            redirect: "follow",
            signal: AbortSignal.timeout(20000),
          });
        }
        if (!res.ok) return `HTTP ${res.status}`;
      } catch (e) {
        return e instanceof Error ? e.message : String(e);
      }
      return null;
    }

    let bad = 0;
    for (const url of urls) {
      const err = await checkImageUrl(url);
      if (err) {
        fail(`Image inaccessible ou erreur : ${url} (${err})`);
        bad++;
      }
    }
    if (bad === 0) ok(`${urls.length} URL(s) Unsplash du fichier média répondent correctement`);
  }
}

// --- Résumé ---
console.log("\n--- Validation pré-livraison ---");
if (warnings.length) {
  console.warn(`Avertissements : ${warnings.length}`);
}
if (failures.length) {
  console.error(`\n\x1b[31mÉchec : ${failures.length} problème(s).\x1b[0m Corrigez avant de partager le lien ou de déployer.`);
  process.exit(1);
}

console.log(
  "\n\x1b[32mContrôles automatisés : OK.\x1b[0m Complétez la revue manuelle (règle Cursor « LOC INTER TP — release gate ») : sécurité, Stripe, e-mails, Supabase, textes FR, parcours admin."
);
process.exit(0);
