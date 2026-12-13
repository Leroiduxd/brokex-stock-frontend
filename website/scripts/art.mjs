import sharp from "sharp";
for (const name of ["exchange", "bridge", "harbor", "portrait"]) {
  const image = sharp("assets/" + name + ".png");
  const { width, height } = await image.metadata();
  console.log(name, width, height);
  await image.webp({ quality: 91 }).toFile("public/art/" + name + ".webp");
}
