import {
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Path,
  PointLight,
  Shape,
  TorusGeometry,
  type Material,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createStudio } from "./studio";
import { face } from "./coins";

const { PI, sin, cos } = Math;
const tau = PI * 2;
const ease = (n: number) => n * n * (3 - 2 * n);

export async function createSafe(canvas: HTMLCanvasElement) {
  const logo = new Image();
  logo.src = "/logos/nvda-mono.png";
  await logo.decode();
  const { scene, renderer, key, camera, dispose } = await createStudio(
    canvas,
    [],
    512,
  );
  camera.position.set(0, 0, 15);
  camera.lookAt(0, 0, 0);
  camera.right = 4.98;
  camera.left = -camera.right;
  camera.top = 3.48;
  camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
  scene.environmentIntensity = 1.02;
  key.position.set(-4, 6, 6);
  key.intensity = 1.65;
  const metal = (color: number, metalness = 0.7, roughness = 0.24) =>
    new MeshStandardMaterial({ color, metalness, roughness });
  const cobalt = metal(0x0d49b9, 0.54),
    blue = metal(0x3179ed, 0.44),
    navy = metal(0x092457, 0.45),
    dark = metal(0x031335, 0.24, 0.52),
    silver = metal(0xe4edff, 0.81),
    satin = metal(0xb3cff8, 0.74, 0.34),
    white = metal(0xffffff, 0.16),
    gold = metal(0xffcc79, 0.75);
  const model = new Group();
  scene.add(model);
  const hinge = new Group(),
    door = new Group(),
    wheel = new Group();
  model.add(hinge);
  hinge.position.set(2.44, 0, 0.62);
  hinge.add(door);
  door.position.x = -2.44;
  door.add(wheel);
  const add = (
    parent: Group,
    geo: BufferGeometry,
    mat: Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const part = new Mesh(geo, mat);
    part.position.set(x, y, z);
    part.receiveShadow = part.castShadow = true;
    parent.add(part);
    return part;
  };
  function block(
    parent: Group,
    mat: Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.045,
  ) {
    return add(parent, new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z);
  }
  function disk(
    parent: Group,
    mat: Material,
    r: number,
    z: number,
    h: number,
    x = 0,
    y = 0,
    sides = 96,
  ) {
    return add(
      parent,
      new CylinderGeometry(r, r, h, sides).rotateX(PI / 2),
      mat,
      x,
      y,
      z,
    );
  }
  function ring(parent: Group, mat: Material, r: number, z: number, t: number) {
    return add(parent, new TorusGeometry(r, t, 12, 100), mat, 0, 0, z);
  }

  // A hollow front panel lets the door swing in front of the contents.
  const panel = new Shape();
  const a = 2.55,
    b = 2.22;
  panel.moveTo(-b, -a);
  panel.lineTo(b, -a);
  panel.quadraticCurveTo(a, -a, a, -b);
  panel.lineTo(a, b);
  panel.quadraticCurveTo(a, a, b, a);
  panel.lineTo(-b, a);
  panel.quadraticCurveTo(-a, a, -a, b);
  panel.lineTo(-a, -b);
  panel.quadraticCurveTo(-a, -a, -b, -a);
  const aperture = new Path();
  aperture.absarc(0, 0, 1.98, 0, tau, true);
  panel.holes.push(aperture);
  add(
    model,
    new ExtrudeGeometry(panel, {
      depth: 2.55,
      bevelSegments: 5,
      bevelThickness: 0.09,
      bevelSize: 0.09,
      curveSegments: 36,
    }),
    cobalt,
    0,
    0,
    -2.55,
  );
  block(model, satin, 0, 0, -2.56, 5.22, 5.22, 0.22, 0.11);
  block(model, navy, 0, 0, -2.73, 5.08, 5.08, 0.24, 0.12);
  disk(model, dark, 2, -1.34, 0.12);
  add(
    model,
    new CylinderGeometry(1.91, 1.91, 1.36, 96, 1, true)
      .rotateX(PI / 2)
      .scale(-1, 1, 1),
    navy,
    0,
    0,
    -0.61,
  );
  block(model, satin, 0, -1.44, -0.7, 2.52, 0.115, 1.08, 0.04);
  block(model, navy, 0, -1.54, -0.74, 2.25, 0.1, 1, 0.03);
  ring(model, silver, 2.18, 0.107, 0.099);
  ring(model, satin, 2.05, 0.112, 0.087);
  ring(model, dark, 1.96, 0.1, 0.036);
  ring(model, blue, 1.91, 0.067, 0.039);
  ring(model, blue, 1.87, -1.15, 0.048);
  for (const sign of [-1, 1]) {
    for (const z of [-0.4, -2.24])
      block(model, satin, 1.85 * sign, -2.7, z, 0.84, 0.29, 0.7, 0.07);
    for (const y of [-2.13, 2.13]) {
      disk(model, navy, 0.137, 0.108, 0.059, 2.13 * sign, y);
      disk(model, silver, 0.095, 0.15, 0.06, 2.13 * sign, y, 6);
    }
    block(model, navy, 2.45, sign * 1.35, 0.32, 0.48, 0.57, 0.53);
    add(
      model,
      new CylinderGeometry(0.187, 0.187, 0.79, 32),
      silver,
      2.44,
      sign * 1.35,
      0.62,
    );
    block(hinge, satin, -0.52, sign * 1.35, 0, 1.06, 0.31, 0.23);
  }
  for (let i = 0; i < 24; i++) {
    const angle = (tau * i) / 24;
    disk(
      model,
      navy,
      0.045,
      0.204,
      0.03,
      2.18 * cos(angle),
      2.18 * sin(angle),
      6,
    );
  }
  // The inside and outside of the door both carry the brokex mark.
  disk(door, silver, 2.16, 0, 0.31);
  for (const side of [-1, 1]) {
    const plate = new Group();
    plate.rotation.y = side < 0 ? PI : 0;
    (side < 0 ? door : wheel).add(plate);
    disk(plate, navy, 2.055, 0.16, 0.09);
    disk(plate, cobalt, 1.97, 0.223, 0.09);
    ring(plate, satin, 1.87, 0.265, 0.045);
    ring(plate, blue, 1.62, 0.276, 0.042);
    for (let i = 0; i < 10; i++) {
      const angle = (tau * i) / 10;
      block(
        plate,
        silver,
        1.19 * cos(angle),
        1.19 * sin(angle),
        0.316,
        1.04,
        0.135,
        0.13,
      ).rotation.z = angle;
      disk(
        plate,
        gold,
        0.094,
        0.405,
        0.071,
        1.64 * cos(angle),
        1.64 * sin(angle),
        6,
      );
    }
    ring(plate, silver, 1.65, 0.34, 0.075);
    disk(plate, silver, 0.91, 0.375, 0.19);
    disk(plate, navy, 0.818, 0.489, 0.073);
    disk(plate, cobalt, 0.752, 0.537, 0.052);
    ring(plate, gold, 0.77, 0.56, 0.027);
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
      const mark = new Shape();
      points.forEach(([x, y], i) =>
        mark[i ? "lineTo" : "moveTo"]((x - 256) * 0.00365, (256 - y) * 0.00365),
      );
      add(
        plate,
        new ExtrudeGeometry(mark, {
          depth: 0.032,
          bevelSize: 0.004,
          bevelThickness: 0.004,
        }),
        white,
        0,
        0,
        0.568,
      );
    }
  }

  const stock = new Group(),
    cash = new Group();
  model.add(stock, cash);
  const faces = [face(logo), face()];
  const caps = faces.map(
    (map) =>
      new MeshStandardMaterial({
        map,
        metalness: 0.08,
        roughness: 0.64,
        envMapIntensity: 0.22,
      }),
  );
  function coin(parent: Group, x: number, y: number, z: number, r: number) {
    const c = new Group();
    c.position.set(x, y, z);
    c.scale.setScalar(r);
    parent.add(c);
    disk(c, gold, 1, 0, 0.21);
    ring(c, silver, 0.96, 0.095, 0.043);
    ring(c, gold, 0.893, 0.12, 0.018);
    add(
      c,
      new CircleGeometry(0.935, 96),
      caps[Number(parent === cash)],
      0,
      0,
      0.111,
    ).castShadow = false;
    c.rotation.x = -0.19;
    return c;
  }
  coin(stock, -0.82, -0.57, -0.54, 0.82).rotation.y = -0.14;
  coin(stock, 0.82, -0.57, -0.54, 0.82).rotation.y = 0.11;
  coin(stock, 0, 0.87, -0.54, 0.84).rotation.y = -0.13;
  for (const sign of [-1, 1]) {
    for (let i = 0; i < (sign === 1 ? 6 : 4); i++) {
      const y = -1.285 + i * 0.187;
      const stack = add(
        cash,
        new CylinderGeometry(0.49, 0.49, 0.177, 64),
        i % 2 ? gold : silver,
        sign * 0.98,
        y,
        -0.82,
      );
      stack.rotation.z = -sign * 0.025;
    }
  }
  coin(cash, 0.04, -0.12, -0.31, 1.27).rotation.y = -0.15;
  const light = new PointLight(0xc9e7ff, 5, 5);
  light.position.set(-0.6, 0.68, 1.7);
  model.add(light);

  let visible = false,
    paused = false,
    short = false,
    displayedShort = false,
    open = true,
    progress = 0,
    raf = 0,
    prev = 0;
  function queue() {
    if (visible && !raf) raf = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(0.07, (now - prev) / 1000);
    prev = now;
    const switching = short !== displayedShort;
    progress = paused
      ? Number(open)
      : Math.min(
          1,
          Math.max(0, progress + dt * (switching ? -2.35 : open ? 1.3 : -1.6)),
        );
    const t = ease(progress);
    hinge.rotation.y = t * 2.26;
    wheel.rotation.z = -sin(PI * t) * 0.67;
    // Swap the contents only while the door covers the aperture.
    if (paused || progress === 0) displayedShort = short;
    stock.visible = !displayedShort;
    cash.visible = displayedShort;
    light.intensity = t * 1.55;
    model.rotation.set(0.195, 0.36 - 0.07 * t, 0, "XYZ");
    model.position.set(0.35 - 1.83 * t, 0.11, 0);
    renderer.render(scene, camera);
    if (progress !== Number(open) || displayedShort !== short) queue();
  }
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    queue();
  });
  const resize = new ResizeObserver(() => {
    if (canvas.clientWidth)
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    queue();
  });
  io.observe(canvas);
  resize.observe(canvas);
  return {
    update(nextShort: boolean, nextOpen: boolean, stop: boolean) {
      short = nextShort;
      open = nextOpen;
      paused = stop;
      queue();
    },
    dispose() {
      io.disconnect();
      resize.disconnect();
      cancelAnimationFrame(raf);
      faces.forEach((tex) => tex.dispose());
      new Set([
        ...caps,
        cobalt,
        blue,
        navy,
        dark,
        silver,
        satin,
        white,
        gold,
      ]).forEach((m) => m.dispose());
      dispose();
    },
  };
}
