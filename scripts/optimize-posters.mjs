import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const postersDir = path.join(process.cwd(), "public", "assets", "video-posters");
const imagesDir = path.join(process.cwd(), "public", "assets", "images");

const posterLimits = {
  "tipu-sultan-grid-trend.png": { width: 1626 },
  "gen7-launch-promo.png": { width: 1626 },
  "tommy-taylor-re-edit.png": { width: 1626 },
  "launch-promo-vertical.png": { width: 768 },
  "tectra-ad-reel.png": { width: 768 },
  "tectra-x-onam.png": { width: 768 },
  "wobble-final.png": { width: 768 },
  "snap-contact.png": { width: 768 },
  "moy-intro.png": { width: 760 },
};

function fmt(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function optimizePosters() {
  let beforeTotal = 0;
  let afterTotal = 0;

  for (const [file, opts] of Object.entries(posterLimits)) {
    const input = path.join(postersDir, file);
    if (!fs.existsSync(input)) continue;

    const output = input.replace(/\.png$/i, ".webp");
    const before = fs.statSync(input).size;
    beforeTotal += before;

    await sharp(input)
      .resize({ width: opts.width, withoutEnlargement: true })
      .webp({ quality: 82, effort: 5 })
      .toFile(output);

    const after = fs.statSync(output).size;
    afterTotal += after;
    console.log(`${file}: ${fmt(before)} -> ${path.basename(output)} ${fmt(after)}`);
  }

  console.log(`\nVideo posters total: ${fmt(beforeTotal)} -> ${fmt(afterTotal)} (${Math.round((1 - afterTotal / beforeTotal) * 100)}% smaller)`);
}

async function checkImageSizes() {
  console.log("\nSource images in public/assets/images:");
  const files = fs.readdirSync(imagesDir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  for (const file of files) {
    const full = path.join(imagesDir, file);
    const meta = await sharp(full).metadata();
    const size = fs.statSync(full).size;
    console.log(`  ${file}: ${meta.width}x${meta.height} (${fmt(size)})`);
  }
}

await optimizePosters();
await checkImageSizes();
