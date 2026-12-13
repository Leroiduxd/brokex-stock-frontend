import {
  AdditiveBlending,
  CanvasTexture,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  type Material,
  type Texture,
} from "three";
import { towerLight } from "./towerLight";
import { createStudio } from "./studio";

const { PI, sin, cos } = Math;

type Tick = (seconds: number) => void;
function part(model: Group, name: string) {
  const node = model.getObjectByName("Rig" + name);
  if (!node) throw new Error("Missing tower assembly " + name);
  return node;
}
function sequence(count: number, make: (n: number) => Tick): Tick {
  const updates = Array.from({ length: count }, (_, i) => make(i));
  return (t) => updates.forEach((update) => update(t));
}

function dome(model: Group): Tick {
  const roof = part(model, "Dome"),
    a = part(model, "Orbit0"),
    b = part(model, "Orbit1");
  return (t) => {
    roof.rotation.y = t * 0.087;
    a.rotation.y = t * 1.1;
    b.rotation.y = -t * 0.8;
  };
}

function cards(model: Group) {
  return sequence(2, (i) => {
    const card = part(model, "Card" + i);
    return (t) => {
      const phase = t * 1.65 + i * PI;
      card.position.y = 0.2 * (1 - cos(phase));
      card.rotation.y = 0.085 * sin(phase);
      card.rotation.z = 0.045 * sin(phase + 0.6);
    };
  });
}
function vault(model: Group): Tick {
  const wheel = part(model, "Wheel");
  return (t) => {
    wheel.rotation.y = -1.05 * t + 0.23 * sin(2.5 * t);
  };
}
function inventory(model: Group) {
  return sequence(12, (i) => {
    const file = part(model, "File" + i);
    return (t) => {
      const phase = t * 1.45 - (i < 6 ? i : 11 - i) * 0.94 + (i >= 6 ? PI : 0);
      file.position.y = 0.45 * ((1 + cos(phase)) / 2) ** 3;
    };
  });
}
function exchange(model: Group): Tick {
  const prices = [0.76, 1.33, 1.08, 1.59, 1.94];
  const move = sequence(prices.length, (i) => {
    const body = part(model, "Body" + i),
      wick = part(model, "Wick" + i);
    const reference = prices[i];
    return (t) => {
      const phase = t * 2.15 - i * 1.25;
      const price =
        reference + 0.15 + 0.33 * sin(phase) + 0.1 * sin(phase * 2.3);
      // The pins telescope from the floor. The body stays on its own pin.
      const scale = 0.86 + 0.19 * cos(phase * 1.5);
      body.scale.y = scale;
      body.position.y =
        Math.max(0.44, price - 0.27) - (reference - 0.27) * scale;
      wick.scale.y =
        (Math.max(0.44, price - 0.27) + 0.38 * scale + 0.19) /
        (reference + 0.23);
    };
  });
  return (t) => {
    move(t);
    model.rotation.y = 0.2 * sin(0.83 * t);
  };
}

// A soft halo around a small hot core. All the signals share one texture.
function makeGlow() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.14, "#fffffff2");
  g.addColorStop(0.31, "#ffffff65");
  g.addColorStop(1, "#ffffff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}
function spark(
  parent: Object3D,
  glow: Texture,
  size: number,
  color = 0x65eaff,
) {
  const sprite = new Sprite(
    new SpriteMaterial({
      map: glow,
      blending: AdditiveBlending,
      color,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sprite.scale.setScalar(size);
  parent.add(sprite);
  return sprite;
}

function oracle(model: Group, glow: Texture): Tick {
  const frame = part(model, "Oracle"),
    core = part(model, "Core");
  const flash = spark(core, glow, 1.65);
  flash.position.set(0.18, 1.37, 0.4);
  const signals = sequence(6, (i) => {
    const angle = (i * PI) / 3;
    const x = 1.74 * cos(angle),
      z = -1.74 * sin(angle);
    const node = spark(model, glow, 0.65);
    node.position.set(x, 0.76, z);
    const trail = sequence(10, (k) => {
      const dot = spark(
        model,
        glow,
        k === 0 ? 0.32 : 0.21 - 0.014 * k,
        k === 0 ? 0xffffff : 0x35dfff,
      );
      return (time) => {
        const u = (time - k * 0.027) / 0.94;
        dot.visible = u > 0 && u < 1;
        if (!dot.visible) return;
        const arc = sin(PI * u);
        dot.position.set(
          x * (1 - u),
          0.76 + arc * 0.39 + 0.47 * u,
          z * (1 - u),
        );
        dot.material.opacity = Math.min(1, arc * 5) * (1 - 0.075 * k);
      };
    });
    return (t) => {
      const time = (t + i * 0.54) % 3.24;
      node.material.opacity = Math.max(0, 1 - time * 2);
      trail(time);
    };
  });
  return (t) => {
    frame.rotation.y = 0.99 * t;
    core.position.y = 0.19 + 0.06 * sin(t * 2.4);
    flash.material.opacity = 0.49 * Math.exp(-((t + 0.27) % 0.54) * 7);
    signals(t);
  };
}

function tanks(
  model: Group,
  glow: Texture,
  materials: Material[],
  { water, glass }: Awaited<ReturnType<typeof towerLight>>,
): Tick {
  const surface = new MeshBasicMaterial({ color: 0x4ab6ff });
  const foam = new MeshBasicMaterial({ color: 0xc2f5ff });
  materials.push(surface, foam);
  const heights = [0.79, 1.45, 1.98];
  const bubbleGeometry = new SphereGeometry(0.018, 8, 6);
  const tanks = heights.map((height, i) => {
    const tank = new Group();
    tank.position.set((i - 1) * 1.09, 0.21, 0);
    model.add(tank);
    const shell = new Mesh(
      new CylinderGeometry(0.464, 0.464, height, 64, 1, true),
      glass,
    );
    shell.position.y = height / 2;
    const liquid = new Mesh(new CylinderGeometry(0.447, 0.447, 1, 64), water);
    const cap = new Mesh(new CylinderGeometry(0.45, 0.45, 0.026, 64), surface);
    const rim = new Mesh(new TorusGeometry(0.443, 0.014, 8, 64), foam);
    rim.rotation.x = PI / 2;
    tank.add(shell, liquid, cap, rim);
    const bubbles = Array.from({ length: 6 }, (_, k) => {
      const bubble = new Mesh(bubbleGeometry, foam);
      bubble.scale.setScalar(0.66 + 0.26 * cos(k * 8));
      tank.add(bubble);
      return bubble;
    });
    return (t: number, fill: number) => {
      liquid.scale.y = fill;
      liquid.position.y = fill / 2;
      rim.position.y = cap.position.y = fill;
      bubbles.forEach((b, k) => {
        const angle = 0.29 + k * 0.34 + 0.08 * sin(t * 3 + k);
        b.position.set(
          0.45 * cos(angle),
          fill * ((k * 0.39 + t * 0.36) % 1),
          0.45 * sin(angle),
        );
      });
    };
  });
  // Equal radii: each pair transfers exactly the same height through the pipe.
  const states = [
    [0.7, 1.25, 0.62],
    [0.14, 1.25, 1.18],
    [0.14, 0.55, 1.88],
    [0.7, 0.55, 1.32],
  ];
  const routes = [
    [0, 2],
    [1, 2],
    [2, 0],
    [2, 1],
  ];
  const pulses = sequence(6, (i) => {
    const light = spark(model, glow, 0.35 - 0.035 * i);
    return (phase) => {
      const [a, b] = routes[Math.floor(phase)];
      const u = (phase % 1) - i * 0.03;
      light.visible = u >= 0 && u < 0.84;
      light.position.set((a - 1 + ((b - a) * u) / 0.84) * 1.09, 0.29, 0.98);
    };
  });
  return (t) => {
    const phase = (t / 1.94) % 4,
      a = Math.floor(phase),
      b = (a + 1) % 4;
    const mix = (1 - cos(PI * (phase % 1))) / 2;
    tanks.forEach((tank, i) =>
      tank(t, states[a][i] * (1 - mix) + states[b][i] * mix),
    );
    pulses(phase);
  };
}

function stocks(model: Group) {
  return sequence(7, (i) => {
    const tile = part(model, "Tile" + i);
    const angle = ((i - 1) * PI) / 3;
    return (t) => {
      const lift = ((1 + cos(2 * t - angle)) / 2) ** 4;
      tile.position.y = i ? 0.48 * lift : 0.115 * (1 - cos(t * 2));
    };
  });
}
function settlement(model: Group, glow: Texture): Tick {
  const stack = sequence(3, (i) => {
    const layer = part(model, "Ledger" + i);
    return (t) => {
      const open = (1 - cos(1.6 * t)) / 2;
      layer.position.y = (0.04 + i * 0.33) * open;
      layer.rotation.y = i * 0.125 * open;
    };
  });
  const bus = sequence(4, (i) => {
    const light = spark(model, glow, 0.43);
    return (t) => {
      const d = 1.85 - 0.92 * ((t * 0.91 + i * 0.25) % 1);
      light.position.set(cos((i * PI) / 2) * d, 0.47, -sin((i * PI) / 2) * d);
    };
  });
  return (t) => {
    stack(t);
    bus(t);
  };
}

// One renderer follows the existing CSS transitions, including both models
// while they pass each other. The viewport matches Blender's upper square.
export async function playTower(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
) {
  const host = canvas.parentElement!;
  const slots = [...host.querySelectorAll<HTMLElement>(".miniature")];
  const studio = await createStudio(
    canvas,
    slots.map((_, i) => "tower/" + (i + 1)),
    1024,
  );
  if (signal.aborted) {
    studio.dispose();
    return;
  }
  const { objects, renderer, scene, camera } = studio;
  const glow = makeGlow();
  const materials: Material[] = [],
    textures: Texture[] = [glow];
  renderer.shadowMap.enabled = false;
  objects.forEach((model, i) => {
    model.visible = false;
    if (i >= 3) model.add(part(objects[i % 3], "Stand").clone());
  });
  renderer.autoClear = false;
  renderer.setPixelRatio(Math.min(2, Math.max(1.35, devicePixelRatio)));
  camera.position.set(4.8, 6.19, 10);
  camera.lookAt(0, 0.32, 0);
  camera.left = -2.73;
  camera.right = camera.top = 2.73;
  camera.bottom = 2.73 - (5.46 * 10) / 7;
  camera.updateProjectionMatrix();
  let tankMaterials;
  try {
    tankMaterials = await towerLight(
      objects,
      camera,
      signal,
      textures,
      materials,
    );
  } catch (error) {
    materials.forEach((m) => m.dispose());
    textures.forEach((texture) => texture.dispose());
    studio.dispose();
    throw error;
  }
  const ticks = [
    dome(objects[0]),
    cards(objects[1]),
    vault(objects[2]),
    inventory(objects[3]),
    exchange(objects[4]),
    oracle(objects[5], glow),
    tanks(objects[6], glow, materials, tankMaterials),
    stocks(objects[7]),
    settlement(objects[8], glow),
  ];
  let raf = 0,
    last = 0,
    stopped = false;
  const times = objects.map(() => 0);
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (now - last < 1000 / 30 - 1) return;
    const dt = Math.min(0.085, (now - last) / 1000);
    last = now;
    const area = host.getBoundingClientRect();
    renderer.clear();
    for (let i = slots.length - 1; i >= 0; i--) {
      const slot = slots[i];
      if (getComputedStyle(slot).visibility === "hidden") continue;
      const rect = slot.getBoundingClientRect();
      const height = (rect.width * 10) / 7;
      if (rect.top >= area.bottom || rect.top + height <= area.top) continue;
      const model = objects[i];
      ticks[i]((times[i] += dt));
      model.visible = true;
      renderer.setViewport(
        rect.left - area.left,
        area.bottom - rect.top - height,
        rect.width,
        height,
      );
      renderer.clearDepth();
      renderer.render(scene, camera);
      model.visible = false;
    }
    host.classList.add("liveTower");
  }
  const resize = new ResizeObserver(() =>
    renderer.setSize(host.clientWidth, host.clientHeight, false),
  );
  resize.observe(host);
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    if (entry.isIntersecting) raf = requestAnimationFrame(frame);
  });
  visibility.observe(host);
  function dispose() {
    if (stopped) return;
    stopped = true;
    visibility.disconnect();
    resize.disconnect();
    cancelAnimationFrame(raf);
    host.classList.remove("liveTower");
    scene.traverse((obj) => {
      if (obj instanceof Sprite) obj.material.dispose();
    });
    materials.forEach((m) => m.dispose());
    textures.forEach((texture) => texture.dispose());
    studio.dispose();
  }
  signal.addEventListener("abort", dispose, { once: true });
  canvas.addEventListener("webglcontextlost", dispose, { once: true, signal });
}
