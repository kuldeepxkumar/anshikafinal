// Procedural canvas art & animations extracted faithfully from Our Little Universe

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function offscreenCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function cloudSprite(tint: [number, number, number]): HTMLCanvasElement {
  const N = 192;
  const c = offscreenCanvas(N, N);
  const g = c.getContext('2d')!;
  const img = g.createImageData(N, N);
  const grid = Array.from({ length: 4096 }, Math.random);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = smooth(x - xi);
    const v = smooth(y - yi);
    const at = (a: number, b: number) => grid[(a & 63) + (b & 63) * 64];
    const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * u;
    const bot = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * u;
    return top + (bot - top) * v;
  };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let n = 0;
      let amp = 0.55;
      let f = 5 / N;
      for (let o = 0; o < 4; o++) {
        n += noise(x * f, y * f) * amp;
        f *= 2.1;
        amp *= 0.5;
      }
      const dx = (x - N / 2) / (N / 2);
      const dy = (y - N / 2) / (N * 0.36);
      const edge = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
      const a = Math.max(0, Math.min(1, edge * 1.7 + (n - 0.55) * 1.9 - 0.25)) * Math.min(1, edge * 3.5);
      const light = Math.max(0, Math.min(1, 1 - (y / N) * 1.5 + (n - 0.5) * 0.9 + 0.2));
      const k = (x + y * N) * 4;
      img.data[k] = tint[0] + (255 - tint[0]) * light;
      img.data[k + 1] = tint[1] + (248 - tint[1]) * light;
      img.data[k + 2] = tint[2] + (255 - tint[2]) * light;
      img.data[k + 3] = a * 245;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

function petalSprite(a: string, b: string, blur: number): HTMLCanvasElement {
  const c = offscreenCanvas(80, 80);
  const g = c.getContext('2d')!;
  if (blur) g.filter = `blur(${blur}px)`;
  g.translate(40, 40);
  const fill = g.createLinearGradient(0, -28, 0, 28);
  fill.addColorStop(0, a);
  fill.addColorStop(1, b);
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(0, -24);
  g.bezierCurveTo(18, -32, 26, -2, 0, 28);
  g.bezierCurveTo(-26, -2, -18, -32, 0, -24);
  g.fill();
  return c;
}

function glowSprite(color: string): HTMLCanvasElement {
  const c = offscreenCanvas(64, 64);
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.28, color);
  r.addColorStop(1, 'transparent');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return c;
}

let cachedPetals: HTMLCanvasElement[] | null = null;
let cachedGold: HTMLCanvasElement | null = null;
let cachedPink: HTMLCanvasElement | null = null;
let cachedClouds: HTMLCanvasElement[] | null = null;

function getPetals(): HTMLCanvasElement[] {
  if (!cachedPetals) {
    cachedPetals = [
      petalSprite('#ffe0f0', '#ff6fb5', 0),
      petalSprite('#ffc1e3', '#e83e96', 0),
      petalSprite('#ffd9ee', '#ff85c2', 3),
    ];
  }
  return cachedPetals;
}

function getGlows() {
  if (!cachedGold) cachedGold = glowSprite('#ffcf6e');
  if (!cachedPink) cachedPink = glowSprite('#ff7ac8');
  return { GOLD: cachedGold, PINK: cachedPink };
}

function getClouds(): HTMLCanvasElement[] {
  if (!cachedClouds) {
    cachedClouds = [
      cloudSprite([245, 196, 224]),
      cloudSprite([216, 178, 232]),
      cloudSprite([255, 210, 222]),
    ];
  }
  return cachedClouds;
}

function fit(c: HTMLCanvasElement): [CanvasRenderingContext2D, number, number] {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
  const w = c.clientWidth;
  const h = c.clientHeight;
  if (c.width !== w * dpr || c.height !== h * dpr) {
    c.width = Math.max(1, Math.round(w * dpr));
    c.height = Math.max(1, Math.round(h * dpr));
  }
  const g = c.getContext('2d')!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [g, w, h];
}

interface PetalParticle {
  x: number;
  y: number;
  z: number;
  spin: number;
  vSpin: number;
  flip: number;
  vFlip: number;
  sway: number;
  sp: number;
}

function makePetals(n: number): PetalParticle[] {
  return Array.from({ length: n }, (_, i) => {
    const z = i < 3 ? rand(1.7, 2.4) : rand(0.35, 1.1);
    return {
      x: Math.random(),
      y: Math.random(),
      z,
      spin: rand(0, 6.3),
      vSpin: rand(-1.1, 1.1),
      flip: rand(0, 6.3),
      vFlip: rand(1.2, 2.6),
      sway: rand(0, 6.3),
      sp: z > 1.5 ? 2 : i & 1,
    };
  });
}

function drawPetals(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  list: PetalParticle[],
  t: number,
  dt: number,
  boost = 1
) {
  const PETALS = getPetals();
  const wind = 0.025 + Math.sin(t * 0.23) * 0.035;
  for (const p of list) {
    p.y += dt * (0.045 + p.z * 0.055) * boost;
    p.x += dt * (wind * p.z + Math.sin(t * 1.1 + p.sway) * 0.024);
    p.spin += dt * p.vSpin;
    p.flip += dt * p.vFlip;
    if (p.y > 1.08) {
      p.y = -0.08;
      p.x = Math.random();
    }
    if (p.x > 1.08) p.x = -0.08;
    if (p.x < -0.08) p.x = 1.08;
    const size = 24 * p.z;
    g.save();
    g.translate(p.x * w, p.y * h);
    g.rotate(p.spin);
    g.scale(1, Math.cos(p.flip) * 0.8 + 0.2);
    g.globalAlpha = Math.min(1, 0.35 + p.z * 0.55) * (p.z > 1.5 ? 0.55 : 0.9);
    g.drawImage(PETALS[p.sp], -size / 2, -size / 2, size, size);
    g.restore();
  }
}

export interface CloudFlightHandle {
  faster: (s: number) => void;
  stop: () => void;
}

export function startCloudFlight(c: HTMLCanvasElement, speed0: number): CloudFlightHandle {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CLOUDS = getClouds();
  const { GOLD } = getGlows();
  const FAR = 3.4;
  const NEAR = 0.12;
  let side = 0;

  const puff = (i: number, z: number) => {
    const a = (side++ % 2 ? 0 : Math.PI) + rand(-1.25, 1.25);
    const d = rand(0.3, 1.2);
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8, z, size: rand(0.9, 1.8), sp: i % 3 };
  };

  const clouds = Array.from({ length: 46 }, (_, i) =>
    puff(i, NEAR + 0.1 + (i / 46) * (FAR - NEAR - 0.1))
  );
  const petalsList = makePetals(22);
  const stars = Array.from({ length: 70 }, () => ({
    a: rand(0, 6.283),
    r: Math.random(),
    s: rand(4, 13),
  }));

  let speed = speed0;
  let target = speed0;
  let last = performance.now();
  let alive = true;
  let rafId = 0;

  function frame(now: number) {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    const t = now / 1000;
    last = now;
    speed += (target - speed) * Math.min(1, dt * 1.4);
    const move = calm ? 0 : dt * speed;
    const [g, w, h] = fit(c);
    const m = Math.max(w, h);
    g.clearRect(0, 0, w, h);

    g.save();
    g.translate(w / 2, h / 2);
    g.globalCompositeOperation = 'lighter';
    for (const s of stars) {
      const before = s.r;
      s.r += move * (0.14 + s.r * 0.9);
      if (s.r > 1) s.r = Math.random() * 0.08;
      const x = Math.cos(s.a) * s.r * m * 0.75;
      const y = Math.sin(s.a) * s.r * m * 0.75;
      g.globalAlpha = Math.sin(s.r * Math.PI) * 0.85;
      if (speed > 0.9) {
        const tail = Math.max(0.01, (s.r - before) * (speed - 0.8) * 5);
        g.strokeStyle = '#ffe9f8';
        g.lineWidth = s.s * 0.16;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(Math.cos(s.a) * Math.max(0, s.r - tail) * m * 0.75, Math.sin(s.a) * Math.max(0, s.r - tail) * m * 0.75);
        g.stroke();
      }
      g.drawImage(GOLD, x - s.s / 2, y - s.s / 2, s.s, s.s);
    }
    g.globalCompositeOperation = 'source-over';
    clouds.sort((a, b) => b.z - a.z);
    for (let i = 0; i < clouds.length; i++) {
      const q = clouds[i];
      q.z -= move * 0.7;
      if (q.z < NEAR) Object.assign(q, puff(i, FAR + Math.random() * 0.4));
      const size = Math.min(m * 3, (m * 0.4 * q.size) / q.z);
      const x = (q.x * m * 0.36) / q.z;
      const y = (q.y * m * 0.36) / q.z;
      if (Math.abs(x) > w * 0.85 + size / 2 || Math.abs(y) > h * 0.85 + size / 2) continue;
      g.globalAlpha = Math.min(1, (FAR - q.z) * 0.7) * Math.min(1, (q.z - NEAR) * 3.8) * 0.88;
      g.drawImage(CLOUDS[q.sp], x - size / 2, y - size / 2, size, size);
    }
    g.restore();

    drawPetals(g, w, h, petalsList, t, calm ? 0 : dt, 1 + speed * 0.9);
    rafId = requestAnimationFrame(frame);
  }

  rafId = requestAnimationFrame(frame);
  return {
    faster(s: number) {
      target = s;
    },
    stop() {
      alive = false;
      cancelAnimationFrame(rafId);
    },
  };
}

export function startHeroEffects(c: HTMLCanvasElement, heroEl: HTMLElement): () => void {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { GOLD, PINK } = getGlows();
  const list = makePetals(calm ? 8 : 30);
  const flies = Array.from({ length: 24 }, (_, i) => ({
    x: Math.random(),
    y: rand(0.25, 0.95),
    p: rand(0, 6.3),
    q: rand(0, 6.3),
    s: rand(10, 30),
    pink: i % 3 === 0,
  }));

  let last = performance.now();
  let visible = true;
  let star: { x: number; y: number; age: number } | null = null;
  let nextStar = 3;
  let alive = true;
  let rafId = 0;

  const io = new IntersectionObserver((e) => {
    visible = e[0]?.isIntersecting ?? true;
  });
  io.observe(heroEl);

  function frame(now: number) {
    if (!alive) return;
    rafId = requestAnimationFrame(frame);
    if (!visible) {
      last = now;
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    const t = now / 1000;
    last = now;
    const [g, w, h] = fit(c);
    g.clearRect(0, 0, w, h);

    g.globalCompositeOperation = 'lighter';
    for (const f of flies) {
      const x = (f.x + Math.sin(t * 0.17 + f.p) * 0.05 + Math.sin(t * 0.6 + f.q) * 0.012) * w;
      const y = (f.y + Math.cos(t * 0.21 + f.q) * 0.04 + Math.sin(t * 0.8 + f.p) * 0.01) * h;
      g.globalAlpha = 0.25 + (0.5 + 0.5 * Math.sin(t * 1.4 + f.p)) * 0.7;
      g.drawImage(f.pink ? PINK : GOLD, x - f.s / 2, y - f.s / 2, f.s, f.s);
    }

    if (!calm) {
      nextStar -= dt;
      if (!star && nextStar <= 0) {
        star = { x: rand(0.25, 0.95) * w, y: rand(0.06, 0.28) * h, age: 0 };
        nextStar = rand(6, 12);
      }
      if (star) {
        star.age += dt;
        const x = star.x - star.age * 420;
        const y = star.y + star.age * 190;
        const tail = g.createLinearGradient(x, y, x + 120, y - 54);
        tail.addColorStop(0, `rgba(255,245,255,${1 - star.age})`);
        tail.addColorStop(1, 'transparent');
        g.strokeStyle = tail;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 120, y - 54);
        g.stroke();
        g.globalAlpha = 1 - star.age;
        g.drawImage(GOLD, x - 9, y - 9, 18, 18);
        if (star.age >= 1) star = null;
      }
    }

    g.globalCompositeOperation = 'source-over';
    drawPetals(g, w, h, list, t, calm ? 0 : dt);
  }

  rafId = requestAnimationFrame(frame);
  return () => {
    alive = false;
    cancelAnimationFrame(rafId);
    io.disconnect();
  };
}
