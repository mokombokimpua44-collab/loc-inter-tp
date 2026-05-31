/**
 * Copie « propre » du dépôt (sans node_modules, .next, etc.) vers ../loc-inter-tp-export
 * Usage : node scripts/export-clean-copy.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const dest = path.resolve(root, "..", "loc-inter-tp-export");

const IGNORE = new Set([
  "node_modules",
  ".next",
  ".git",
  "loc-inter-tp-export",
  ".env",
  ".env.local",
  ".turbo",
  "coverage",
]);

function shouldSkip(rel) {
  const parts = rel.split(path.sep);
  return parts.some((p) => IGNORE.has(p));
}

function copyDir(src, baseRel = "") {
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const e of entries) {
    const rel = path.join(baseRel, e.name);
    if (shouldSkip(rel)) continue;
    const from = path.join(src, e.name);
    const to = path.join(dest, rel);
    if (e.isDirectory()) {
      fs.mkdirSync(to, { recursive: true });
      copyDir(from, rel);
    } else {
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(from, to);
    }
  }
}

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });
copyDir(root);
console.log("Export :", dest);
