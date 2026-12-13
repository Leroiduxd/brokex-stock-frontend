import sharp from "sharp";
import { mkdir } from "node:fs/promises";
await mkdir("public/art/tower", { recursive: true });
for (let i = 1; i <= 9; i++) {
  const path = "assets/blender/tower/" + i + ".png";
  await sharp(path)
    .webp({ quality: 92, alphaQuality: 96 })
    .toFile("public/art/tower/" + i + ".webp");
}
