const { cos, sin, PI, sqrt } = Math;
const rad = PI / 180,
  tilt = 0.36,
  radius = 223;
type Vec = [number, number, number];
function point(lat: number, lon: number): Vec {
  return [sin(lon) * cos(lat), sin(lat), cos(lon) * cos(lat)];
}
// Build the points once. Each row has approximately equal spacing on the sphere.
function land(samples: Uint8Array) {
  const dots: Vec[] = [];
  for (let i = 0; i < samples.length; i += 3) {
    const lat = (samples[i] * PI) / 156 - PI / 2;
    const lon =
      ((samples[i + 1] * 256 + samples[i + 2]) * 2 * PI) /
        Math.round(312 * cos(lat)) -
      PI;
    dots.push(point(lat, lon));
  }
  return dots;
}
export function runGlobe(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const abort = new AbortController();
  let dots: Vec[] = [],
    visible = false,
    paused = true,
    short = false,
    clock = 0,
    frame = 0,
    last = 0,
    turn = -0.12,
    target = turn,
    drag: number | undefined,
    ratio = 1;
  const ocean = ctx.createRadialGradient(-52, 95, 20, 0, 0, radius);
  ocean.addColorStop(0, "#04102e");
  ocean.addColorStop(0.71, "#082965");
  ocean.addColorStop(0.92, "#0846a3");
  ocean.addColorStop(0.985, "#2c8cf6");
  ocean.addColorStop(1, "#b2f6ff");
  const light = ctx.createLinearGradient(0, -radius, 0, radius);
  light.addColorStop(0, "#acfcff");
  light.addColorStop(0.34, "#65b9ff");
  light.addColorStop(0.78, "#286fe3");
  light.addColorStop(1, "#2563aa");
  const grid: Vec[][] = [];
  for (let i = 0; i < 12; i++) {
    grid.push(
      Array.from({ length: 91 }, (_, j) =>
        point((j * 2 - 90) * rad, (i * PI) / 6),
      ),
    );
    if (i < 11)
      grid.push(
        Array.from({ length: 145 }, (_, j) =>
          point(((i - 5) * PI) / 12, (j * PI) / 72),
        ),
      );
  }
  function queue() {
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = 0;
    if (!visible) return;
    if (!paused && now - last < 32) {
      queue();
      return;
    }
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    if (!paused) {
      clock += dt;
      if (drag === undefined) target += dt * 0.118;
    }
    turn += (target - turn) * (paused ? 1 : 1 - Math.exp(-dt * 8));
    const a = cos(turn),
      b = sin(turn),
      c = cos(tilt),
      d = sin(tilt);
    let x = 0,
      y = 0,
      z = 0;
    function project([u, v, w]: Vec) {
      const f = w * a - u * b;
      x = radius * (u * a + w * b);
      y = radius * (f * d - v * c);
      z = v * d + f * c;
    }
    ctx.setTransform(ratio, 0, 0, ratio, ratio * 300, ratio * 258);
    ctx.clearRect(-301, -259, 602, 502);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, PI * 2);
    ctx.fillStyle = ocean;
    ctx.fill();
    ctx.beginPath();
    for (const line of grid) {
      let prev = false;
      for (const p of line) {
        project(p);
        if (z > 0) {
          if (prev) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        prev = z > 0;
      }
    }
    ctx.strokeStyle = "#99ccff32";
    ctx.lineWidth = 0.65;
    ctx.stroke();
    ctx.beginPath();
    for (const p of dots) {
      project(p);
      if (z < 0) continue;
      const r = 0.66 + 0.82 * z;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, PI * 2);
    }
    ctx.fillStyle = light;
    ctx.fill();
    // Subtle surface beacons travel with the map. The larger swap path stays readable while dragging.
    for (let i = 0; i < dots.length; i += 349) {
      project(dots[i]);
      if (z <= 0.1) continue;
      const t = (clock * 0.47 + i * 0.81) % 1;
      ctx.fillStyle = "#e8ffff";
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, 2 * PI);
      ctx.fill();
      ctx.strokeStyle = "rgba(164,237,255," + 0.8 * (1 - t) + ")";
      ctx.beginPath();
      ctx.arc(x, y, 2 + 11 * t, 0, 2 * PI);
      ctx.stroke();
    }
    ctx.save();
    ctx.scale(1, short ? -0.842 : 0.842);
    for (let i = 0; i < 3; i++) {
      ctx.rotate(0.54 + i * 0.47);
      const sweep = (clock * 0.65 + i * 2.35) % (PI * 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, 281, 109, 0, 0, 2 * PI);
      ctx.strokeStyle = "#89dfff5c";
      ctx.lineWidth = 0.85;
      ctx.stroke();
      for (let j = 0; j < 20; j++) {
        const t = sweep - j * 0.021;
        const u = 281 * cos(t),
          v = 109 * sin(t);
        if (sin(t) < 0 && sqrt(u * u + v * v) < radius) continue;
        ctx.beginPath();
        ctx.arc(u, v, j === 0 ? 2.45 : 1.55 - j * 0.065, 0, 2 * PI);
        ctx.fillStyle = "rgba(199,251,255," + (1 - j / 20) + ")";
        ctx.fill();
      }
    }
    ctx.restore();
    if (!paused) queue();
  }
  fetch("/art/land.bin", { signal: abort.signal })
    .then((response) => response.arrayBuffer())
    .then((buffer) => {
      dots = land(new Uint8Array(buffer));
      queue();
    })
    .catch(() => {
      /* The network and grid remain available offline. */
    });
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    queue();
  });
  io.observe(canvas);
  const ro = new ResizeObserver(() => {
    ratio = (Math.min(2, window.devicePixelRatio) * canvas.clientWidth) / 600;
    canvas.width = Math.round(600 * ratio);
    canvas.height = Math.round(500 * ratio);
    queue();
  });
  ro.observe(canvas);
  const opts = { signal: abort.signal };
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      canvas.setPointerCapture(e.pointerId);
      drag = e.clientX;
    },
    opts,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (drag === undefined) return;
      target += ((e.clientX - drag) * 5) / canvas.clientWidth;
      drag = e.clientX;
      queue();
    },
    opts,
  );
  canvas.addEventListener(
    "lostpointercapture",
    () => {
      drag = undefined;
    },
    opts,
  );
  return {
    update(stop: boolean, sale: boolean) {
      if (short !== sale) target += sale ? 1.4 : -1.4;
      short = sale;
      paused = stop;
      queue();
    },
    turn() {
      target += PI * 0.54;
      queue();
    },
    dispose() {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(frame);
      abort.abort();
    },
  };
}
