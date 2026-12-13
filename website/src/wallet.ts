import {
  CylinderGeometry,
  DataTexture,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  RedFormat,
  RepeatWrapping,
  Shape,
  TorusGeometry,
  type BufferGeometry,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createStudio } from "./studio";
import { createCoinSet, lightCoins } from "./coins";

const { PI, sin } = Math;
function outline(w: number, h: number, r: number) {
  const x = w / 2,
    y = h / 2;
  const path = new Shape();
  path.moveTo(-x + r, y);
  path.lineTo(x - r, y);
  path.absarc(x - r, y - r, r, PI / 2, 0, true);
  path.lineTo(x, -y + r);
  path.absarc(x - r, -y + r, r, 0, -PI / 2, true);
  path.lineTo(-x + r, -y);
  path.absarc(-x + r, -y + r, r, -PI / 2, -PI, true);
  path.lineTo(-x, y - r);
  path.absarc(-x + r, y - r, r, PI, PI / 2, true);
  return path;
}

export async function createWallet(canvas: HTMLCanvasElement) {
  const logos = await Promise.all(
    ["aapl", "nvda", "msft"].map(async (name) => {
      const logo = new Image();
      logo.src = "/logos/" + name + "-mono.png";
      await logo.decode();
      return logo;
    }),
  );
  const studio = await createStudio(canvas, [], 1024);
  const { scene, renderer, camera, dispose } = studio;
  camera.position.set(0, 0, 14);
  camera.lookAt(0, 0, 0);
  camera.left = -4;
  camera.right = 4;
  camera.top = 3.25;
  camera.bottom = -3.25;
  camera.updateProjectionMatrix();
  lightCoins(studio);
  const materials: Material[] = [];
  function finish(color: number, metalness = 0.1, roughness = 0.38) {
    const mat = new MeshStandardMaterial({ color, metalness, roughness });
    materials.push(mat);
    return mat;
  }
  const blue = finish(0x0d49b7, 0.16, 0.41),
    edge = finish(0x2765cf, 0.16),
    lining = finish(0x061536, 0.04, 0.68),
    navy = finish(0x092e79),
    thread = finish(0x90bafd),
    silver = finish(0xe4eeff, 0.83, 0.21),
    pearl = finish(0xf6fcff, 0.34, 0.22),
    shiny = finish(0x9ec9ff, 0.74, 0.27);
  const grain = new DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => Math.random() * 255),
    256,
    256,
    RedFormat,
  );
  grain.wrapS = grain.wrapT = RepeatWrapping;
  grain.needsUpdate = true;
  blue.bumpMap = grain;
  blue.bumpScale = 0.022;

  const wallet = new Group();
  scene.add(wallet);
  function put(
    parent: Group,
    geo: BufferGeometry,
    mat: Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const part = new Mesh(geo, mat);
    part.position.set(x, y, z);
    part.castShadow = part.receiveShadow = true;
    parent.add(part);
    return part;
  }
  function panel(
    w: number,
    h: number,
    corner: number,
    depth: number,
    bevel: number,
    mat: Material,
    x: number,
    y: number,
    z: number,
  ) {
    const shape = new ExtrudeGeometry(outline(w, h, corner), {
      depth,
      bevelSegments: 5,
      bevelThickness: bevel,
      bevelSize: bevel,
      curveSegments: 12,
    });
    put(wallet, shape, mat, x, y, z - depth / 2);
  }
  function seam(
    w: number,
    h: number,
    r: number,
    x: number,
    y: number,
    z: number,
  ) {
    const path = outline(w, h, r);
    const count = Math.round(path.getLength() / 0.125);
    const stitches = new InstancedMesh(
      new RoundedBoxGeometry(0.081, 0.018, 0.014, 1, 0.006),
      thread,
      count,
    );
    const part = new Object3D();
    for (let i = 0; i < count; i++) {
      const u = i / count,
        point = path.getPointAt(u);
      part.position.set(x + point.x, y + point.y, z);
      part.rotation.z = path.getTangentAt(u).angle();
      part.updateMatrix();
      stitches.setMatrixAt(i, part.matrix);
    }
    wallet.add(stitches);
  }
  // Separate front, gussets and lining leave a real opening for the tokens.
  panel(4.66, 3.04, 0.34, 0.1, 0.09, blue, 0, -1.06, -0.55);
  panel(4.54, 2.96, 0.29, 0.035, 0.038, lining, 0, -1.07, -0.41);
  seam(4.44, 2.81, 0.24, 0, -1.06, -0.346);
  for (const side of [-1, 1]) {
    put(
      wallet,
      new RoundedBoxGeometry(0.21, 2.45, 0.95, 4, 0.09),
      navy,
      2.21 * side,
      -1.34,
      0,
    );
    put(
      wallet,
      new RoundedBoxGeometry(0.14, 2.36, 0.51, 4, 0.065),
      lining,
      2.3 * side,
      -1.36,
      0,
    );
  }
  put(
    wallet,
    new RoundedBoxGeometry(4.33, 0.25, 1.19, 4, 0.11),
    navy,
    0,
    -2.49,
    0,
  );
  panel(4.65, 2.62, 0.34, 0.05, 0.08, edge, 0, -1.28, 0.431);
  panel(4.68, 2.63, 0.35, 0.095, 0.105, blue, 0, -1.28, 0.551);
  seam(4.45, 2.4, 0.245, 0, -1.28, 0.709);
  // Clasp and polished metal button.
  put(
    wallet,
    new RoundedBoxGeometry(0.18, 0.84, 1.49, 4, 0.08),
    navy,
    2.47,
    -1.26,
    0.1,
  );
  panel(1.37, 0.78, 0.32, 0.115, 0.066, navy, 1.815, -1.26, 0.809);
  seam(1.24, 0.63, 0.24, 1.815, -1.26, 0.938);
  const disk = (radius: number, depth: number) =>
    new CylinderGeometry(radius, radius, depth, 96).rotateX(PI / 2);
  put(wallet, disk(0.244, 0.069), silver, 1.56, -1.26, 0.958);
  put(
    wallet,
    new TorusGeometry(0.206, 0.017, 12, 72),
    pearl,
    1.56,
    -1.26,
    0.992,
  );
  put(wallet, disk(0.183, 0.022), shiny, 1.56, -1.26, 0.997);
  // Raised metal inlay from the four facets of the brokex mark.
  for (const points of [
    [
      [256, 96],
      [128, 222],
      [128, 336],
      [184, 270],
    ],
    [
      [252, 162],
      [208, 256],
      [252, 350],
    ],
    [
      [260, 162],
      [304, 256],
      [260, 350],
    ],
    [
      [256, 416],
      [384, 290],
      [384, 176],
      [328, 242],
    ],
  ]) {
    const facet = new Shape();
    points.forEach(([x, y], i) =>
      facet[i ? "lineTo" : "moveTo"]((x - 256) * 0.0042, (256 - y) * 0.0042),
    );
    put(
      wallet,
      new ExtrudeGeometry(facet, {
        depth: 0.052,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
      }),
      pearl,
      -0.31,
      -1.28,
      0.708,
    );
  }

  const set = createCoinSet(logos);
  const { coins, finishes } = set;
  coins.forEach(({ base }, i) => {
    base.scale.setScalar(i === 1 ? 0.89 : 0.735);
    wallet.add(base);
  });

  // One reversible path. Both sets of faces are fully behind the front panel
  // at the midpoint, even when the user changes direction during the drop.
  const half = 0.54;
  let travel = 0,
    target = -1;
  let time = 0,
    last = 0,
    raf = 0,
    visible = false,
    paused = false;
  function queue() {
    if (visible && !raf && target >= 0) raf = requestAnimationFrame(render);
  }
  function render(now: number) {
    raf = 0;
    if (!visible) return;
    const dt = last ? Math.min(0.09, (now - last) / 1000) : 0;
    last = now;
    if (!paused) time += dt;
    travel += Math.max(-dt, Math.min(dt, target - travel));
    const cash = travel >= half;
    const elapsed = cash ? 2 * half - travel : travel;
    const t = paused ? 0 : time;
    const impact = Math.exp(-(((elapsed - half) / 0.105) ** 2));
    wallet.rotation.set(
      0.235 + 0.024 * impact,
      -0.36 + 0.055 * sin(t * 0.92),
      -0.035,
      "XYZ",
    );
    wallet.position.y = 0.065 * sin(t * 1.55) - 0.075 * impact;
    coins.forEach(({ base, fronts }, i) => {
      const side = i - 1;
      const u = Math.max(0, Math.min(1, (elapsed - i * 0.052) / 0.46));
      // A slight lift before the fall doubles as a soft rebound on the way out.
      const dip = Math.max(0, (u - 0.21) / 0.79);
      const depth = dip * dip * (3 - 2 * dip);
      const lift = 0.12 * sin(PI * Math.min(1, u / 0.43)) ** 2;
      const restY = side === 0 ? 1.93 : 0.98;
      base.position.set(
        side * (1.405 - 0.12 * depth),
        restY + lift - (restY + 1.29) * depth,
        side === 0 ? 0.156 : -0.105,
      );
      const open = 1 - Math.min(1, depth * 2.7);
      base.rotation.set(
        -0.13 * open,
        (0.33 + side * 0.31 + 0.16 * sin(PI * u)) * open,
        -side * 0.16 + 0.32 * sin(PI * u) * (cash ? -1 : 1),
      );
      for (const f of fronts) f.material = finishes[cash ? 0 : i + 1];
    });
    renderer.render(scene, camera);
    if (!paused) queue();
  }
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible && target >= 0) travel = target;
    last = 0;
    queue();
  });
  io.observe(canvas);
  const resize = new ResizeObserver(() => {
    if (canvas.clientWidth) {
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      queue();
    }
  });
  resize.observe(canvas);
  return {
    show(id: number, stop: boolean) {
      const immediate = target < 0 || !visible || stop;
      target = id ? 2 * half : 0;
      if (immediate) travel = target;
      paused = stop;
      queue();
    },
    dispose() {
      io.disconnect();
      resize.disconnect();
      cancelAnimationFrame(raf);
      wallet.traverse((o) => {
        if (o instanceof InstancedMesh && o.parent === wallet) o.dispose();
      });
      set.dispose();
      grain.dispose();
      materials.forEach((m) => m.dispose());
      dispose();
    },
  };
}
