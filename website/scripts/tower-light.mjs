// Store only the occupied rectangles. Mesh silhouettes supply the alpha.
import sharp from "sharp";
import { mkdir, readdir, writeFile } from "node:fs/promises";
const input = "review/light";
const output = "public/art/tower/light";
await mkdir(output, { recursive: true });
const maps = {};
for (const file of (await readdir(input)).sort()) {
  if (!file.endsWith(".png")) continue;
  const key = file.slice(0, -4);
  const {
    data,
    info: { width, height },
  } = await sharp(input + "/" + file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let x0 = width,
    y0 = height,
    x1 = 0,
    y1 = 0;
  let edge = [];
  // Bleed the edge colours beneath the silhouette for mipmap filtering.
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 100) continue;
    const x = (i / 4) % width,
      y = Math.floor(i / 4 / width);
    x0 = Math.min(x, x0);
    x1 = Math.max(x, x1);
    y0 = Math.min(y, y0);
    y1 = Math.max(y, y1);
    if (
      data[i - 1] < 100 ||
      data[i + 7] < 100 ||
      data[i + 3 - 4 * width] < 100 ||
      data[i + 3 + 4 * width] < 100
    )
      edge.push(i);
  }
  for (let k = 0; k < 8; k++) {
    const next = [];
    for (const i of edge) {
      for (const j of [i - 4, i + 4, i - 4 * width, i + 4 * width]) {
        if (!(data[j + 3] < 100)) continue;
        data.writeUInt32LE(data.readUInt32LE(i), j);
        next.push(j);
      }
    }
    edge = next;
  }
  x0 = Math.max(0, x0 - 6);
  y0 = Math.max(0, y0 - 6);
  const w = Math.min(width, x1 + 7) - x0,
    h = Math.min(height, y1 + 7) - y0;
  maps[key] = [x0, height - y0 - h, w, h, width, height];
  await sharp(data, { raw: { width, height, channels: 4 } })
    .removeAlpha()
    .extract({ left: x0, top: y0, width: w, height: h })
    .webp({ quality: 95, smartSubsample: true })
    .toFile(output + "/" + key + ".webp");
}
await writeFile(output + "/maps.json", JSON.stringify(maps) + "\n");
console.log(Object.keys(maps).length, "Cycles light maps");
