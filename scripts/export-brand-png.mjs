/**
 * Exporte les logos SVG en PNG 1200px (côté le plus long).
 * Usage: node scripts/export-brand-png.mjs
 */
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const brandDir = join(__dirname, "../apps/client/public/brand");
const outDir = brandDir;

const files = [
  { name: "logo-litp-horizontal", width: 1200 },
  { name: "logo-litp-square", height: 1200 },
  { name: "logo-litp-mark", height: 1200 },
  { name: "logo-litp-icon", height: 800 },
  { name: "favicon-litp", width: 32 },
];

for (const { name, width, height } of files) {
  const svgPath = join(brandDir, `${name}.svg`);
  const buf = readFileSync(svgPath);
  let pipeline = sharp(buf).png();
  if (width) pipeline = pipeline.resize({ width, fit: "inside", background: { r: 0, g: 0, b: 0, alpha: 0 } });
  if (height) pipeline = pipeline.resize({ height, fit: "inside", background: { r: 0, g: 0, b: 0, alpha: 0 } });
  const out = join(outDir, `${name}.png`);
  await pipeline.toFile(out);
  console.log("Wrote", out);
}
