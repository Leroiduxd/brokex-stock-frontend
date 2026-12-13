import sharp from "sharp";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    "meshopt.encoder": MeshoptEncoder,
    "meshopt.decoder": MeshoptDecoder,
  });
for (const name of ["long", "short", "vault"]) {
  const src = "assets/blender/" + name,
    out = "public/art/" + name;
  const doc = await io.read(src + ".glb");
  await doc.transform(
    dedup(),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  await io.write(out + ".glb", doc);
  const loaded = (await io.read(out + ".glb")).getRoot();
  console.log(
    name,
    loaded.listMeshes().length,
    loaded
      .listNodes()
      .filter((n) => n.listChildren().length)
      .map((n) => n.getName())
      .slice(0, 8),
  );
  await sharp(src + ".png")
    .webp({ quality: 93 })
    .toFile(out + ".webp");
}

for (const name of ["tokens", "proceeds"]) {
  await sharp("assets/blender/" + name + ".png")
    .webp({ quality: 93 })
    .toFile("public/art/" + name + ".webp");
}
