import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const imagesDir = path.join(process.cwd(), "public", "assets", "images");

const imageLimits = {
  "hero-portrait.png": { width: 1024, quality: 86 },
  "logo-tipu.png": { width: 320, quality: 88 },
  "logo-gen7.png": { width: 320, quality: 90 },
  "arrow-doodle.png": { width: 128, quality: 88 },
  "poster-adnoc-oasis.png": { width: 768, quality: 84 },
  "poster-cosmic.png": { width: 768, quality: 84 },
  "poster-gen7.png": { width: 768, quality: 84 },
  "poster-hk-freelance-1.png": { width: 768, quality: 84 },
  "poster-pearls-academy.png": { width: 768, quality: 84 },
  "poster-suzhi.png": { width: 768, quality: 84 },
};

function fmt(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

let beforeTotal = 0;
let afterTotal = 0;

for (const [file, opts] of Object.entries(imageLimits)) {
  const input = path.join(imagesDir, file);
  if (!fs.existsSync(input)) continue;

  const output = input.replace(/\.png$/i, ".webp");
  const before = fs.statSync(input).size;
  beforeTotal += before;

  await sharp(input)
    .resize({ width: opts.width, withoutEnlargement: true })
    .webp({ quality: opts.quality, effort: 5, alphaQuality: 92 })
    .toFile(output);

  const after = fs.statSync(output).size;
  afterTotal += after;
  console.log(`${file}: ${fmt(before)} -> ${path.basename(output)} ${fmt(after)}`);
}

console.log(
  `\nImages total: ${fmt(beforeTotal)} -> ${fmt(afterTotal)} (${Math.round(
    (1 - afterTotal / beforeTotal) * 100
  )}% smaller)`
);
