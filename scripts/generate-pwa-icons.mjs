/**
 * Génère les PNG 192/512 pour le manifest PWA à partir de src/app/icon.svg
 */
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..", "apps", "client");
const svgPath = path.join(root, "src", "app", "icon.svg");
const outDir = path.join(root, "public", "icons");

async function main() {
  const buf = await fs.readFile(svgPath);
  await fs.mkdir(outDir, { recursive: true });
  for (const size of [192, 512]) {
    await sharp(buf)
      .resize(size, size, {
        fit: "contain",
        background: "#ffffff",
        kernel: sharp.kernel.lanczos3,
      })
      .png({ compressionLevel: 9, quality: 100 })
      .toFile(path.join(outDir, `icon-${size}.png`));
  }
  console.log("PWA icons OK:", outDir);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
