import { readFile } from "node:fs/promises";
import sharp from "sharp";

const ICONS_DIRECTORY = new URL("../public/icons/", import.meta.url);
const BACKGROUND = "#06121f";
const MASKABLE_SAFE_ZONE = 0.8;

const source = await readFile(new URL("icon.svg", ICONS_DIRECTORY));

for (const size of [180, 192, 512]) {
  await sharp(source, { density: 300 })
    .resize(size, size)
    .png()
    .toFile(new URL(`icon-${size}.png`, ICONS_DIRECTORY).pathname);
}

const maskableSize = 512;
const inner = Math.round(maskableSize * MASKABLE_SAFE_ZONE);
const mark = await sharp(source, { density: 300 }).resize(inner, inner).png().toBuffer();
await sharp({ create: { width: maskableSize, height: maskableSize, channels: 4, background: BACKGROUND } })
  .composite([{ input: mark, gravity: "center" }])
  .png()
  .toFile(new URL("icon-maskable-512.png", ICONS_DIRECTORY).pathname);

console.log("Icons generated in public/icons/");
