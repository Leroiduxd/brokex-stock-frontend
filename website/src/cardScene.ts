import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from "three";
import { createStudio } from "./studio";

const { sin, cos, PI } = Math;

// Merge only the rigid parts of each miniature. Keep the pivots authored in
// Blender, while drawing the colonnade, for instance, once per finish.
function batch(part: Object3D) {
  part.updateWorldMatrix(true, true);
  const inverse = part.matrixWorld.clone().invert();
  const batches = new Map<MeshStandardMaterial, Mesh[]>();
  part.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    if (!batches.has(child.material)) batches.set(child.material, []);
    batches.get(child.material)!.push(child);
  });
  const matrix = new Matrix4(),
    v = new Vector3();
  for (const [material, meshes] of batches) {
    if (meshes.length < 2) continue;
    const points: number[] = [],
      normals: number[] = [],
      indices: number[] = [];
    for (const mesh of meshes) {
      const {
        attributes: { position, normal },
        index,
      } = mesh.geometry;
      const offset = points.length / 3;
      matrix.multiplyMatrices(inverse, mesh.matrixWorld);
      // The meshopt exports have normalized, interleaved attributes and uniform scales.
      for (let j = 0; j < position.count; j++) {
        v.fromBufferAttribute(position, j).applyMatrix4(matrix);
        points.push(v.x, v.y, v.z);
        v.fromBufferAttribute(normal, j).transformDirection(matrix);
        normals.push(v.x, v.y, v.z);
      }
      for (let j = 0; j < (index?.count ?? position.count); j++)
        indices.push(offset + (index ? index.getX(j) : j));
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
    geometry.setIndex(indices);
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    part.add(mesh);
  }
}

function rally(model: Group) {
  const arrow = model.getObjectByName("Trend")!;
  const floor = model.getObjectByName("Trading_floor")!;
  const arrowY = arrow.position.y;
  floor.parent!.add(arrow);
  batch(floor);
  const candles = Array.from({ length: 5 }, (_, i) => {
    const session = model.getObjectByName("Session_" + (i + 1))!;
    const pivot = new Group();
    pivot.position.y = 0.48 + 0.155 * i;
    session.add(pivot);
    for (const child of [...session.children]) {
      if (!/^(Candle|Wick|Glaze)/.test(child.name)) continue;
      child.position.y -= pivot.position.y;
      pivot.add(child);
    }
    return pivot;
  });
  return (t: number, focus: number) => {
    for (const [i, pivot] of candles.entries()) {
      const wave = (1 + sin(t * 1.65 - i * 1.1)) / 2;
      pivot.scale.y =
        1 - (0.34 + 0.055 * cos(i)) * (1 - wave) ** 1.6 * (1 - focus * 0.65);
    }
    arrow.position.y =
      arrowY + 0.055 + 0.24 * sin(1.65 * t - 4.1) + 0.12 * focus;
    return 0;
  };
}

function certificates(model: Group) {
  const cards = [1, 2, 3].map((i) => {
    const card = model.getObjectByName("Stock_certificate_" + i)!;
    batch(card);
    return { card, height: card.position.y, angle: card.rotation.z };
  });
  const arrow = model.getObjectByName("Return")!;
  batch(model.getObjectByName("Inventory")!);
  return (t: number, focus: number) => {
    for (const [i, { card, height, angle }] of cards.entries()) {
      const drop = ((1 - cos(t * 1.29 + 0.85 - i * 0.58)) / 2) ** 1.6;
      card.position.y = height - [0, 0.8, 1.56][i] * drop * (1 - 0.83 * focus);
      card.rotation.z =
        angle * (1 - drop * 0.8) + 0.065 * sin(t * 1.29 - i * 0.58);
    }
    arrow.position.y = 0.99 + 0.105 * cos(t * 2.58);
    return 0;
  };
}

function exchange(model: Group) {
  const [base, hall, roof, dome] = [
    "Foundation",
    "Arcade",
    "Pediment",
    "Rotunda",
  ].map((name) => model.getObjectByName(name)!);
  [base, hall, roof, dome].forEach(batch);
  return (t: number, focus: number) => {
    const open = focus + (1 - focus) * ((1 - cos(t * 1.08)) / 2) ** 1.65;
    hall.position.y = 0.28 * open;
    roof.position.y = 0.86 * open;
    dome.position.y = 1.65 * open;
    dome.rotation.y = 1.5 * open;
    model.position.y -= 0.29 * open;
    model.scale.setScalar(1 - 0.191 * open);
    return 0.135 * open;
  };
}

// A single transparent WebGL canvas and one lighting rig serve all three
// cards. Only the visible rectangles are drawn, leaving the links untouched.
export async function animateCards(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
) {
  const root = canvas.parentElement!;
  const studio = await createStudio(canvas, ["long", "short", "vault"], 512);
  if (signal.aborted) {
    studio.dispose();
    return;
  }
  const { objects, renderer, camera, scene, key, rim } = studio;
  // Cooler, more diffuse side lighting on the smaller porcelain models.
  key.position.set(-4, 7, 2.6);
  key.intensity = 2.65;
  rim.position.set(5, 3, -4);
  rim.intensity = 1.55;
  scene.environmentIntensity = 0.53;
  renderer.toneMappingExposure = 0.86;
  let raf = 0,
    last = 0,
    clock = 0;
  const resize = new ResizeObserver(layout);
  const visible = new Set<Element>();
  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visible.add(e.target);
      else visible.delete(e.target);
    }
    playback();
  });
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    root.classList.remove("playing");
    observer.disconnect();
    resize.disconnect();
    studio.dispose();
  };
  signal.addEventListener("abort", stop, { once: true });
  canvas.addEventListener("webglcontextlost", stop, { once: true, signal });
  const settings = [
    { yaw: -0.427, tilt: 0.393, size: 6.46, center: 2.26, rig: rally },
    { yaw: 0.489, tilt: 0.389, size: 5.88, center: 1.99, rig: certificates },
    { yaw: -0.427, tilt: 0.335, size: 6.6, center: 2.34, rig: exchange },
  ];
  const cards = Array.from(root.querySelectorAll<HTMLElement>(".print")).map(
    (el, i) => {
      const model = objects[i],
        config = settings[i];
      const pose = config.rig(model);
      const link = el.closest("a")!;
      let target = 0,
        x = 0,
        y = 0,
        focus = 0,
        dx = 0,
        dy = 0;
      function leave() {
        target = x = y = 0;
      }
      link.addEventListener(
        "pointermove",
        (e) => {
          if (e.pointerType === "touch") return;
          const r = el.getBoundingClientRect();
          target = 1;
          x = Math.max(
            -1,
            Math.min(1, (2 * (e.clientX - r.left)) / r.width - 1),
          );
          y = Math.max(
            -1,
            Math.min(1, (2 * (e.clientY - r.top)) / r.height - 1),
          );
        },
        { signal },
      );
      link.addEventListener("pointerleave", leave, { signal });
      link.addEventListener(
        "focus",
        () => {
          target = 1;
        },
        { signal },
      );
      link.addEventListener("blur", leave, { signal });
      resize.observe(el);
      observer.observe(el);
      model.visible = false;
      const rect = { x: 0, y: 0, w: 0, h: 0 };
      return {
        el,
        rect,
        draw(t: number, dt: number) {
          const rate = 1 - Math.exp(-dt * 6.5);
          focus += (target - focus) * rate;
          dx += (x - dx) * rate;
          dy += (y - dy) * rate;
          const { x: left, y: bottom, w, h } = rect;
          renderer.setViewport(left, bottom, w, h);
          renderer.setScissor(left, bottom, w, h);
          model.position.y =
            -config.center + 0.045 + 0.067 * sin(t * 1.51 + i) + 0.02 * focus;
          const adjustment = pose(t, focus);
          const tilt =
            config.tilt + 0.03 * sin(0.91 * t + i) - dy * 0.09 - adjustment;
          camera.position.set(0, 12 * sin(tilt), 12 * cos(tilt));
          camera.lookAt(0, 0, 0);
          const span = Math.min(0.94 * h, w * (w < h ? 1.06 : 1));
          camera.top = (0.5 * config.size * h) / span;
          camera.right = (camera.top * w) / h;
          camera.left = -camera.right;
          camera.bottom = -camera.top;
          camera.zoom = 1 + 0.018 * focus;
          camera.updateProjectionMatrix();
          model.rotation.y =
            config.yaw +
            0.275 * sin(0.84 * t - 0.38 * i) * (1 - 0.75 * focus) +
            dx * 0.4;

          model.visible = true;
          renderer.render(scene, camera);
          model.visible = false;
        },
      };
    },
  );
  function layout() {
    const area = canvas.getBoundingClientRect();
    renderer.setSize(area.width, area.height, false);
    for (const { rect, el } of cards) {
      const r = el.getBoundingClientRect();
      Object.assign(rect, {
        x: r.left - area.left,
        y: area.bottom - r.bottom,
        w: r.width,
        h: r.height,
      });
    }
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (last && now - last < 1000 / 30 - 1) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 30;
    last = now;
    clock += dt;
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    for (const card of cards) if (visible.has(card.el)) card.draw(clock, dt);
    if (!root.classList.contains("playing")) root.classList.add("playing");
  }
  function playback() {
    cancelAnimationFrame(raf);
    last = 0;
    if (!stopped && visible.size && !document.hidden)
      raf = requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", playback, { signal });
  resize.observe(canvas);
  layout();
}
