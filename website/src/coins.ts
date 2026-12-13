import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SRGBColorSpace,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createStudio } from "./studio";

const { cos, sin, PI } = Math;
export function face(logo?: HTMLImageElement) {
  const art = document.createElement("canvas");
  art.width = art.height = 768;
  const ctx = art.getContext("2d")!;
  ctx.translate(384, 384);
  ctx.fillStyle = ctx.strokeStyle = "white";
  if (logo) {
    // Fit square and portrait marks inside the same bounds as the NVIDIA face.
    const scale = Math.min(437 / logo.width, 292 / logo.height);
    const w = logo.width * scale,
      h = logo.height * scale;
    ctx.drawImage(logo, -w / 2, -h / 2, w, h);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillRect(-384, -384, 768, 768);
    ctx.globalCompositeOperation = "source-over";
  } else {
    ctx.lineWidth = 28;
    ctx.lineCap = "round";
    for (const a of [0, PI]) {
      ctx.beginPath();
      ctx.arc(0, 0, 234, a - 1.1, a + 1.1);
      ctx.stroke();
    }
    ctx.font = "bold 394px Arial";
    ctx.textAlign = "center";
    ctx.fillText("$", 0, 133);
  }
  for (let i = 0; i < 120; i++) {
    ctx.rotate(PI / 60);
    ctx.fillRect(-1.3, 314, 2.6, i % 5 === 0 ? 22 : 12);
  }
  const paint = ctx.createLinearGradient(-360, -360, 360, 360);
  paint.addColorStop(0, logo ? "#5892e7" : "#3e9afc");
  paint.addColorStop(0.4, logo ? "#0e3276" : "#095dd2");
  paint.addColorStop(0.95, logo ? "#031849" : "#00319c");
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = paint;
  ctx.fillRect(-384, -384, 768, 768);
  const texture = new CanvasTexture(art);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Both the walkthrough and the wallet use exactly the same milled coins.
export function createCoinSet(logos: HTMLImageElement[]) {
  const texture = [face(), ...logos.map(face)];
  const finishes = texture.map(
    (map) =>
      new MeshStandardMaterial({
        map,
        metalness: 0.08,
        roughness: 0.48,
        envMapIntensity: 0.16,
      }),
  );
  const steel = new MeshStandardMaterial({
    color: 0xe6f1ff,
    metalness: 0.89,
    roughness: 0.21,
  });
  const ink = new MeshStandardMaterial({
    color: 0x083792,
    metalness: 0.62,
    roughness: 0.3,
  });
  const edge = new MeshStandardMaterial({
    color: 0x76b7ff,
    metalness: 0.81,
    roughness: 0.23,
  });
  const body = new CylinderGeometry(0.99, 0.99, 0.185, 112).rotateX(PI / 2);
  const rim = new TorusGeometry(0.98, 0.036, 10, 112);
  const rim2 = new TorusGeometry(0.883, 0.011, 8, 112);
  const top = new CircleGeometry(0.97, 112);
  const tooth = new BoxGeometry(0.022, 0.02, 0.145);
  const coins = Array.from({ length: 3 }, () => {
    const base = new Group();
    const fronts = [];
    base.add(new Mesh(body, ink));
    const grooves = new InstancedMesh(tooth, edge, 158);
    const part = new Object3D();
    for (let i = 0; i < grooves.count; i++) {
      const t = (i * 2 * PI) / grooves.count;
      part.position.set(cos(t) * 0.993, sin(t) * 0.993, 0);
      part.rotation.z = t;
      part.updateMatrix();
      grooves.setMatrixAt(i, part.matrix);
    }
    base.add(grooves);
    for (const side of [1, -1]) {
      const outside = new Mesh(rim, steel),
        inside = new Mesh(rim2, edge);
      outside.position.z = side * 0.09;
      inside.position.z = side * 0.099;
      const cap = new Mesh(top, finishes[0]);
      cap.position.z = 0.096 * side;
      if (side === -1) cap.rotation.y = PI;
      base.add(cap, outside, inside);
      fronts.push(cap);
    }

    return { base, fronts };
  });

  return {
    coins,
    finishes,
    dispose() {
      texture.forEach((t) => t.dispose());
      for (const mat of [...finishes, ink, steel, edge]) mat.dispose();
      for (const { base } of coins)
        base.traverse((o) => {
          if (o instanceof InstancedMesh) o.dispose();
        });
    },
  };
}

export function lightCoins({
  scene,
  key,
  renderer,
}: Awaited<ReturnType<typeof createStudio>>) {
  key.position.set(-6, 8, 3);
  key.intensity = 1.48;
  scene.environmentIntensity = 1.16;
  renderer.toneMappingExposure = 0.91;
}

export async function createCoins(canvas: HTMLCanvasElement) {
  const logo = new Image();
  logo.src = "/logos/nvda-mono.png";
  await logo.decode();
  const studio = await createStudio(canvas, [], 512);
  const { scene, renderer, camera, dispose } = studio;
  camera.position.set(0, 0, 13);
  camera.lookAt(0, 0, 0);
  camera.left = -4;
  camera.right = 4;
  camera.top = 3.15;
  camera.bottom = -3.15;
  camera.updateProjectionMatrix();
  lightCoins(studio);
  renderer.shadowMap.enabled = false;
  const set = createCoinSet([logo]);
  const { coins, finishes } = set;
  scene.add(...coins.map((c) => c.base));
  const blue = new MeshStandardMaterial({
    color: 0x1261ef,
    metalness: 0.54,
    roughness: 0.23,
  });
  const ice = new MeshStandardMaterial({
    color: 0xb8dcff,
    metalness: 0.33,
    roughness: 0.18,
  });
  const chart = new Group();
  const bars = [0.95, 1.56, 1.34, 2.15, 2.98, 3.8].map((h, i) => {
    const bar = new Mesh(
      new RoundedBoxGeometry(0.58, h, 0.66, 3, 0.064),
      i % 3 === 2 ? ice : blue,
    );
    bar.geometry.translate(0, h / 2, 0);
    bar.position.x = (i - 2.5) * 0.8;
    chart.add(bar);
    return bar;
  });
  chart.position.set(0.35, -1.85, -1);
  chart.rotation.set(0.24, -0.38, 0);
  scene.add(chart);

  // Position, coin radius and pitch/yaw/roll, in orthographic scene units.
  const stack = [
    [0.54, -1.15, -0.6, 1.65, -1.05, -0.16, -0.25],
    [0.12, 0, 0, 1.65, -1.05, -0.16, -0.25],
    [-0.36, 1.19, 0.6, 1.65, -0.88, -0.14, -0.25],
  ];
  const purchase = [
    [-1.66, 0.68, -0.6, 1.27, -0.23, -0.52, -0.22],
    [1.71, 0.56, 0, 1.22, -0.16, 0.52, 0.21],
    [0, -0.64, 1, 1.48, -0.22, -0.26, 0.08],
  ];
  const sale = [[-1.28, -0.35, 1, 1.58, -0.26, -0.46, -0.2]];
  const single = [[0, 0.08, 0, 2.06, -0.31, -0.57, -0.15]];
  const poses = [stack, purchase, sale, single, single, sale];
  let frame = -1,
    stop = true,
    running = false,
    raf = 0,
    previous = 0,
    time = 0,
    start = 0,
    mx = 0,
    my = 0,
    px = 0,
    py = 0,
    current = stack,
    origin = stack;
  function queue() {
    if (running && !raf && frame >= 0) raf = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    raf = 0;
    if (!running) return;
    if (!stop && now - previous < 32) {
      queue();
      return;
    }
    const dt = Math.min(0.06, (now - previous) / 1000);
    if (!stop) time += dt;
    previous = now;
    const elapsed = (now - start) / 1000;
    const smooth = (t: number) => t * t * (3 - 2 * t);
    const limit = (v: number) => Math.max(0, Math.min(v, 1));
    px = stop ? px : px + (mx - px) * dt * 6;
    py = stop ? py : py + (my - py) * dt * 6;
    current = coins.map(({ base, fronts }, i) => {
      const pose = poses[frame][i] || [0, 0, 0, 0, 0, 0, 0];
      const from = origin[i] || [pose[0], pose[1], 0, 0, 0, 0, 0];
      const t = smooth(limit((elapsed - i * 0.065) / 0.86));
      const values = pose.map((v, k) => from[k] + (v - from[k]) * t);
      const [x, y, z, s, pitch, yaw, roll] = values;
      base.visible = s > 0.01;
      const wave = sin(time * 1.65 + i * 0.84);
      const stock = frame === 1 || frame === 3;
      if (t > 0.42)
        for (const top of fronts) top.material = finishes[Number(stock)];
      base.position.set(x + px * 0.18, y + 0.115 * wave + py * 0.12, z);
      base.scale.setScalar(Math.max(0, s));
      base.rotation.set(
        pitch + py * 0.23 + wave * 0.075,
        yaw + px * 0.38 + sin(time * 1.16) * 0.21 + t * 2 * PI,
        roll + 0.08 * wave,
        "ZXY",
      );
      return values;
    });
    chart.visible = frame % 3 === 2;
    if (chart.visible) {
      chart.rotation.y = -0.38 + px * 0.14;
      bars.forEach((bar, i) => {
        bar.scale.y = Math.max(
          0.001,
          smooth(limit((elapsed - i * 0.085) / 0.65)) *
            (1 + 0.065 * sin(time * 2.7 + i)),
        );
      });
    }
    renderer.render(scene, camera);
    if (!stop) queue();
  }
  const io = new IntersectionObserver(([entry]) => {
    running = entry.isIntersecting;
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
  const controller = new AbortController();
  const opts = { signal: controller.signal };
  canvas.addEventListener(
    "pointermove",
    (e) => {
      const r = canvas.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width) * 2 - 1;
      my = ((e.clientY - r.top) / r.height) * 2 - 1;
    },
    opts,
  );
  canvas.addEventListener(
    "pointerleave",
    () => {
      mx = my = 0;
    },
    opts,
  );
  return {
    show(id: number, pause: boolean) {
      if (frame !== id) {
        origin = frame === -1 ? poses[id] : current;
        start = performance.now() - (frame === -1 || pause ? 1500 : 0);
        frame = id;
      }
      if (pause) start = performance.now() - 1500;
      stop = pause;
      queue();
    },
    dispose() {
      controller.abort();
      io.disconnect();
      resize.disconnect();
      cancelAnimationFrame(raf);

      set.dispose();
      blue.dispose();
      ice.dispose();
      dispose();
    },
  };
}
