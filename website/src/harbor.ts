// Source-space coordinates for the two art-directed crops in <picture>.
type Context = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const phase = (x: number) => x - Math.floor(x);

function surface(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d")!;
}

// Recover soft cloud edges against the blue gradient, once per source.
// The lower and side edges dissolve into the next bank of clouds.
function cloud(
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  streak = false,
) {
  const c = surface(w, h);
  c.drawImage(img, -x, -y);
  const pixels = c.getImageData(0, 0, w, h);
  const d = pixels.data;
  for (let j = 0; j < h; j++) {
    const sky = streak ? 2 : (img.naturalWidth === 1024 ? 21 : 8) + j * 0.13;
    for (let i = 0; i < w; i++) {
      const index = (j * w + i) * 4;
      const a = clamp((d[index] - sky - 5) / 202);
      const edge = streak
        ? clamp(i / 118) * clamp((w - 1 - i) / 40)
        : clamp(Math.min(i, w - 1 - i) / (w * 0.21)) *
          clamp((h - j - 1) / (h * 0.44));
      d[index] = Math.min(255, 215 + a * 35);
      d[index + 1] = Math.min(255, 233 + a * 12);
      d[index + 2] = 255 - 27 * a;
      d[index + 3] = 255 * a * edge;
    }
  }
  c.putImageData(pixels, 0, 0);
  return c.canvas;
}

function atmosphere(img: HTMLImageElement, phone: boolean) {
  const puff = phone
    ? cloud(img, 332, 1002, 148, 70)
    : cloud(img, 1080, 152, 184, 100);
  const wisps = phone ? null : cloud(img, 0, 0, 426, 110, true);
  // Occlusion follows each roof, including the radio mast and suspension cable.
  const skyline = new Path2D(
    phone
      ? "M0 0H655V940L669 996 612 1102V1067L583 1059 547 1074V1140H537L532 1012 524 1008V1000L511 975 507 920 503 976 490 1000V1008L480 1012V1140H459V1077L439 1072 418 1081V1121L384 1114 366 1123V1150H363V1142H356V1127H351V1115H346V1100H340L339 1068 337 1100H332V1112H327V1126H318V1140H311V1164H267L265 1125 263 1164H0Z"
      : "M0 0H1493V74L1506 90 1514 137 1436 288V242L1401 233 1354 253V330H1339L1334 166 1323 162V151L1305 118 1301 30 1297 118 1279 151V162L1266 166V320H1249V261L1213 252 1187 266V317L1145 310 1119 322V341H1108V326H1102V312H1096V303H1091V290H1086L1085 245 1083 290H1075V300H1070V312H1066V327H1060V343H1055V347H1049V380H0Z",
  );
  const clear = surface(470, 135);
  if (wisps) {
    clear.drawImage(img, 443, 0, 402, 135, 0, 0, 470, 135);
    clear.globalCompositeOperation = "destination-in";
    for (const [w, h] of [
      [470, 0],
      [0, 135],
    ]) {
      const blend = clear.createLinearGradient(0, 0, w, h);
      blend.addColorStop(0.7, "white");
      blend.addColorStop(1, "transparent");
      clear.fillStyle = blend;
      clear.fillRect(0, 0, 470, 135);
    }
  }
  const backdrop = surface(900, 305);
  // The highest cumulus silhouettes move freely against the blue above
  // the roofs. Farther down they blend into the stationary coastal haze.
  const haze = backdrop.createLinearGradient(0, 40, 0, 305);
  haze.addColorStop(0, "rgba(10,116,226,0)");
  haze.addColorStop(0.28, phone ? "#198cf4" : "#0e79e5");
  haze.addColorStop(0.46, phone ? "#2090f9f8" : "#117de7f8");
  haze.addColorStop(0.72, phone ? "#2294fa90" : "#167fe990");
  haze.addColorStop(1, "rgba(35,145,240,0)");
  backdrop.fillStyle = haze;
  backdrop.fillRect(0, 40, 900, 265);
  const left = backdrop.createLinearGradient(0, 0, 350, 0);
  left.addColorStop(0, "white");
  left.addColorStop(1, "transparent");
  backdrop.globalCompositeOperation = "destination-out";
  backdrop.fillStyle = left;
  backdrop.fillRect(0, 40, 350, 265);

  return (ctx: Context, t: number) => {
    ctx.save();
    ctx.clip(skyline);
    const x0 = phone ? 0 : 737,
      y0 = phone ? 875 : 0;
    const sx = phone ? 0.91 : 1,
      sy = phone ? 0.79 : 1;
    ctx.drawImage(backdrop.canvas, x0, y0, 900 * sx, 305 * sy);
    if (wisps) {
      // A clean strip of uninterrupted sky under the moving cirrus.
      ctx.drawImage(clear.canvas, 0, 0);
      for (let i = 0; i < 2; i++) {
        const f = phase(0.18 + 0.48 * i + t / 88);
        const x = 2020 * f - 510;
        ctx.globalAlpha = 0.83 * clamp((0.88 - f) * 5);
        ctx.drawImage(wisps, x, 5 + i * 36, 440, 108);
      }
    }
    ctx.globalAlpha = 1;
    // Keep a distant haze, with two independently travelling cloud fronts.
    ctx.translate(x0, y0);
    ctx.scale(sx, sy);

    for (let layer = 0; layer < 2; layer++) {
      const gap = layer ? 156 : 207;
      for (let i = 0; i < 7; i++) {
        const x =
          ((i * gap + t * (phone ? 1.45 : 1) * (layer ? 14 : 8) + 125 * layer) %
            (gap * 7)) -
          220;
        if (x > 838) continue;
        const center = x + 120;
        const size = 1 + 0.22 * sin(14 * i + layer);
        const y =
          286 - center * 0.25 + sin(i * 4.25 + layer * 11) * 24 + layer * 50;
        ctx.globalAlpha = clamp((center - 50) / 455) * (layer ? 0.81 : 0.91);
        ctx.drawImage(
          puff,
          x,
          y + 4 * sin(t * 0.27 + i),
          255 * size,
          153 * size,
        );
      }
    }
    // Feather the bottom of the cloud belt above the low roofs.
    const bottom = phone ? 355 : 378;
    const edge = ctx.createLinearGradient(0, bottom - 110, 0, bottom);
    edge.addColorStop(0, "transparent");
    edge.addColorStop(1, "white");
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = edge;
    ctx.fillRect(-240, bottom - 110, 1250, 155);
    ctx.restore();
  };
}

function ferry(img: HTMLImageElement, phone: boolean) {
  const c = surface(140, 60);
  const outline = new Path2D(
    phone
      ? "M13 44L18 36H30L35 29H24L26 26 42 25 43 23H54L55 25 75 24V20H67L70 18H89V20H82L83 24 97 25 103 29H91L94 33H107L111 38H122L110 51 18 51Z"
      : "M7 40L14 32H25L32 25H21L24 23 43 21V19H55L57 21H78V16H73L75 14H95V16H91L92 20 104 21 110 25H97L101 29 114 30 118 34H129L117 47 12 47Z",
  );
  c.save();
  c.clip(outline);
  c.drawImage(img, phone ? -150 : -470, phone ? -1420 : -700);
  c.restore();
  c.translate(phone ? -4 : 0, phone ? 3 : 0);
  c.lineWidth = 1.35;
  c.strokeStyle = "#faf9ee";
  c.stroke(
    new Path2D(
      "M40 23L36 9M35 15L44 20H58M84 16L79 2M77 20H91M81 16V21M90 16V21",
    ),
  );
  return c.canvas;
}

// Sample quiet water from the same bank to uncover the river as the boat leaves.
function river(img: HTMLImageElement, phone: boolean) {
  const width = img.naturalWidth;
  const top = phone ? 1420 : 700;
  const c = surface(width, img.naturalHeight - top);
  c.drawImage(img, 0, -top);
  const patch = surface(phone ? 300 : 650, c.canvas.height);
  const p = patch.canvas.width;
  const start = phone ? 4 : 11;
  for (let y = start; y < c.canvas.height; y++) {
    const foam = phone ? y >= 44 && y <= 59 : y >= 37 && y <= 54;
    const source = foam ? y + 22 : y;
    const span = phone ? 149 : 350;
    for (let x = 0; x < p; x += span) {
      patch.drawImage(img, 0, top + source, span, 1, x, y, span, 1);
    }
  }
  patch.globalCompositeOperation = "destination-in";
  const fade = patch.createLinearGradient(0, 0, p, 0);
  fade.addColorStop(0, "white");
  fade.addColorStop(0.94, "white");
  fade.addColorStop(1, "transparent");
  patch.fillStyle = fade;
  patch.fillRect(0, 0, p, c.canvas.height);
  if (!phone) {
    // Mast tips extend just above the waterline in the landscape composition.
    c.drawImage(img, 525, 700, 10, 11, 501, 0, 10, 11);
    c.drawImage(img, 560, 700, 11, 11, 545, 0, 11, 11);
  }
  c.drawImage(patch.canvas, 0, 0);
  return c.canvas;
}

// Wave fronts spread away from the hull. Short-lived foam is left behind
// at the water's speed, with individual highlights breaking on the bow.
function crossing(
  ctx: Context,
  boat: HTMLCanvasElement,
  phone: boolean,
  t: number,
  width: number,
) {
  const speed = phone ? 35 : 46;
  const route = width + 205;
  const x = ((t * speed + (phone ? 220 : 537) + 75) % route) - 75;
  const y = (phone ? 1472 : 750) + 3 * sin(t * 0.51) + 0.95 * sin(t * 3.1);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#072f5e";
  ctx.globalAlpha = 0.52;
  ctx.beginPath();
  ctx.ellipse(0, 0, 61, 2.4, 0, 0, 2 * PI);
  ctx.fill();
  // Broken, upside-down reflection at the waterline.
  ctx.save();
  ctx.scale(1, -1);
  for (let i = 1; i < 37; i += 2) {
    ctx.globalAlpha = 0.42 * (1 - i / 38);
    ctx.drawImage(
      boat,
      0,
      (phone ? 51 : 47) - i,
      140,
      1.3,
      -70 + sin(i * 12 + t * 2) * 8,
      -i,
      140,
      1.4,
    );
  }
  ctx.restore();
  ctx.fillStyle = "#eaf9ff";
  const wake = clamp((width + 130 - x) / 110);
  for (let i = 0; i < 245; i++) {
    const f = phase((t * speed) / 405 + i * 0.618);
    const dx = f * 405;
    const side = i % 2 ? 1 : -1;
    const dy =
      (1.1 + f * 10) * side * (0.4 + 0.6 * sin(i * 354)) +
      sin(dx * 0.1 + t * 3) * 1.1;
    ctx.globalAlpha = wake * (1 - f) ** 2 * (0.55 + 0.24 * cos(i * 27 + t * 4));
    ctx.beginPath();
    ctx.ellipse(
      -49 - dx,
      dy,
      5 + f * 16,
      1.1 + cos(i * 76) * 0.7,
      0,
      0,
      PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.rotate(0.014 * sin(t * 2.35));
  ctx.drawImage(boat, -68, phone ? -51 : -47);
  ctx.restore();
  for (let i = 0; i < 65; i++) {
    const f = phase(t * 1.35 + i * 0.613);
    ctx.globalAlpha = (1 - f) * 0.94;
    ctx.fillRect(
      (phone ? 48 : 53) - f * 112,
      1 + sin(28 * i) * 1.7 - 3 * Math.exp(-10 * f),
      5 + (i % 8),
      1.5,
    );
  }
  ctx.restore();
}

function water(img: HTMLImageElement, phone: boolean) {
  const boat = ferry(img, phone);
  const plate = river(img, phone);
  const top = phone ? 1420 : 700;
  const width = img.naturalWidth;
  return (ctx: Context, t: number) => {
    ctx.drawImage(plate, 0, top);
    // Only the reflected light moves. The bottom of each pier stays fixed.
    for (let i = phone ? 24 : 31; i < plate.height; i += 2) {
      const offset =
        (i - 20) *
        0.074 *
        (sin(t * 2.1 - i * 0.61) + 0.6 * cos(i * 5 + t * 2.66));
      ctx.drawImage(
        plate,
        8,
        i,
        width - 16,
        2,
        8 + offset,
        top + i,
        width - 16,
        2,
      );
    }
    ctx.save();
    ctx.fillStyle = "#fffbe0";
    for (let i = 0; i < 155; i++) {
      ctx.globalAlpha =
        0.56 * Math.max(0, sin(t * (1.3 + (i % 3)) + i * 4.2)) ** 5;
      const x = phase(i * 0.618034) * width;
      const y =
        top + plate.height - 1 - phase(i * 0.38271) * (plate.height - 34);
      ctx.fillRect(x + 5 * sin(t + i), y, 3 + (i % 10), 1.25);
    }
    ctx.restore();
    crossing(ctx, boat, phone, t, width);
  };
}

function gulls(ctx: Context, phone: boolean, t: number) {
  ctx.save();
  const x = phone
    ? phase(0.33 + t / 24) * 1390 - 180
    : phase(0.52 + t / 36) * 2410 - 210;
  // A loose formation banks above the waterfront, alternating flaps and glides.
  const y = phone ? 953 - 36 * sin(t * 0.28) : 104 + 24 * sin(t * 0.32);
  ctx.translate(x, y);
  for (const [dx, dy, size] of [
    [0, 0, 1],
    [-72, -27, 0.75],
    [-115, 21, 0.63],
    [-160, 6, 0.46],
  ]) {
    ctx.save();
    const u = t + dx * 0.022;
    const flap = sin(u * 9.6) * clamp(2.4 * sin(u * 1.6));
    ctx.translate(dx, dy + 12 * sin(u * 1.5));
    const s = size * (phone ? 1.26 : 1);
    ctx.scale(s, s);
    ctx.rotate(0.24 * cos(u * 1.5));
    ctx.beginPath();
    ctx.moveTo(-20, -7 + flap * 14);
    ctx.quadraticCurveTo(-9, -12 + flap * 6, 0, -1);
    ctx.quadraticCurveTo(8, -11 - flap * 3, 18, -7 + flap * 12);
    ctx.quadraticCurveTo(9, -7 - flap * 2, 3, 2);
    ctx.lineTo(-2, 3);
    ctx.quadraticCurveTo(-9, -8 + flap * 6, -20, -7 + flap * 14);
    ctx.fillStyle = "#174472";
    ctx.fill();
    ctx.strokeStyle = "#fff7df";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-17, -8 + flap * 13);
    ctx.quadraticCurveTo(-9, -11 + flap * 6, 0, 0);
    ctx.quadraticCurveTo(6, -8 - flap * 3, 14, -8 + flap * 10);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function animateHarbor(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  let frame = 0,
    previous = 0,
    time = 0,
    visible = false;
  let scene: ((t: number) => void) | undefined;
  function paint(now: number) {
    frame = requestAnimationFrame(paint);
    if (previous && now - previous < 1000 / 30 - 1) return;
    if (previous) time += Math.min(0.1, (now - previous) / 1000);
    previous = now;
    scene?.(time);
  }
  function playback() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (scene && visible && !document.hidden)
      frame = requestAnimationFrame(paint);
  }
  function resize() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    const density = Math.min(2, window.devicePixelRatio, 2400 / w);
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    if (!w || !h || !img.naturalWidth) return;
    // Match object-fit: cover and object-position: center bottom in portrait.
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const cover = getComputedStyle(img).objectFit === "cover";
    const sx = cover ? scale : w / img.naturalWidth;
    const sy = cover ? scale : h / img.naturalHeight;
    ctx.scale(canvas.width / w, canvas.height / h);
    ctx.translate((w - img.naturalWidth * sx) / 2, h - img.naturalHeight * sy);
    ctx.scale(sx, sy);
    scene?.(time);
  }
  function load() {
    if (!img.complete || !img.naturalWidth) return;
    const phone = img.naturalWidth < img.naturalHeight;
    const breeze = atmosphere(img, phone);
    const waves = water(img, phone);
    scene = (t) => {
      ctx.clearRect(-1, -1, img.naturalWidth + 2, img.naturalHeight + 2);
      breeze(ctx, t);
      waves(ctx, t);
      gulls(ctx, phone, t);
    };
    resize();
    playback();
  }
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playback();
  });
  const dimensions = new ResizeObserver(resize);
  img.addEventListener("load", load);
  document.addEventListener("visibilitychange", playback);
  intersection.observe(canvas);
  dimensions.observe(canvas);
  load();
  return () => {
    intersection.disconnect();
    dimensions.disconnect();
    cancelAnimationFrame(frame);
    img.removeEventListener("load", load);
    document.removeEventListener("visibilitychange", playback);
    canvas.width = 0;
  };
}
