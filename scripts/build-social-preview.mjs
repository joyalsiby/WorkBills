import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const svgPath = path.join(rootDir, "docs", "assets", "social-preview.svg");
const pngPath = path.join(rootDir, "docs", "assets", "social-preview.png");

async function buildSocialPreview() {
  if (!fs.existsSync(svgPath)) {
    throw new Error("docs/assets/social-preview.svg not found");
  }

  const svgBuf = await fs.promises.readFile(svgPath);
  await sharp(svgBuf, { density: 288 })
    .resize(1280, 640, { fit: "fill" })
    .png({ compressionLevel: 9 })
    .toFile(pngPath);

  console.log(`Generated ${pngPath} (1280x640 PNG)`);
}

buildSocialPreview().catch((err) => {
  console.error("Failed to generate social preview:", err);
  process.exit(1);
});
