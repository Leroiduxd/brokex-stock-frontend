// Natural Earth, 1:110m land. Scan pairs of coastline crossings on each
// parallel at build time so the globe only needs three bytes per land sample.
import { readFile, writeFile } from "node:fs/promises";
const { features } = JSON.parse(
  await readFile("assets/maps/land.geojson", "utf8"),
);
const samples = [];
for (let row = 1; row < 156; row++) {
  const lat = (row * 180) / 156 - 90,
    count = Math.round(312 * Math.cos((lat * Math.PI) / 180));
  for (const { geometry } of features) {
    const hits = [];
    for (const ring of geometry.coordinates) {
      for (let j = 1; j < ring.length; j++) {
        const [a, b] = ring[j - 1],
          [c, d] = ring[j];
        if (b > lat !== d > lat) hits.push(a + ((c - a) * (lat - b)) / (d - b));
      }
    }
    hits.sort((a, b) => a - b);
    for (let i = 0; i < hits.length; i += 2) {
      for (
        let k = Math.ceil(((hits[i] + 180) / 360) * count);
        k < count && (k / count) * 360 - 180 < hits[i + 1];
        k++
      ) {
        samples.push(row, k >> 8, k & 255);
      }
    }
  }
}
await writeFile("public/art/land.bin", new Uint8Array(samples));
