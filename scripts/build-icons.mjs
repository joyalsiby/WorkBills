import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const svgPath = path.join(rootDir, "public", "logo.svg");
const publicDir = path.join(rootDir, "public");
const tauriIconsDir = path.join(rootDir, "src-tauri", "icons");

function createMultiResIco(pngEntries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(pngEntries.length, 4);

  let offset = 6 + pngEntries.length * 16;
  const dirEntries = pngEntries.map(({ size, buffer }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += buffer.length;
    return entry;
  });

  return Buffer.concat([header, ...dirEntries, ...pngEntries.map((e) => e.buffer)]);
}

async function renderPng(svgBuf, size, outPath) {
  const buf = await sharp(svgBuf, { density: 384 })
    .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await fs.promises.writeFile(outPath, buf);
  return buf;
}

async function generateAllIcons() {
  if (!fs.existsSync(svgPath)) {
    throw new Error("public/logo.svg not found");
  }

  fs.mkdirSync(tauriIconsDir, { recursive: true });
  const svgBuf = await fs.promises.readFile(svgPath);

  // 1. Public web / PWA / Chrome --app icons
  await renderPng(svgBuf, 64, path.join(publicDir, "favicon.png"));
  await renderPng(svgBuf, 192, path.join(publicDir, "icon-192.png"));
  await renderPng(svgBuf, 512, path.join(publicDir, "logo.png"));

  // 2. Tauri v2 desktop & Windows installer PNG icons
  await renderPng(svgBuf, 32, path.join(tauriIconsDir, "32x32.png"));
  await renderPng(svgBuf, 128, path.join(tauriIconsDir, "128x128.png"));
  await renderPng(svgBuf, 256, path.join(tauriIconsDir, "128x128@2x.png"));
  await renderPng(svgBuf, 512, path.join(tauriIconsDir, "icon.png"));
  await renderPng(svgBuf, 30, path.join(tauriIconsDir, "Square30x30Logo.png"));
  await renderPng(svgBuf, 44, path.join(tauriIconsDir, "Square44x44Logo.png"));
  await renderPng(svgBuf, 71, path.join(tauriIconsDir, "Square71x71Logo.png"));
  await renderPng(svgBuf, 89, path.join(tauriIconsDir, "Square89x89Logo.png"));
  await renderPng(svgBuf, 107, path.join(tauriIconsDir, "Square107x107Logo.png"));
  await renderPng(svgBuf, 142, path.join(tauriIconsDir, "Square142x142Logo.png"));
  await renderPng(svgBuf, 150, path.join(tauriIconsDir, "Square150x150Logo.png"));
  await renderPng(svgBuf, 284, path.join(tauriIconsDir, "Square284x284Logo.png"));
  await renderPng(svgBuf, 310, path.join(tauriIconsDir, "Square310x310Logo.png"));
  await renderPng(svgBuf, 50, path.join(tauriIconsDir, "StoreLogo.png"));

  // 3. Multi-resolution Windows .ico (16, 24, 32, 48, 64, 128, 256)
  const icoSizes = [16, 24, 32, 48, 64, 128, 256];
  const icoEntries = await Promise.all(
    icoSizes.map(async (size) => ({
      size,
      buffer: await sharp(svgBuf, { density: 384 })
        .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer(),
    }))
  );
  const icoBuf = createMultiResIco(icoEntries);

  await fs.promises.writeFile(path.join(publicDir, "logo.ico"), icoBuf);
  await fs.promises.writeFile(path.join(publicDir, "favicon.ico"), icoBuf);
  await fs.promises.writeFile(path.join(tauriIconsDir, "icon.ico"), icoBuf);

  console.log("Generated all public/ and src-tauri/icons/ PNG & multi-res ICO assets from public/logo.svg");
}

generateAllIcons().catch((err) => {
  console.error("Failed to generate icons:", err);
  process.exit(1);
});
