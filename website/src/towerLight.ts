import {
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  MeshMatcapMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Group,
  type Material,
  type OrthographicCamera,
  type Texture,
} from "three";

// Rectangles are in the full Blender elevation, measured from the bottom left.
type Crop = [number, number, number, number, number, number];
export async function towerLight(
  objects: Group[],
  camera: OrthographicCamera,
  signal: AbortSignal,
  textures: Texture[],
  materials: Material[],
) {
  const path = "/art/tower/light/";
  const response = await fetch(path + "maps.json", { signal });
  if (!response.ok) throw Error("Tower lighting unavailable");
  const crops: Record<string, Crop> = await response.json();
  const loader = new TextureLoader().setPath(path);
  const maps = new Map<string, Texture>();
  await Promise.all(
    Object.entries(crops).map(
      async ([name, [left, bottom, w, h, width, height]]) => {
        const texture = await loader.loadAsync(name + ".webp");
        texture.colorSpace = SRGBColorSpace;
        texture.repeat.set(width / w, height / h);
        texture.offset.set(-left / w, -bottom / h);
        texture.anisotropy = 4;
        textures.push(texture);
        maps.set(name, texture);
      },
    ),
  );
  signal.throwIfAborted();

  const finishes = new Map<string, Material>();
  function finish(key: string, projectLive = false) {
    const id = key + (projectLive ? "-projected" : "");
    const cached = finishes.get(id);
    if (cached) return cached;
    const map = maps.get(key);
    if (!map) throw Error("Missing tower lighting " + key);
    const options = { toneMapped: false, side: DoubleSide };
    const material = key.startsWith("cap-")
      ? new MeshMatcapMaterial({ ...options, matcap: map })
      : new MeshBasicMaterial({ ...options, map });
    if (projectLive) {
      // The dome and liquid surfaces move underneath fixed studio windows.
      material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
          "#include <uv_vertex>",
          `
          vec2 elevation = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xy;
          vMapUv = (mapTransform * vec3(elevation * 0.5 + 0.5, 1.)).xy;
        `,
        );
      };
    }
    materials.push(material);
    finishes.set(id, material);
    return material;
  }

  // With the fixed orthographic lens we can project each isolated Cycles
  // pass onto its mesh once, before the rig starts moving. Shared stands
  // have the same transform and can reuse their UV buffers.
  camera.updateMatrixWorld();
  const point = new Vector3();
  objects.forEach((model, index) => {
    const level = index + 1;
    model.updateWorldMatrix(true, true);
    model.traverse((rig) => {
      if (!rig.name.startsWith("Rig")) return;
      const name = rig.name.slice(3);
      rig.traverse((mesh) => {
        if (!(mesh instanceof Mesh)) return;
        const surface = mesh.material.name.split(" ")[0];
        if (/^(Wheel|Orbit|Wick|Oracle)/.test(name)) {
          mesh.material = finish("cap-" + surface);
          return;
        }
        if (name === "Dome") {
          mesh.material = finish(
            surface === "Sapphire" ? "1" : "1-" + surface,
            true,
          );
          return;
        }
        let key = String(level);
        if (name.startsWith("File"))
          key += "-Row" + (Number(name.slice(4)) % 6);
        else if (name.startsWith("Tile")) {
          const i = Number(name.slice(4));
          key += "-Tiles" + (i ? 1 + (i % 2) : 0);
        } else if (name.startsWith("Body")) key += "-Candles";
        else if (level === 5 && name === "Housing") key += "-Lanes";
        else if (name !== "Stand" && name !== "Housing") key += "-" + name;
        mesh.material = finish(key);
        // Meshopt instances identical shapes at different locations. Only
        // the three repeated stands share the same projection in every rig.
        if (mesh.geometry.hasAttribute("uv")) {
          if (name === "Stand" && level !== 5) return;
          mesh.geometry = mesh.geometry.clone();
        }
        const geometry = mesh.geometry;
        const pos = geometry.getAttribute("position");
        const uv = new Float32BufferAttribute(
          new Float32Array(pos.count * 2),
          2,
        );
        for (let i = 0; i < pos.count; i++) {
          point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
          // On the turning deck, the ends of the fins emerge from behind
          // the cornice. Sample the exposed enamel just inside the overhang.
          if (
            level === 5 &&
            name === "Stand" &&
            surface === "Pearl" &&
            point.y > -1.65 &&
            point.y < -0.42
          ) {
            const side = Math.abs(
              point.x * camera.matrixWorld.elements[0] +
                point.z * camera.matrixWorld.elements[2],
            );
            const grazing = Math.max(0, Math.min(1, (side - 1.65) / 0.7));
            point.y += (-1.03 - point.y) * (0.13 + 0.48 * grazing);
          }
          point.project(camera);
          uv.setXY(i, point.x * 0.5 + 0.5, point.y * 0.5 + 0.5);
        }
        geometry.setAttribute("uv", uv);
      });
    });
  });
  const glass = finish("cap-Sapphire");
  glass.transparent = true;
  glass.depthWrite = false;
  glass.opacity = 0.24;
  return { water: finish("7-water", true), glass };
}
