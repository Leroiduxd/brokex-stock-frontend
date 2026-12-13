import { createStudio } from "./studio";

export async function createVault(canvas: HTMLCanvasElement) {
  const {
    scene,
    renderer,
    camera,
    objects: [building],
    dispose,
  } = await createStudio(canvas, ["vault"]);
  const roof = building.getObjectByName("Pediment")!;
  const dome = building.getObjectByName("Rotunda")!;
  const hall = building.getObjectByName("Arcade")!;
  let idle = false,
    paused = false,
    visible = false,
    raf = 0,
    angle = -0.425,
    offset = 0,
    opening = 0,
    parallax = 0,
    prev = 0;
  function queue() {
    if (visible && !raf) raf = requestAnimationFrame(draw);
  }
  function draw(time: number) {
    raf = 0;
    if (!visible) return;
    const rate = paused
      ? 1
      : 1 - Math.exp(-Math.min(time - prev || 16, 48) * 0.008);
    prev = time;
    const heading = (idle ? 0.48 : -0.425) + offset + (paused ? 0 : parallax);
    const delta = heading - angle,
      gap = Number(idle) - opening;
    angle += delta * rate;
    opening += gap * rate;
    building.rotation.y = angle;
    hall.position.y = 0.35 * opening;
    roof.position.y = 1.05 * opening;
    dome.position.y = 1.63 * opening;
    building.position.y = -2.37 - 0.815 * opening;
    camera.zoom = 1 / (1 + 0.24 * opening);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (!paused && Math.abs(delta) + Math.abs(gap) > 0.001) queue();
  }
  function scroll() {
    if (!visible || paused) return;
    const rect = canvas.getBoundingClientRect();
    parallax = 0.44 * ((rect.y + rect.height / 2) / innerHeight - 0.5);
    queue();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      scroll();
      queue();
    }
  });
  observer.observe(canvas);
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!(w && h)) return;
    renderer.setSize(w, h, false);
    camera.top = 3.35 * Math.max(1, h / w);
    camera.bottom = -camera.top;
    camera.right = (camera.top * w) / h;
    camera.left = -camera.right;
    queue();
  });
  resize.observe(canvas);
  const events = new AbortController();
  const opts = { signal: events.signal };
  window.addEventListener("scroll", scroll, { ...opts, passive: true });
  let start = 0,
    initial = 0;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      start = e.clientX;
      initial = offset;
    },
    opts,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!e.isPrimary || !canvas.hasPointerCapture(e.pointerId)) return;
      offset = initial + (e.clientX - start) * 0.011;
      queue();
    },
    opts,
  );
  return {
    update(next: boolean, stop: boolean) {
      if (idle !== next) {
        angle -= Math.round(angle / (2 * Math.PI)) * 2 * Math.PI;
        offset = 0;
      }
      idle = next;
      paused = stop;
      scroll();
      queue();
    },
    turn() {
      offset += Math.PI / 2;
      queue();
    },
    dispose() {
      cancelAnimationFrame(raf);
      events.abort();
      resize.disconnect();
      observer.disconnect();
      dispose();
    },
  };
}
