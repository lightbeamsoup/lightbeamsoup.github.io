import { worldClasses } from "./worlds.js";

// Planet birth. The map icons use the same procedural surfaces as the cinematic.
const worlds = {
  temperate: {
    light: "#63e0ff",
    sea: 0.5,
    colors: "142f98 1460d7 149cf1 32d4e3 ffe993 8bd862 3dbf67 288d6b 537367 f5fcff".split(" "),
  },
  garden: {
    light: "#53ffc1",
    sea: 0.33,
    colors: "0a417e 086ba5 0898af 24dbbc b7ed7a 9fe642 46ca50 129f5a 057a59 b0f89d".split(" "),
  },
  forge: {
    light: "#ff9c53",
    sea: 0.42,
    colors: "fff497 ffbc44 ff7035 fc382b d42e3c 912543 651f45 4c2045 372047 a94348".split(" "),
  },
  ocean: {
    light: "#48fcff",
    sea: 0.72,
    colors: "13238b 1245c4 087ae0 0ca6f2 00d3e0 2cf2dc a2ffeb eaf6b4 68cc92 e0ffff".split(" "),
  },
  glacial: {
    light: "#aebdff",
    sea: 0.5,
    colors: "1d3e91 2866ab 2d96e4 4ad2ff 83ebff 92bcff b7e4ff e4f5ff 81bdea ffffff".split(" "),
  },
};
const kind = (id) => (Object.hasOwn(worlds, id) ? id : "temperate");
export const planetIcon = (worldClass) => "class-" + kind(worldClass);

const tau = Math.PI * 2;
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const mix = (a, b, t) => a + t * (b - a);
function randomStream(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// Seamless longitude, rough coastlines and a separate, wind-stretched cloud layer.
function noise(random) {
  const field = Float32Array.from({ length: 256 * 256 }, random);
  return (u, v, scale, stretch = 1) => {
    const x = u * scale,
      y = v * scale * stretch;
    const i = Math.floor(x),
      j = Math.floor(y);
    const a = smooth(x - i),
      b = smooth(y - j);
    const l = i % scale,
      r = (i + 1) % scale;
    const t = (j & 255) * 256,
      bottom = ((j + 1) & 255) * 256;
    return mix(mix(field[t + l], field[t + r], a), mix(field[bottom + l], field[bottom + r], a), b);
  };
}

const mapWidth = 384,
  mapHeight = 192;
function geology(id) {
  const random = randomStream(951 + Object.keys(worlds).indexOf(id) * 106);
  const n = noise(random);
  const ground = new Uint8Array(mapWidth * mapHeight);
  const clouds = new Uint8Array(ground.length);
  for (let i = 0; i < ground.length; i++) {
    const u = (i % mapWidth) / mapWidth;
    const v = Math.floor(i / mapWidth) / mapHeight;
    const curl = n(u, v, 12) * 0.08;
    const h =
      0.52 * n(u + curl, v, 8, 0.58) +
      0.21 * n(u, v, 21, 0.65) +
      0.15 * n(u, v, 42, 0.68) +
      0.08 * n(u, v, 85, 0.75) +
      0.04 * random();
    const wind = n(u, v + 1, 12, 2) * 0.13;
    const cloud = 0.58 * n(u, v + wind, 13, 3) + 0.3 * n(u, v, 37, 2) + 0.12 * random();
    const pole = Math.abs(2 * v - 1);
    const sea = worlds[id].sea;
    let band = h < sea ? (h - sea) * 13 + 4 : (h - sea) * 16 + 4;
    if (id === "forge") band = 3 + (h - sea) * 23;
    if (id === "ocean") band = 6 + (h - sea) * 14;
    if (id !== "forge" && pole + curl > 0.87) band = 9;
    ground[i] = Math.min(9, Math.max(0, Math.floor(band)));
    clouds[i] = cloud > 0.7 ? 2 : cloud > 0.635 ? 1 : 0;
  }
  return { ground, clouds };
}

function color(hex) {
  return hex.match(/../g).map((pair) => parseInt(pair, 16));
}

// Inverse orthographic projection. Lighting stays fixed as the surface turns below it.
function sphere(id, size = 128) {
  const layer = document.createElement("canvas");
  layer.width = layer.height = size;
  const ctx = layer.getContext("2d");
  const frame = ctx.createImageData(size, size);
  const { ground, clouds } = geology(id);
  const palette = worlds[id].colors.map(color);
  const hot = "fffacd fff493 ffd84e ff9c36 ff5a2c e13239 9b2848 6c2443 531c45 ef7243".split(" ").map(color);
  const sky = color(worlds[id].light.slice(1));
  const fire = color("ff782d"),
    night = [6, 8, 32];
  const vapor = id === "forge" ? [191, 109, 109] : [250, 255, 255];
  const pixels = [];
  for (let i = 0; i < size * size; i++) {
    const x = (2 * (i % size) + 1) / size - 1;
    const y = (2 * Math.floor(i / size) + 1) / size - 1;
    if (x * x + y * y > 1) continue;
    const z = Math.sqrt(1 - x * x - y * y);
    const sun = -0.69 * x - 0.56 * y + 0.48 * z;
    const u = Math.floor((1.5 + Math.atan2(x, z) / tau) * mapWidth);
    const row = Math.floor((0.5 + Math.asin(y) / Math.PI) * mapHeight) * mapWidth;
    const shade = 0.19 + (0.86 * Math.round(8 * smooth((sun + 0.33) / 1.18))) / 8;
    const rim = (1 - z) ** 3 * (1 + sun * 0.45);
    pixels.push({ offset: i * 4, u, row, shade, rim, wave: x + y * 0.4 + 0.07 * Math.sin(y * 17) });
  }
  let previousShift, previousDrift, previousLife;
  return (spin, life) => {
    const shift = Math.floor(spin * mapWidth),
      drift = Math.floor(spin * mapWidth * 1.39);
    // Only re-shade after the longitude passes a texel or the terraforming front changes.
    if (shift === previousShift && drift === previousDrift && life === previousLife) return layer;
    previousShift = shift;
    previousDrift = drift;
    previousLife = life;
    for (const p of pixels) {
      const { offset, u, row, shade, rim, wave } = p;
      const band = ground[row + ((u + shift) % mapWidth)];
      const cloud = clouds[row + ((u + drift) % mapWidth)];
      const gas = cloud * (id === "forge" ? 0.12 : 0.44);
      const front = life * 2.8 - 1.4 - wave + 0.035 * (band - 4);
      const settled = smooth(front * 4 + 0.5);
      const spark = Math.max(0, 1 - Math.abs(front) * 8);
      const melt = hot[Math.min(9, Math.floor(band * 0.79 + cloud))];
      const light = id === "forge" && band < 4 ? Math.max(0.86, shade) : shade;
      for (let k = 0; k < 3; k++) {
        const land = mix(palette[band][k], vapor[k], gas);
        const surface = land * light + (1 - shade) * night[k];
        const lava = melt[k] * (0.64 + shade * 0.45);
        const atmosphere = mix(fire[k], sky[k], settled);
        frame.data[offset + k] = mix(lava, surface, settled) + rim * atmosphere + spark * 200;
      }
      frame.data[offset + 3] = 255;
    }
    ctx.putImageData(frame, 0, 0);
    return layer;
  };
}

const duration = 5.5;
const launch = 0.97;
const terraform = 2.74;
const reveal = 4.07;

function scene(canvas, id) {
  const ctx = canvas.getContext("2d");
  const planet = sphere(id);
  const random = randomStream(72081);
  const color = worlds[id].light;
  const stars = Array.from({ length: 470 }, () => ({
    x: random(),
    y: random(),
    phase: tau * random(),
    brightness: random(),
  }));
  const sparks = ["#ff7662", "#ffb566", "#ffe9c3", "#ffcaaf", "#fff9d0", "#ff9d56"];
  const debris = Array.from({ length: 730 }, (_, i) => ({
    angle: tau * random(),
    outside: 125 + random() * 160,
    period: 1.1 + random() * 0.85,
    start: 0.76 + random() * 1.39,
    height: (random() - 0.5) * (i % 3 === 0 ? 180 : 64),
    size: random(),
    tint: sparks[i % sparks.length],
  }));
  const rect = (x, y, w, h, fill, alpha = 1) => {
    ctx.globalAlpha = clamp(alpha);
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const glow = (x, y, radius, fill, alpha) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, fill);
    gradient.addColorStop(1, fill + "00");
    rect(x - radius, y - radius, radius * 2, radius * 2, gradient, alpha);
  };
  function star(x, y, tint, opacity, r = 2) {
    rect(x - r, y, r * 2 + 1, 1, tint, opacity * 0.65);
    rect(x, y - r, 1, r * 2 + 1, tint, opacity * 0.65);
    rect(x, y, 1, 1, "#ffffff", opacity);
  }

  // A tapered Seed and its exhaust move along a shallow launch arc.
  function seed(time, width) {
    const progress = (time / launch) ** 1.7;
    const dx = Math.min(width * 0.4, 212);
    const x = Math.round((progress - 1) * dx);
    const y = Math.round(-x * 0.27);
    const thrust = 35 + Math.floor(5 * Math.sin(time * 35));
    for (let i = 0; i < thrust; i++) {
      const a = 1 - i / thrust;
      const h = Math.floor(a * 2.8);
      rect(x - i - 12, y + i * 0.27 + 3 - h, 1, h * 2 + 1, i < 10 ? "#c9ffff" : "#35cfff", a);
    }
    for (let i = 0; i < 32; i++) {
      const d = (time * 2.8 + stars[i].x) % 1;
      rect(x - 14 - 60 * d, y + 4 + 16 * d + (stars[i].y - 0.5) * 28 * d, 1, 1, "#84efff", 1 - d);
    }
    glow(x - 12, y + 3, 23, "#32bfff", 0.72);
    for (let i = -12; i <= 12; i++) {
      const h = i > 6 ? Math.ceil((12 - i) / 2) : 3;
      const py = y - Math.round(0.27 * i);
      const wing = Math.max(0, -i - 4);
      if (wing) rect(x + i, py - wing, 1, wing * 2 + 1, "#fd4a78");
      rect(x + i, py - h, 1, h * 2 + 1, "#444770");
      rect(x + i, py - h, 1, h + 1, i > 6 ? "#52ffd6" : "#fff5dd");
      if (i % 6 === 0 && i <= 6) rect(x + i, py - h, 1, h * 2 + 1, "#7284a4");
    }
    glow(x + 7, y - 2, 15, "#5affda", 0.9);
    star(x + 8, y - 2, "#c9ffff", 1, 3);
  }

  // A tilted, contracting disk. Changing angular velocity accelerates infalling material.
  function disk(t, radius, front) {
    for (const p of debris) {
      const age = (t - p.start) / p.period;
      if (age <= 0 || age >= 1) continue;
      const a = p.angle + age * (1.9 + age * 4.1);
      const depth = Math.sin(a);
      if (front ? depth <= 0 : depth > 0) continue;
      const dist = mix(p.outside, radius * 0.88, age ** 0.72);
      const x = Math.cos(a) * dist;
      const y = depth * dist * 0.29 + p.height * (1 - age) - x * 0.22;
      const alpha = Math.min(age * 5, 1, (1 - age) * 16) * (0.44 + 0.56 * p.size);
      if (p.size > 0.89) {
        const vx = -depth * dist * 0.025;
        const vy = 0.007 * x - 0.22 * vx;
        for (let i = 1; i <= 4; i++) rect(x - vx * i, y - vy * i, 1, 1, p.tint, (alpha * (5 - i)) / 9);
      }
      if (p.size > 0.975) glow(x, y, 7, "#ff632e", 0.8 * alpha);
      const w = p.size > 0.92 ? 2 : 1;
      rect(x, y, w, w, p.tint, alpha);
    }
  }

  function burst(elapsed, tint, base) {
    if (elapsed <= 0 || elapsed > 1.1) return;
    const progress = 1 - (1 - elapsed / 1.1) ** 2;
    const radius = base + 125 * progress;
    const alpha = 1 - progress;
    for (let i = 0; i < 520; i++) {
      const angle = (i * tau) / 520;
      const cos = Math.cos(angle),
        sin = Math.sin(angle);
      rect(radius * cos, radius * sin, 1, 1, tint, alpha * 0.75);
      const tail = radius * (1 + stars[i % stars.length].x * 0.58);
      if (i % 4 === 0) star(tail * cos, tail * sin, tint, alpha);
    }
    glow(0, 0, radius + 12, tint, alpha * 0.8);
  }

  return (t) => {
    const { clientWidth: w, clientHeight: h } = canvas;
    const scale = Math.max(Math.min(w * 0.61, h * 0.43, 408) / 128, Math.max(w, h) / 1500);
    if (!scale) return;
    const width = Math.round(w / scale);
    const height = Math.round(h / scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      ctx.imageSmoothingEnabled = false;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    for (const s of stars) {
      const a = (0.68 + 0.32 * Math.sin(t * 2 + s.phase)) * s.brightness;
      const x = s.x * width,
        y = s.y * height;
      if (s.brightness > 0.96) star(x, y, "#c7eaff", a, 1);
      else rect(x, y, 1, 1, "#b2d7ff", a);
    }
    ctx.translate(Math.round(width / 2), Math.round(height * 0.425));
    if (t < launch) seed(t, width);
    const age = t - launch;
    if (age < -0.21) return;
    const life = smooth((t - terraform) / (reveal - terraform));
    const r = Math.round(64 * smooth((age + 0.36) / 2.88) ** 0.64);
    if (t < reveal) disk(t, r, false);
    if (age > 0) {
      glow(0, 0, r * 2.15, "#ff5b30", 0.92 * (1 - life));
      glow(0, 0, r * 1.9, color, life * 0.73);
      glow(-r * 0.63, -r * 0.64, r * 0.72, "#ffad50", 0.54 * (1 - life));
      glow(-r * 0.63, -r * 0.64, r * 0.72, color, 0.54 * life);
      ctx.globalAlpha = 1;
      // Decelerate from the hot, rapidly spinning core to the settled world.
      const spin = 0.115 - 0.018 * (duration - t) - 0.14 * (1 - smooth(age / 2.64));
      ctx.drawImage(planet(spin, life), -r, -r, 2 * r, 2 * r);
    }
    if (t < reveal) disk(t, r, true);
    burst(age, "#ffcb86", 0);
    const flash = Math.exp(-120 * age * age);
    if (flash > 0.002) {
      glow(0, 0, 76, "#fff4bc", flash);
      rect(-105, 0, 210, 1, "#ffecd9", flash);
      star(0, 0, "#fff7d4", flash, 16);
    }
    burst(t - 3.88, color, 64);
    if (t > 3.8) {
      const alpha = smooth((t - 3.8) / 0.6);
      for (let i = 0; i < 15; i++) {
        const angle = stars[i].phase + t * 0.08;
        const dist = 71 + stars[i].y * 30;
        star(dist * Math.cos(angle), dist * Math.sin(angle), color, stars[i].x * alpha);
      }
      star(-45, -45, "#ffffff", 0.95 * alpha, 5);
    }
  };
}

export async function playCreation({ name, worldClass }) {
  const id = kind(worldClass);
  const { light } = worlds[id];
  const label = `Class ${worldClasses[id].code} · ${worldClasses[id].name}`;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const overlay = document.createElement("dialog");
  overlay.className = "creation";
  overlay.setAttribute("aria-label", name + " · " + label);
  overlay.style.setProperty("--world-light", light);
  overlay.innerHTML = `
    <canvas aria-hidden="true"></canvas>
    <div class="creation-title">
      <div class="creation-phase"></div>
      <h2></h2>
    </div>
    <button type="button" autofocus aria-label="Skip animation">Skip <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 3 9 8 2 13ZM12 3v10" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linejoin="round"/>
    </svg></button>`;
  overlay.querySelector("h2").textContent = name;
  const phase = overlay.querySelector(".creation-phase");
  const canvas = overlay.querySelector("canvas");
  if (!canvas.getContext("2d")) return;
  document.body.append(overlay);
  let frame, timeout;
  try {
    overlay.showModal();
    const draw = scene(canvas, id);
    const start = performance.now();
    await new Promise((resolve) => {
      overlay.querySelector("button").onclick = resolve;
      overlay.oncancel = resolve;
      overlay.onkeydown = (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          resolve();
        }
      };
      const tick = () => {
        const t = reduced ? duration : Math.min(duration, (performance.now() - start) / 1000);
        const caption =
          t < launch
            ? "Seed launch"
            : t < terraform
              ? "Orbital accretion"
              : t < reveal
                ? "Terraforming"
                : label;
        if (phase.textContent !== caption) phase.textContent = caption;
        draw(t);
        if (t < duration) frame = requestAnimationFrame(tick);
      };
      timeout = setTimeout(resolve, reduced ? 1700 : duration * 1000);
      tick();
    });
  } finally {
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
    overlay.close();
    overlay.remove();
  }
}
