import * as THREE from "three";

const ORDER = [
  "hero", "thesis", "cola", "context", "memory", "benchmarks", "team", "publications"
];
const EARLY = new Set([
  "context", "memory", "benchmarks", "team", "publications"
]);

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

function progressOf(scrollY, top, height, vh, early) {
  const windowStart = top - vh - early * vh;
  const span = height + vh + early * vh;
  const progress = clamp((scrollY - windowStart) / Math.max(span, 1), 0, 1);
  const Q = (height + vh) / vh;
  return { progress, Q, position: Math.max(0, progress * Q) };
}

// Seamless tileable procedural mud/torn-paper normal & noise textures (matching tMudNormal & tNoise in Background.js)
function makeSeamlessNoiseTexture(size = 256, octaves = 4, fibrous = false) {
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Deterministic tileable value noise grid
  function gridVal(gx, gy, period, seed) {
    const x = ((gx % period) + period) % period;
    const y = ((gy % period) + period) % period;
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function sampleTile(u, v, period, seed) {
    const fx = u * period, fy = v * period;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const a = gridVal(x0, y0, period, seed);
    const b = gridVal(x0 + 1, y0, period, seed);
    const c0 = gridVal(x0, y0 + 1, period, seed);
    const d = gridVal(x0 + 1, y0 + 1, period, seed);
    return mix(mix(a, b, sx), mix(c0, d, sx), sy);
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      let val = 0, amp = 0.5, norm = 0;
      let period = fibrous ? 12 : 6;
      for (let o = 0; o < octaves; o++) {
        val += sampleTile(u, fibrous ? v * 1.4 : v, period, o * 17.3 + (fibrous ? 9.1 : 1.0)) * amp;
        norm += amp;
        amp *= 0.5;
        period *= 2;
      }
      val /= norm;
      if (fibrous) {
        // High-frequency paper fiber tear grain
        const fine = sampleTile(u, v, 64, 91.7) * 0.3 + sampleTile(u, v, 128, 33.4) * 0.2;
        val = clamp(val * 0.65 + fine * 0.7, 0, 1);
      }
      const byte = Math.round(clamp(val, 0, 1) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = 255;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function makeParchmentTexture() {
  const w = 1024, h = 576;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(w * 0.5, h * 0.45, 80, w * 0.5, h * 0.5, w * 0.72);
  grad.addColorStop(0, "#f1f0e7");
  grad.addColorStop(0.68, "#e9e8de");
  grad.addColorStop(1, "#dcdbd0");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = Math.random() * 1.5 + 0.3;
    g.fillStyle = `rgba(65,58,42,${(Math.random() * 0.065 + 0.01).toFixed(3)})`;
    g.fillRect(x, y, r, r);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Clean, sleek beveled maple-edge charcoal grip tape top deck (matches skateboard aspect ratio without protruding wheels)
function makeSkateDeckTopTexture() {
  const w = 640, h = 256;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.clearRect(0, 0, w, h);

  const x = 36, y = 44, bw = 568, bh = 168, r = 84;
  g.save();
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + bw - r, y);
  g.arcTo(x + bw, y, x + bw, y + r, r);
  g.lineTo(x + bw, y + bh - r);
  g.arcTo(x + bw, y + bh, x + bw - r, y + bh, r);
  g.lineTo(x + r, y + bh);
  g.arcTo(x, y + bh, x, y + bh - r, r);
  g.lineTo(x, y + r);
  g.arcTo(x, y, x + r, y, r);
  g.closePath();

  // Warm maple ply rim
  g.fillStyle = "#c89b6e";
  g.fill();
  g.clip();

  // Inner matte charcoal grip tape slightly inset so maple rim shows
  g.fillStyle = "#19191b";
  g.beginPath();
  g.roundRect(x + 5, y + 5, bw - 10, bh - 10, r - 5);
  g.fill();

  // Subtle grip-tape grain & mounting bolts
  for (let i = 0; i < 3800; i++) {
    const px = x + 6 + Math.random() * (bw - 12);
    const py = y + 6 + Math.random() * (bh - 12);
    g.fillStyle = `rgba(255,255,255,${(Math.random() * 0.08).toFixed(3)})`;
    g.fillRect(px, py, 1.3, 1.3);
  }
  g.fillStyle = "rgba(210,205,195,0.45)";
  for (const bx of [168, 188, 452, 472]) {
    for (const by of [112, 144]) {
      g.beginPath();
      g.arc(bx, by, 2.4, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Floating minimalist product card texture for Agentic book
function makeProductCardTexture(accentHex, shape) {
  const w = 192, h = 256;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.fillStyle = "#f2f1e8";
  g.beginPath();
  g.roundRect(4, 4, w - 8, h - 8, 16);
  g.fill();
  g.strokeStyle = "rgba(41,41,25,0.16)";
  g.lineWidth = 2;
  g.stroke();

  g.strokeStyle = accentHex;
  g.fillStyle = accentHex;
  g.lineWidth = 2.4;

  let label = "COLA · CONTEXT";
  if (shape === "shirt") {
    // Polar radial-angular alignment lens (CHI EA '26)
    label = "ALIGNMENT LENS";
    for (const r of [24, 44, 62]) {
      g.beginPath();
      g.arc(96, 118, r, 0, Math.PI * 2);
      g.strokeStyle = "rgba(41,41,25,0.22)";
      g.lineWidth = 1.5;
      g.stroke();
    }
    g.strokeStyle = accentHex;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(96, 118); g.quadraticCurveTo(112, 86, 144, 72);
    g.moveTo(96, 118); g.quadraticCurveTo(72, 92, 54, 78);
    g.stroke();
    for (const [x, y, r] of [[96, 118, 5], [144, 72, 6], [54, 78, 5], [128, 144, 4]]) {
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  } else if (shape === "shoe") {
    // Branching multi-turn trajectory graph
    label = "TRAJECTORY";
    g.beginPath();
    g.moveTo(42, 166); g.bezierCurveTo(66, 142, 84, 110, 146, 68);
    g.moveTo(84, 124); g.quadraticCurveTo(118, 134, 148, 122);
    g.moveTo(64, 148); g.quadraticCurveTo(96, 166, 136, 166);
    g.stroke();
    for (const [x, y] of [[42, 166], [64, 148], [84, 124], [146, 68], [148, 122], [136, 166]]) {
      g.beginPath(); g.arc(x, y, 5.5, 0, Math.PI * 2); g.fill();
    }
  } else if (shape === "vase") {
    // Mixed-initiative structured context units
    label = "CONTEXT DAG";
    const boxes = [[46, 56, 100, 22], [36, 98, 54, 24], [102, 98, 54, 24], [60, 144, 72, 24]];
    g.strokeStyle = "rgba(41,41,25,0.35)";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(96, 78); g.lineTo(63, 98);
    g.moveTo(96, 78); g.lineTo(129, 98);
    g.moveTo(63, 122); g.lineTo(96, 144);
    g.moveTo(129, 122); g.lineTo(96, 144);
    g.stroke();
    for (const [x, y, bw, bh] of boxes) {
      g.fillStyle = accentHex;
      g.beginPath(); g.roundRect(x, y, bw, bh, 6); g.fill();
    }
  } else {
    // Memory as a Service (MaaS) modular mesh
    label = "MEMORY · MAAS";
    const pts = [[96, 64], [142, 104], [126, 158], [66, 158], [50, 104], [96, 116]];
    g.strokeStyle = "rgba(41,41,25,0.28)";
    g.lineWidth = 1.6;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if ((i + j) % 2 === 0 || j === 5) {
          g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[j][0], pts[j][1]); g.stroke();
        }
      }
    }
    for (const [x, y] of pts) {
      g.fillStyle = accentHex;
      g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
    }
  }

  g.fillStyle = "rgba(41,41,25,0.62)";
  g.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
  g.fillText(label, 28, 214);
  g.fillStyle = "rgba(41,41,25,0.22)";
  g.fillRect(28, 224, 96, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Da Vinci sepia mechanical sketch blueprint texture for Developer chapter
function makeDaVinciSketchTexture() {
  const w = 512, h = 512;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.clearRect(0, 0, w, h);
  g.strokeStyle = "rgba(92, 74, 56, 0.52)";
  g.lineWidth = 1.4;

  // Concentric Vitruvian gears & drafting arcs
  for (const [cx, cy, r] of [[240, 240, 140], [240, 240, 96], [240, 240, 52], [355, 165, 64], [140, 340, 72]]) {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  }
  // Gear teeth & radiating construction lines
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.beginPath();
    g.moveTo(240 + Math.cos(a) * 90, 240 + Math.sin(a) * 90);
    g.lineTo(240 + Math.cos(a) * 148, 240 + Math.sin(a) * 148);
    g.stroke();
  }
  // Golden ratio rectangles & wing struts
  g.strokeStyle = "rgba(92, 74, 56, 0.38)";
  g.strokeRect(100, 100, 280, 173);
  g.strokeRect(273, 100, 107, 173);
  g.beginPath();
  g.moveTo(70, 390); g.quadraticCurveTo(220, 290, 440, 210);
  g.moveTo(90, 415); g.quadraticCurveTo(240, 320, 420, 260);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Iridescent Morpho butterfly wing texture (right wing; mirrored for left)
function makeButterflyWingTexture() {
  const w = 256, h = 256;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.clearRect(0, 0, w, h);

  g.save();
  g.beginPath();
  g.moveTo(10, 128);
  g.bezierCurveTo(32, 46, 152, 16, 232, 40);
  g.bezierCurveTo(248, 56, 238, 108, 196, 134);
  g.bezierCurveTo(156, 152, 72, 146, 10, 132);
  g.closePath();

  g.moveTo(10, 132);
  g.bezierCurveTo(64, 132, 162, 140, 186, 174);
  g.bezierCurveTo(194, 206, 146, 236, 90, 232);
  g.bezierCurveTo(42, 224, 16, 184, 10, 132);
  g.closePath();

  const grad = g.createRadialGradient(54, 126, 8, 130, 126, 165);
  grad.addColorStop(0.0, "#102854");
  grad.addColorStop(0.18, "#2d8cff");
  grad.addColorStop(0.55, "#59c6ff");
  grad.addColorStop(0.78, "#1e63d6");
  grad.addColorStop(0.92, "#111b2e");
  grad.addColorStop(1.0, "#0a0e18");
  g.fillStyle = grad;
  g.fill();

  g.strokeStyle = "rgba(10, 16, 28, 0.9)";
  g.lineWidth = 6;
  g.stroke();

  g.strokeStyle = "rgba(12, 24, 48, 0.55)";
  g.lineWidth = 2;
  for (const [ex, ey] of [[190, 52], [220, 82], [198, 112], [160, 166], [136, 206], [84, 214]]) {
    g.beginPath();
    g.moveTo(16, 130);
    g.quadraticCurveTo((16 + ex) * 0.5, (130 + ey) * 0.48, ex, ey);
    g.stroke();
  }

  g.fillStyle = "rgba(235, 246, 255, 0.85)";
  for (const [sx, sy] of [[224, 52], [228, 72], [218, 96], [174, 180], [150, 206], [116, 222]]) {
    g.beginPath();
    g.arc(sx, sy, 2.6, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Soft radial atmospheric glow for Operations 3D antique globe
function makeRadialGlowTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(128, 128, 56, 128, 128, 128);
  grad.addColorStop(0.0, "rgba(255, 226, 158, 0.0)");
  grad.addColorStop(0.56, "rgba(255, 222, 148, 0.30)");
  grad.addColorStop(0.76, "rgba(255, 210, 128, 0.12)");
  grad.addColorStop(1.0, "rgba(255, 205, 115, 0.0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Embossed Renaissance gold florin coin face texture for Finance 3D coins
function makeGoldCoinTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const g = c.getContext("2d");

  const grad = g.createRadialGradient(96, 86, 12, 128, 128, 128);
  grad.addColorStop(0.0, "#fff4c2");
  grad.addColorStop(0.35, "#f0c85a");
  grad.addColorStop(0.75, "#c9942a");
  grad.addColorStop(1.0, "#8a5f14");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  g.strokeStyle = "rgba(110, 72, 12, 0.72)";
  g.lineWidth = 5;
  g.beginPath();
  g.arc(128, 128, 108, 0, Math.PI * 2);
  g.stroke();

  g.strokeStyle = "rgba(255, 245, 195, 0.78)";
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(128, 128, 102, 0, Math.PI * 2);
  g.stroke();

  g.fillStyle = "rgba(255, 242, 185, 0.85)";
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    g.beginPath();
    g.arc(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92, 2.8, 0, Math.PI * 2);
    g.fill();
  }

  g.save();
  g.translate(128, 128);
  g.fillStyle = "rgba(255, 240, 175, 0.75)";
  g.strokeStyle = "rgba(122, 80, 14, 0.7)";
  g.lineWidth = 3;
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 54 : 22;
    if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Brushed anodized aluminum faceplate with Ethernet/USB-A/USB-C/Power ports for Retail POS Hub
function makePosHubPortsTexture() {
  const w = 512, h = 128;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");

  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0.0, "#eef0f2");
  grad.addColorStop(0.5, "#cfd4da");
  grad.addColorStop(1.0, "#b0b6be");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  g.strokeStyle = "rgba(255,255,255,0.22)";
  for (let y = 0; y < h; y += 3) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }

  g.strokeStyle = "rgba(40,46,54,0.35)";
  g.lineWidth = 4;
  g.strokeRect(10, 10, w - 20, h - 20);

  // RJ45 Ethernet port
  g.fillStyle = "#181b20";
  g.fillRect(46, 36, 56, 54);
  g.fillStyle = "#3b424d";
  g.fillRect(54, 44, 40, 32);

  // Power barrel jack
  g.fillStyle = "#15181d";
  g.beginPath();
  g.arc(146, 64, 18, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#8a929e";
  g.beginPath();
  g.arc(146, 64, 6, 0, Math.PI * 2);
  g.fill();

  // 3 vertical USB-A ports
  for (const x of [198, 250, 302]) {
    g.fillStyle = "#171a1f";
    g.fillRect(x, 34, 24, 60);
    g.fillStyle = "#2b6cb0";
    g.fillRect(x + 6, 40, 6, 48);
  }

  // 2 USB-C oval ports
  for (const x of [366, 422]) {
    g.fillStyle = "#16191e";
    g.beginPath();
    g.roundRect(x, 52, 34, 22, 11);
    g.fill();
  }

  g.fillStyle = "#7cf29c";
  g.beginPath();
  g.arc(478, 64, 4.5, 0, Math.PI * 2);
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Bright sunlit studio gradient backdrop with delicate architectural orbital arcs
function makeDaylightStudioBackdrop(topHex = "#f5f3ec", midHex = "#ece9df", botHex = "#e2dfd3", arcRgba = "rgba(38, 42, 48, 0.09)") {
  const w = 1024, h = 576;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, w * 0.25, h);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.55, midHex);
  grad.addColorStop(1.0, botHex);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  const glow = g.createRadialGradient(w * 0.74, h * 0.24, 10, w * 0.74, h * 0.24, w * 0.56);
  glow.addColorStop(0.0, "rgba(255, 255, 255, 0.72)");
  glow.addColorStop(0.5, "rgba(255, 252, 245, 0.22)");
  glow.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, w, h);

  g.strokeStyle = arcRgba;
  g.lineWidth = 1;
  for (const r of [140, 240, 360, 500]) {
    g.beginPath();
    g.arc(w * 0.68, h * 0.48, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(0, h * 0.48); g.lineTo(w, h * 0.48);
  g.moveTo(w * 0.68, 0); g.lineTo(w * 0.68, h);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCodeBackdropTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 576;
  const g = c.getContext("2d");
  const bg = g.createLinearGradient(0, 0, 1024, 576);
  bg.addColorStop(0, "#f3f5f9");
  bg.addColorStop(0.55, "#eaeef5");
  bg.addColorStop(1, "#e2e8f2");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1024, 576);

  g.strokeStyle = "rgba(30, 58, 120, 0.07)";
  g.lineWidth = 1;
  for (let x = 0; x < 1024; x += 64) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 576); g.stroke();
  }
  for (let y = 0; y < 576; y += 64) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke();
  }

  const snippets = [
    "from thinkdo.cola import InteractionModel, ContextGraph",
    "async def step_trajectory(state: ContextGraph, intent: Intent):",
    "  ctx = state.select(scope='mainline', isolate=intent.tangents)",
    "  alignment = score_alignment(ctx, radial=True, angular=True)",
    "  return await cola.respond(ctx, alignment=alignment)",
    "memory = maas.mount('purpose://collaborative-session', policy=intent)",
    "ctx.fork(branch='exploration', owner='mixed-initiative')",
    "ctx.prune(units=abandoned_turns, verifiable=True)",
    "eval_suite = PragmaticBenchmark('social-inference', split='leave-writer-out')",
    "checkpoint = cola_trainer.step(trajectories, objective='joint-outcome')",
    "schema = { 'lab': 'ThinkDo', 'model': 'Cola', 'status': 'training' }",
    "def yield_control(turn, confidence): return confidence < turn.threshold"
  ];
  g.font = "13px ui-monospace, SFMono-Regular, Menlo, monospace";
  for (let col = 0; col < 2; col++) {
    for (let row = 0; row < 24; row++) {
      const line = snippets[(row + col * 5) % snippets.length];
      const alpha = 0.16 + ((row * 37 + col * 19) % 10) * 0.032;
      g.fillStyle = row % 4 === 0
        ? `rgba(29, 86, 198, ${alpha.toFixed(2)})`
        : `rgba(42, 48, 58, ${(alpha * 0.85).toFixed(2)})`;
      g.fillText(line, 36 + col * 510 + (row % 3) * 14, 34 + row * 23);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Compute 1:1 DOM-locked torn parchment wipe position (-1 tucked below -> 0 full cover -> +1 torn off top)
function computeParchmentOverlay(boardEl, tearStart = 0.82, tearEnd = -0.14) {
  if (!boardEl) return -1.0;
  const r = boardEl.getBoundingClientRect();
  const vh = window.innerHeight || 900;
  const topFrac = r.top / vh;
  const botFrac = r.bottom / vh;
  if (topFrac >= 1.05) return -1.0;
  if (topFrac > 0.02) {
    return clamp(-(topFrac - 0.02) / 1.03, -1.0, 0.0);
  }
  if (botFrac >= tearStart) return 0.0;
  if (botFrac > tearEnd) {
    return clamp((tearStart - botFrac) / Math.max(tearStart - tearEnd, 0.01), 0.0, 1.0);
  }
  return 1.0;
}

const NOISE_3D_GLSL = `
vec3 hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)),
           dot(p, vec3(269.5, 183.3, 246.1)),
           dot(p, vec3(113.5, 271.9, 124.6)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}
float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(dot(hash3(i + vec3(0,0,0)), f - vec3(0,0,0)),
          dot(hash3(i + vec3(1,0,0)), f - vec3(1,0,0)), u.x),
      mix(dot(hash3(i + vec3(0,1,0)), f - vec3(0,1,0)),
          dot(hash3(i + vec3(1,1,0)), f - vec3(1,1,0)), u.x), u.y),
    mix(
      mix(dot(hash3(i + vec3(0,0,1)), f - vec3(0,0,1)),
          dot(hash3(i + vec3(1,0,1)), f - vec3(1,0,1)), u.x),
      mix(dot(hash3(i + vec3(0,1,1)), f - vec3(0,1,1)),
          dot(hash3(i + vec3(1,1,1)), f - vec3(1,1,1)), u.x), u.y), u.z);
}
float fbm3(vec3 p) {
  mat3 m = mat3(0.00, 0.80, 0.60,
               -0.80, 0.36, -0.48,
               -0.60, -0.48, 0.64);
  float f = 0.0;
  vec3 q = 3.2 * p;
  f += 0.5000 * noise3(q); q = m * q * 2.01;
  f += 0.2500 * noise3(q); q = m * q * 2.02;
  f += 0.1250 * noise3(q); q = m * q * 2.03;
  f += 0.0625 * noise3(q);
  return f;
}
`;

// Exact O(W*H) 2D Euclidean Distance Transform (Felzenszwalb & Huttenlocher) for true silhouette SDFs
function edt1d(f, n, out) {
  const v = new Int32Array(n);
  const z = new Float32Array(n + 1);
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const dq = q - v[k];
    out[q] = dq * dq + f[v[k]];
  }
}

function edt2d(binaryMask, w, h, wantZeroDistForTrue) {
  const INF = 1e12;
  const grid = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const isSeed = wantZeroDistForTrue ? binaryMask[i] : !binaryMask[i];
    grid[i] = isSeed ? 0 : INF;
  }
  const colIn = new Float32Array(h);
  const colOut = new Float32Array(h);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) colIn[y] = grid[y * w + x];
    edt1d(colIn, h, colOut);
    for (let y = 0; y < h; y++) grid[y * w + x] = colOut[y];
  }
  const rowIn = new Float32Array(w);
  const rowOut = new Float32Array(w);
  for (let y = 0; y < h; y++) {
    const off = y * w;
    for (let x = 0; x < w; x++) rowIn[x] = grid[off + x];
    edt1d(rowIn, w, rowOut);
    for (let x = 0; x < w; x++) grid[off + x] = Math.sqrt(rowOut[x]);
  }
  return grid;
}

const NEUTRAL_SDF_TEX = (() => {
  const d = new Uint8Array([255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 1, 1, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
})();

function buildAlphaSdfTexture(image) {
  const INNER = 80;
  const PAD = 100;
  const N = 280; // Exact 3.5x spatial domain (PAD + INNER + PAD = 280 = 3.5 * 80) so 3.5x mesh covers 100% of the 16:9 screen!
  const c = document.createElement("canvas");
  c.width = N;
  c.height = N;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.clearRect(0, 0, N, N);
  ctx.drawImage(image, PAD, PAD, INNER, INNER);
  const rgba = ctx.getImageData(0, 0, N, N).data;
  const inside = new Uint8Array(N * N);
  let insideCount = 0;
  for (let y = PAD; y < PAD + INNER; y++) {
    for (let x = PAD; x < PAD + INNER; x++) {
      const i = y * N + x;
      if (rgba[i * 4 + 3] > 42) {
        inside[i] = 1;
        insideCount++;
      }
    }
  }
  if (insideCount === 0) return null;

  const dIn = edt2d(inside, N, N, false);
  const dOut = edt2d(inside, N, N, true);
  let maxIn = 1;
  for (let i = 0; i < N * N; i++) if (dIn[i] > maxIn) maxIn = dIn[i];

  const spread = INNER * 0.22;
  const haloSpread = 136.0;
  const out = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) {
    // Flip Y to match Three.js TextureLoader (flipY=true) UV orientation (v=0 bottom, v=1 top)
    const dstY = N - 1 - y;
    for (let x = 0; x < N; x++) {
      const si = y * N + x;
      const di = (dstY * N + x) * 4;
      const edgeDist = Math.min(x, N - 1 - x, y, N - 1 - y);
      const edgeFade = clamp(edgeDist / 14, 0, 1);
      const signed = inside[si] ? (dIn[si] / spread) : -(dOut[si] / spread);
      const rVal = clamp(0.5 + signed * 0.5, 0, 1);
      const gVal = inside[si] ? clamp(dIn[si] / Math.max(maxIn * 0.72, 1), 0, 1) : 0;
      const rawB = inside[si] ? 1.0 : Math.pow(clamp(1.0 - dOut[si] / haloSpread, 0, 1), 1.05);
      const bVal = inside[si] ? 1.0 : rawB * edgeFade;
      out[di] = Math.round(rVal * 255);
      out[di + 1] = Math.round(gVal * 255);
      out[di + 2] = Math.round(bVal * 255);
      out[di + 3] = inside[si] ? 255 : 0;
    }
  }
  const tex = new THREE.DataTexture(out, N, N, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Authentic Shopify Winter '26 per-layer ShaderMaterial with true silhouette SDF tracking:
 * - Independent `uVisibility` (0..1): erodes/crystallizes along the sprite's REAL alpha silhouette (`uSdf`)
 *   with painterly stippled white chalk & star particles hugging curls, mask, jaw, ruff collar, hands!
 * - Independent `uContour` (0..1): renders stippled chalk/star aura directly around the silhouette even at full visibility
 * - Independent `uSketch` (0..1): per-layer silverpoint chalk outline conversion (only affects that layer!)
 * - Independent `uMaskMode` (0/1): renders expanded silhouette field to `targetMask` for silhouette-hugging CrossFade!
 */
function createLayerMaterial(texture, mudNormalTex, { transparent = true, doubleSided = false, isBg = false, isLight = false, additive = false } = {}) {
  const mat = new THREE.ShaderMaterial({
    transparent,
    depthWrite: !transparent,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uMap: { value: texture },
      uSdf: { value: (texture && texture.userData && texture.userData.sdf) ? texture.userData.sdf : NEUTRAL_SDF_TEX },
      uHasSdf: { value: (!isBg && texture && texture.userData && texture.userData.sdf) ? 1.0 : 0.0 },
      uMudNormal: { value: mudNormalTex },
      uTime: { value: 0 },
      uVisibility: { value: 1.0 },
      uContour: { value: 0.0 },
      uSketch: { value: 0.0 },
      uOpacity: { value: 1.0 },
      uTint: { value: new THREE.Color("#ffffff") },
      uIsBg: { value: isBg ? 1.0 : 0.0 },
      uIsLight: { value: isLight ? 1.0 : 0.0 },
      uMaskMode: { value: 0.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPosition;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPosition = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vWorldPosition;
      uniform sampler2D uMap;
      uniform sampler2D uSdf;
      uniform float uHasSdf;
      uniform sampler2D uMudNormal;
      uniform float uTime;
      uniform float uVisibility;
      uniform float uContour;
      uniform float uSketch;
      uniform float uOpacity;
      uniform vec3 uTint;
      uniform float uIsBg;
      uniform float uIsLight;
      uniform float uMaskMode;
      ${NOISE_3D_GLSL}

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

      void main() {
        // Mask render pass: on a 3.5x-scaled plane, vUv spans the full 3.5x padded SDF domain (covering 100% of the 16:9 screen with ZERO mesh boundary!)
        if (uMaskMode > 0.5) {
          vec4 sdfMask = texture2D(uSdf, vUv);
          vec2 innerUv = (vUv - (1.25 / 3.5)) * 3.5;
          float inBox = step(0.0, innerUv.x) * step(innerUv.x, 1.0) * step(0.0, innerUv.y) * step(innerUv.y, 1.0);
          float texAlpha = inBox > 0.5 ? texture2D(uMap, clamp(innerUv, 0.0, 1.0)).a : 0.0;
          float aura = uHasSdf > 0.5 ? sdfMask.b : texAlpha;
          float core = uHasSdf > 0.5 ? sdfMask.g : texAlpha;
          float solid = uHasSdf > 0.5 ? step(0.5, sdfMask.a) : step(0.05, texAlpha);
          if (aura < 0.003) discard;
          gl_FragColor = vec4(aura, core, solid, 1.0);
          return;
        }

        if (uOpacity < 0.005) discard;
        vec4 tex = texture2D(uMap, vUv);
        vec2 sdfUv = vUv * (1.0 / 3.5) + (1.25 / 3.5);
        vec4 sdfSample = texture2D(uSdf, sdfUv);

        float vis = clamp(uVisibility, 0.0, 1.0);
        float signedDist = (sdfSample.r - 0.5) * 2.0; // 0 right on silhouette, >0 inside, <0 outside
        float coreDepth = sdfSample.g;                // 0 right on silhouette, 1 at deepest core

        // Stippled painterly chalk & star particle halo extending JUST OUTSIDE the silhouette contour!
        // Only active while the outer silhouette itself is still intact (vis > 0.78) so no ghost ring floats when eroded!
        float exitHalo = smoothstep(0.78, 0.94, vis) * smoothstep(0.995, 0.88, vis);
        float activeHalo = max(uContour, exitHalo);
        if (tex.a < 0.04) {
          if (uHasSdf > 0.5 && activeHalo > 0.01 && signedDist <= 0.02) {
            float distOut = max(-signedDist, 0.0);
            vec2 mudUv = vWorldPosition.xy * 0.52;
            float mud = (texture2D(uMudNormal, mudUv).r - 0.5) * 0.18;
            float n = fbm3(vWorldPosition * 0.28 + vec3(0.0, 0.0, uTime * 0.018)) * 0.12;
            float band = clamp(0.22 + mud + n, 0.06, 0.36);
            float falloff = smoothstep(band, 0.0, distOut);
            if (falloff <= 0.01) discard;

            // Fine painterly horizontal chalk flecks + delicate starlight stipple matching sidekick-dissolve-ref.jpg!
            vec2 fleckCell = floor(vec2(gl_FragCoord.x * 0.45, gl_FragCoord.y * 0.90));
            float f1 = hash21(fleckCell);
            float f2 = hash21(floor(gl_FragCoord.xy * 0.85));
            float star = hash21(floor(gl_FragCoord.xy * 0.42) + 19.7);
            float d = falloff * falloff * activeHalo;
            float stip = step(1.0 - d * 0.95, f1) * 0.80 + step(1.0 - d * 0.55, f2) * 0.55;
            float starPt = step(1.0 - d * 0.16, star);
            float aOut = clamp(stip * falloff * 0.85 + starPt, 0.0, 1.0) * activeHalo * uOpacity;
            if (aOut < 0.03) discard;

            vec3 chalkCol = mix(vec3(0.97, 0.96, 0.91), vec3(0.22, 0.20, 0.15), uIsLight);
            gl_FragColor = vec4(chalkCol * (1.0 + starPt * 0.65), aOut);
            return;
          }
          discard;
        }

        vec3 col = tex.rgb * uTint;

        // Silhouette-tracking organic chalk/star dissolve on entry & exit!
        if (vis < 0.999) {
          vec2 mudUv = vWorldPosition.xy * 0.46;
          float mudOffset = (texture2D(uMudNormal, mudUv).r - 0.5) * 0.30;
          float n = fbm3(vWorldPosition * 0.24 + vec3(0.0, 0.0, uTime * 0.015 + vis * 0.10));
          float nNorm = smoothstep(-0.55, 0.55, n);

          float transition;
          if (uHasSdf > 0.5) {
            // Contour strictly hugs the real silhouette: erodes inward from outer contour (coreDepth=0) toward core (coreDepth=1)!
            float organicContour = coreDepth * 0.88 + 0.05 + (nNorm - 0.5) * 0.065 + mudOffset * 0.11;
            transition = clamp(organicContour, 0.0, 1.0);
          } else {
            float radial = smoothstep(vis, vis - 0.12, length(vWorldPosition.xy) * 0.055);
            transition = mix(radial, nNorm + mudOffset * 0.6, mix(0.35, 0.85, vis));
            transition = mix(transition, 1.0, smoothstep(0.65, 1.0, vis));
          }

          float threshold = 1.0 - vis;
          float edgeDist = transition - threshold;
          if (edgeDist < -0.055) discard;

          // Fine stippled chalk & star particles right along the moving silhouette contour!
          vec2 fleckCell = floor(vec2(gl_FragCoord.x * 0.45, gl_FragCoord.y * 0.90));
          float f1 = hash21(fleckCell);
          float f2 = hash21(floor(gl_FragCoord.xy * 0.85));
          float star = hash21(floor(gl_FragCoord.xy * 0.42) + 19.7);

          if (edgeDist < 0.0) {
            float fringe = smoothstep(-0.055, 0.0, edgeDist);
            float dotMask = step(1.0 - fringe * 0.95, f1) * 0.85 + step(1.0 - fringe * 0.55, f2) * 0.55;
            if (dotMask < 0.1) discard;
            vec3 chalkCol = mix(vec3(0.97, 0.96, 0.91), vec3(0.22, 0.20, 0.15), uIsLight);
            gl_FragColor = vec4(chalkCol, clamp(dotMask * fringe * uOpacity, 0.0, 1.0));
            return;
          }

          float rimBand = smoothstep(0.12, 0.0, edgeDist) * smoothstep(1.0, 0.88, vis);
          float stip = clamp(step(1.0 - rimBand * 0.95, f1) * 0.85 + step(1.0 - rimBand * 0.55, f2) * 0.55, 0.0, 1.0);
          float starPt = step(1.0 - rimBand * 0.18, star);
          vec3 chalkCol = mix(vec3(0.98, 0.97, 0.92), vec3(0.22, 0.20, 0.14), uIsLight);
          col = mix(col, chalkCol * (1.0 + starPt * 0.65), clamp(stip * rimBand * 0.92 + starPt * rimBand, 0.0, 1.0));
        } else if (uHasSdf > 0.5 && uContour > 0.01) {
          // Subtle inner stippled chalk rim hugging the exact silhouette during transition entry!
          float innerRim = smoothstep(0.12, 0.0, coreDepth) * uContour;
          if (innerRim > 0.01) {
            vec2 fleckCell = floor(vec2(gl_FragCoord.x * 0.45, gl_FragCoord.y * 0.90));
            float f1 = hash21(fleckCell);
            float f2 = hash21(floor(gl_FragCoord.xy * 0.85));
            float stip = clamp(step(1.0 - innerRim * 0.85, f1) * 0.75 + step(1.0 - innerRim * 0.45, f2) * 0.45, 0.0, 1.0);
            vec3 chalkCol = mix(vec3(0.98, 0.97, 0.92), vec3(0.22, 0.20, 0.14), uIsLight);
            col = mix(col, chalkCol, stip * innerRim * 0.72);
          }
        }

        // Per-layer silverpoint chalk outline mode (activates independently per layer when exiting!)
        if (uSketch > 0.005) {
          vec2 px = vec2(0.0022, 0.0022);
          vec4 tL = texture2D(uMap, clamp(vUv - vec2(px.x, 0.0), 0.0, 1.0));
          vec4 tR = texture2D(uMap, clamp(vUv + vec2(px.x, 0.0), 0.0, 1.0));
          vec4 tD = texture2D(uMap, clamp(vUv - vec2(0.0, px.y), 0.0, 1.0));
          vec4 tU = texture2D(uMap, clamp(vUv + vec2(0.0, px.y), 0.0, 1.0));
          float gx = abs(luma(tR.rgb) * tR.a - luma(tL.rgb) * tL.a);
          float gy = abs(luma(tU.rgb) * tU.a - luma(tD.rgb) * tD.a);
          float sobel = clamp((gx + gy) * 7.2, 0.0, 1.0);
          float deriv = clamp(fwidth(luma(col)) * 7.5, 0.0, 1.0);
          float edgeLine = clamp(max(sobel, deriv), 0.0, 1.0);

          vec3 chalkCol = mix(vec3(0.96, 0.95, 0.91), vec3(0.18, 0.17, 0.12), uIsLight);
          vec3 ghostBody = mix(col, vec3(luma(col) * 0.35), uSketch * 0.75);
          col = mix(ghostBody, chalkCol, clamp(edgeLine * uSketch * 1.35, 0.0, 1.0));
        }

        if (uIsBg > 0.5 && uIsLight < 0.5) {
          float d = length(vUv - 0.5);
          col *= 1.0 - smoothstep(0.4, 0.95, d) * 0.2;
        }

        float alpha = tex.a * uOpacity;
        if (uIsBg < 0.5 && uSketch > 0.005) {
          float derivA = clamp(fwidth(luma(tex.rgb)) * 8.0, 0.0, 1.0);
          alpha *= mix(1.0, 0.28 + derivA * 0.72, uSketch);
        }
        if (alpha < 0.02) discard;

        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  // Auto-bind SDF once the underlying cutout image finishes loading
  if (!isBg && texture && texture.userData) {
    if (!texture.userData.sdfListeners) texture.userData.sdfListeners = [];
    if (texture.userData.sdf) {
      mat.uniforms.uSdf.value = texture.userData.sdf;
      mat.uniforms.uHasSdf.value = 1.0;
    } else {
      texture.userData.sdfListeners.push(sdfTex => {
        mat.uniforms.uSdf.value = sdfTex;
        mat.uniforms.uHasSdf.value = 1.0;
      });
    }
  }
  return mat;
}

function createCurvedBackdrop(texture, mudTex, { width = 18.0, height = 10.125, z = -5.6, isLight = false } = {}) {
  const geo = new THREE.PlaneGeometry(width, height, 64, 36);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const nx = x / (width * 0.5), ny = y / (height * 0.5);
    pos.setZ(i, (nx * nx * 0.65 + ny * ny * 0.22) * 0.85);
  }
  geo.computeVertexNormals();
  const mat = createLayerMaterial(texture, mudTex, { transparent: false, isBg: true, isLight });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = z;
  return { mesh, mat };
}

function createCutoutPlane(texture, mudTex, width, height, opts = {}) {
  const geo = new THREE.PlaneGeometry(width, height, 10, 10);
  const mat = createLayerMaterial(texture, mudTex, { transparent: true, isBg: false, ...opts });
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, mat };
}

function createOrbitalRings(colorHex, opacity, scale = 1) {
  const group = new THREE.Group();
  const specs = [
    { r: 2.35 * scale, x: 0.35, y: 0.0, z: 0.15, rx: 0.14, ry: -0.18 },
    { r: 3.45 * scale, x: -0.25, y: 0.1, z: -0.4, rx: -0.08, ry: 0.15 },
    { r: 1.55 * scale, x: -1.7, y: -0.75, z: 0.45, rx: 0.22, ry: 0.24 }
  ];
  for (const s of specs) {
    const pts = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * s.r, Math.sin(a) * s.r, 0));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity });
    const loop = new THREE.LineLoop(geo, mat);
    loop.position.set(s.x, s.y, s.z);
    loop.rotation.set(s.rx, s.ry, 0);
    group.add(loop);
  }
  return group;
}

function createBokehParticles() {
  const count = 480;
  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 16.0;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 9.5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 7.0 - 1.2;
    scales[i] = Math.random() * 1.35 + 0.4;
    phases[i] = Math.random() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color("#ffe28c") },
      uOpacity: { value: 0.58 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    },
    vertexShader: `
      attribute float aScale;
      attribute float aPhase;
      varying float vAlpha;
      uniform float uTime;
      uniform float uPixelRatio;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * 0.25 + aPhase) * 0.2;
        p.x += cos(uTime * 0.2 + aPhase * 1.3) * 0.16;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aScale * 15.0 * uPixelRatio / max(-mv.z, 1.2);
        vAlpha = 0.4 + 0.6 * sin(uTime * 0.85 + aPhase * 2.0);
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float disc = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(uColor, disc * vAlpha * uOpacity);
      }
    `
  });
  return new THREE.Points(geo, mat);
}

export function startStage(root) {
  const canvas = root.querySelector("canvas");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: "high-performance",
      stencil: false,
      depth: true
    });
  } catch {
    root.classList.add("is-fallback");
    return null;
  }

  canvas.dataset.ctx = renderer.capabilities.isWebGL2 ? "webgl2" : "webgl";
  canvas.dataset.persist = "true";
  canvas.dataset.stageId = "m1";
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);

  // Subtle lighting for real 3D props (globe, gold coins, POS hub)
  const hemiLight = new THREE.HemisphereLight("#fff7e8", "#2d3545", 1.15);
  const keyLight = new THREE.DirectionalLight("#fff1d6", 1.45);
  keyLight.position.set(-3, 4, 5);
  const rimLight = new THREE.DirectionalLight("#a8c8ff", 0.55);
  rimLight.position.set(4, -1, 2);
  scene.add(hemiLight, keyLight, rimLight);

  const loader = new THREE.TextureLoader();
  const texCache = new Map();
  const mudNormalTex = makeSeamlessNoiseTexture(256, 4, true);
  const noiseTex = makeSeamlessNoiseTexture(256, 4, false);
  const parchment = makeParchmentTexture();
  const skateDeckTop = makeSkateDeckTopTexture();
  const daVinciSketchTex = makeDaVinciSketchTexture();

  function loadTex(src) {
    if (!src) return parchment;
    if (texCache.has(src)) return texCache.get(src);
    const wantsSdf = src.endsWith(".png");
    const t = loader.load(src, loaded => {
      loaded.needsUpdate = true;
      if (wantsSdf && loaded.image) {
        const sdf = buildAlphaSdfTexture(loaded.image);
        if (sdf) {
          loaded.userData.sdf = sdf;
          const listeners = loaded.userData.sdfListeners;
          if (listeners) {
            for (const fn of listeners) fn(sdf);
            listeners.length = 0;
          }
        }
      }
    });
    t.userData = { sdf: null, sdfListeners: [] };
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    texCache.set(src, t);
    return t;
  }

  // =========================================================================
  // PURE 3D PARTICLE SCULPTURE ENGINE (15,000 GPU-morphed particles, ZERO images/meshes!)
  // Activated when top-right mode switcher is set to "Particles"
  // =========================================================================
  function createParticleSculptureEngine() {
    const COUNT = 15000;
    const pScene = new THREE.Scene();
    const pCam = new THREE.PerspectiveCamera(36, 1.6, 0.1, 80);
    pCam.position.set(0, 0, 7.6);

    function seeded(i, k) {
      const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
      return s - Math.floor(s);
    }

    const formations = {};
    const paletteHex = ["#1b253a", "#245bff", "#3b92dc", "#d67d2c", "#c85535"];
    const baseCols = paletteHex.map(h => new THREE.Color(h));

    for (const key of ORDER) {
      const pos = new Float32Array(COUNT * 3);
      for (let i = 0; i < COUNT; i++) {
        const u = seeded(i, 1);
        const v = seeded(i, 2);
        const w = seeded(i, 3);
        const t = (i / COUNT) * Math.PI * 2;
        let x = 0, y = 0, z = 0;

        if (key === "hero") {
          // Two reaching luminous braided particle wings converging from left & right toward center!
          const side = i % 2 === 0 ? -1 : 1;
          const reach = Math.pow(u, 0.72);
          const armX = side * (0.42 + reach * 4.4);
          const ribbon = Math.sin(reach * 7.5 + v * Math.PI * 2) * (0.18 + reach * 0.65);
          const spread = (w - 0.5) * (0.28 + reach * 0.95);
          x = armX;
          y = ribbon * 0.62 + Math.cos(reach * 4.0 + side) * 0.35 + spread * 0.55;
          z = Math.cos(reach * 7.5 + v * Math.PI * 2) * (0.25 + reach * 0.85) - 0.6;
        } else if (key === "thesis") {
          // Interlocking 3D Möbius ribbon + dual co-reasoning orbital streams (shifted slightly right)
          if (i < COUNT * 0.72) {
            const a = u * Math.PI * 2;
            const s = (v - 0.5) * 1.15;
            const R = 1.85;
            x = (R + s * Math.cos(a * 0.5)) * Math.cos(a) + 0.95;
            y = (R + s * Math.cos(a * 0.5)) * Math.sin(a) * 0.86;
            z = s * Math.sin(a * 0.5) * 1.4 + Math.sin(a * 2.0) * 0.35;
          } else {
            const a = u * Math.PI * 4;
            const r = 2.45 + (w - 0.5) * 0.35;
            x = Math.cos(a) * r + 0.95;
            y = Math.sin(a * 2.0) * 0.95;
            z = Math.sin(a) * r * 0.7;
          }
        } else if (key === "cola") {
          // Swirling turbulent double-helix torus core + 3 inclined concentric particle halos!
          if (i < COUNT * 0.58) {
            const a = u * Math.PI * 2;
            const b = v * Math.PI * 2;
            const R = 1.25;
            const r = 0.52 + 0.16 * Math.sin(a * 3.0 + b * 2.0);
            x = (R + r * Math.cos(b)) * Math.cos(a) + 1.1;
            y = (R + r * Math.cos(b)) * Math.sin(a);
            z = r * Math.sin(b) * 1.35;
          } else {
            const ringIdx = i % 3;
            const rad = 2.05 + ringIdx * 0.42 + (w - 0.5) * 0.08;
            const a = u * Math.PI * 2;
            const tilt = ringIdx === 0 ? 0.55 : (ringIdx === 1 ? -0.72 : 0.32);
            const rx = Math.cos(a) * rad;
            const ry = Math.sin(a) * rad * Math.cos(tilt);
            const rz = Math.sin(a) * rad * Math.sin(tilt);
            x = rx + 1.1;
            y = ry;
            z = rz;
          }
        } else if (key === "context") {
          // 3 tilted floating 3D lattice planes of context nodes + curved particle bridge arcs
          const pane = i % 3;
          if (i < COUNT * 0.78) {
            const gx = (u - 0.5) * 2.15;
            const gy = (v - 0.5) * 2.35;
            const px = (pane - 1) * 2.15 + 0.35;
            const py = (pane === 1 ? -0.15 : (pane === 0 ? 0.22 : -0.05));
            const yaw = -0.34;
            x = px + gx * Math.cos(yaw);
            y = py + gy;
            z = -gx * Math.sin(yaw) + (w - 0.5) * 0.08 - pane * 0.35;
          } else {
            const a = u * Math.PI;
            x = (u - 0.5) * 5.6 + 0.35;
            y = Math.sin(a * 2.0 + pane) * 1.15;
            z = Math.cos(a * 2.0) * 0.85 - 0.4;
          }
        } else if (key === "memory") {
          // Central geodesic sphere + 8 orbiting MaaS satellite particle clusters & filaments
          if (i < COUNT * 0.48) {
            const phi = Math.acos(2 * u - 1);
            const theta = v * Math.PI * 2;
            const r = 1.12 + (w - 0.5) * 0.06;
            x = r * Math.sin(phi) * Math.cos(theta) + 0.95;
            y = r * Math.cos(phi);
            z = r * Math.sin(phi) * Math.sin(theta);
          } else if (i < COUNT * 0.84) {
            const cIdx = i % 8;
            const ca = (cIdx / 8) * Math.PI * 2;
            const cx = Math.cos(ca) * 2.35 + 0.95;
            const cy = Math.sin(ca * 1.5 + cIdx) * 0.95;
            const cz = Math.sin(ca) * 1.65;
            const phi = Math.acos(2 * u - 1);
            const theta = v * Math.PI * 2;
            const sr = 0.24 * Math.cbrt(w);
            x = cx + sr * Math.sin(phi) * Math.cos(theta);
            y = cy + sr * Math.cos(phi);
            z = cz + sr * Math.sin(phi) * Math.sin(theta);
          } else {
            const cIdx = i % 8;
            const ca = (cIdx / 8) * Math.PI * 2;
            const frac = u;
            x = Math.cos(ca) * 2.35 * frac + 0.95;
            y = Math.sin(ca * 1.5 + cIdx) * 0.95 * frac;
            z = Math.sin(ca) * 1.65 * frac;
          }
        } else if (key === "benchmarks") {
          // Precision 3D spherical-harmonic radial & angular interference shells
          const phi = Math.acos(2 * u - 1);
          const theta = v * Math.PI * 2;
          const shell = (i % 3);
          const harm = 0.28 * Math.sin(4 * phi) * Math.cos(3 * theta);
          const r = (1.05 + shell * 0.65) + harm;
          x = r * Math.sin(phi) * Math.cos(theta) + 0.75;
          y = r * Math.cos(phi);
          z = r * Math.sin(phi) * Math.sin(theta);
        } else if (key === "team") {
          // Sweeping sunlit murmuration wave ribbon rising diagonally across the canvas
          const s = (u - 0.5) * 8.2;
          const b = (v - 0.5) * 2.4;
          x = s;
          y = Math.sin(s * 0.65 + b * 0.7) * 1.15 + s * 0.18 + (w - 0.5) * 0.45;
          z = Math.cos(s * 0.55 - b * 0.9) * 1.35 - 0.6;
        } else {
          // Publications: Flowing archival calligraphy ink sine waves across linen paper
          const strand = i % 7;
          const sx = (u - 0.5) * 8.8;
          const sy = (strand - 3) * 0.52 + Math.sin(sx * 0.85 + strand * 0.7) * 0.48 + (v - 0.5) * 0.14;
          const sz = Math.cos(sx * 0.65 + strand) * 0.85 - 0.8;
          x = sx; y = sy; z = sz;
        }

        pos[i * 3] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = z;
      }
      formations[key] = pos;
    }

    const colArr = new Float32Array(COUNT * 3);
    const sizeArr = new Float32Array(COUNT);
    const seedArr = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      const c = baseCols[Math.floor(seeded(i, 7) * baseCols.length)];
      colArr[i * 3] = c.r;
      colArr[i * 3 + 1] = c.g;
      colArr[i * 3 + 2] = c.b;
      sizeArr[i] = 2.4 + seeded(i, 8) * 4.6;
      seedArr[i] = seeded(i, 9);
    }

    const geo = new THREE.BufferGeometry();
    const attrA = new THREE.BufferAttribute(new Float32Array(formations.hero), 3);
    const attrB = new THREE.BufferAttribute(new Float32Array(formations.hero), 3);
    geo.setAttribute("position", attrA);
    geo.setAttribute("aPosB", attrB);
    geo.setAttribute("aColor", new THREE.BufferAttribute(colArr, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizeArr, 1));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seedArr, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMorph: { value: 0.0 },
        uTime: { value: 0.0 },
        uScroll: { value: 0.0 },
        uPixelRatio: { value: Math.min(devicePixelRatio || 1, 2) },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) }
      },
      vertexShader: `
        attribute vec3 aPosB;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aSeed;
        uniform float uMorph;
        uniform float uTime;
        uniform float uScroll;
        uniform float uPixelRatio;
        uniform vec2 uMouse;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float m = smoothstep(0.0, 1.0, uMorph);
          vec3 p = mix(position, aPosB, m);
          // Organic swirl during morph + gentle living breath
          float swirl = sin(m * 3.14159265) * 0.55;
          float ang = swirl * (0.8 + aSeed * 1.4);
          float ca = cos(ang), sa = sin(ang);
          p.xz = mat2(ca, -sa, sa, ca) * p.xz;
          p.x += sin(uTime * 0.75 + aSeed * 18.0 + p.y * 0.9) * 0.09;
          p.y += cos(uTime * 0.62 + aSeed * 23.0 + p.x * 0.8) * 0.09;
          p.z += sin(uTime * 0.52 + aSeed * 13.0) * 0.08;

          // Subtle pointer parallax swirl
          vec2 mOff = (uMouse - 0.5) * 0.65;
          p.x += mOff.x * (0.4 + aSeed * 0.6);
          p.y += mOff.y * (0.4 + aSeed * 0.6);

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float depthScale = clamp(7.2 / max(-mv.z, 1.4), 0.45, 2.2);
          gl_PointSize = aSize * uPixelRatio * depthScale;
          vColor = aColor;
          vAlpha = clamp(0.42 + aSeed * 0.46, 0.25, 0.88);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float soft = smoothstep(0.5, 0.14, d);
          gl_FragColor = vec4(vColor, soft * vAlpha);
        }
      `
    });

    const pts = new THREE.Points(geo, mat);
    pScene.add(pts);

    let lastA = "hero";
    let lastB = "hero";

    return {
      resize(w, h, dpr) {
        pCam.aspect = w / Math.max(h, 1);
        pCam.updateProjectionMatrix();
        mat.uniforms.uPixelRatio.value = dpr;
      },
      render(curId, nextId, crossfade, curP, time, mouseVec) {
        const keyA = formations[curId] ? curId : "hero";
        const keyB = (nextId && formations[nextId]) ? nextId : keyA;
        if (keyA !== lastA) {
          attrA.array.set(formations[keyA]);
          attrA.needsUpdate = true;
          lastA = keyA;
        }
        if (keyB !== lastB) {
          attrB.array.set(formations[keyB]);
          attrB.needsUpdate = true;
          lastB = keyB;
        }
        mat.uniforms.uMorph.value = crossfade;
        mat.uniforms.uTime.value = time;
        mat.uniforms.uScroll.value = curP;
        mat.uniforms.uMouse.value.copy(mouseVec);

        pts.rotation.y = time * 0.085 + curP * 0.65 + (mouseVec.x - 0.5) * 0.28;
        pts.rotation.x = Math.sin(time * 0.22) * 0.08 + (mouseVec.y - 0.5) * 0.16;

        renderer.setRenderTarget(null);
        renderer.setClearColor(MODE_PALETTES.particles.clear, 1);
        renderer.render(pScene, pCam);
      }
    };
  }

  // Pure luminous particle ring cluster helper (ZERO metallic/solid 3D CGI meshes!)
  function createParticleRingField(radii, countPerRing, colorHex = "#245bff") {
    const total = radii.length * countPerRing;
    const pos = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    let idx = 0;
    for (let r = 0; r < radii.length; r++) {
      const rad = radii[r];
      const tiltX = r === 0 ? 0.55 : (r === 1 ? -0.72 : 0.28);
      const tiltY = r === 0 ? 0.25 : (r === 1 ? 0.6 : -0.85);
      for (let i = 0; i < countPerRing; i++) {
        const a = (i / countPerRing) * Math.PI * 2;
        const j = (Math.sin(i * 41.3 + r * 7.1) * 0.5) * 0.07;
        const x0 = Math.cos(a) * (rad + j);
        const y0 = Math.sin(a) * (rad + j);
        const z0 = (Math.cos(i * 19.7 + r) * 0.5) * 0.06;
        // Tilt in 3D
        const y1 = y0 * Math.cos(tiltX) - z0 * Math.sin(tiltX);
        const z1 = y0 * Math.sin(tiltX) + z0 * Math.cos(tiltX);
        const x2 = x0 * Math.cos(tiltY) + z1 * Math.sin(tiltY);
        const z2 = -x0 * Math.sin(tiltY) + z1 * Math.cos(tiltY);
        pos[idx * 3] = x2;
        pos[idx * 3 + 1] = y1;
        pos[idx * 3 + 2] = z2;
        sizes[idx] = (i % 17 === 0) ? 7.0 : (2.6 + (i % 5) * 0.65);
        idx++;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uOpacity: { value: 0.78 },
        uPixelRatio: { value: Math.min(devicePixelRatio || 1, 2) }
      },
      vertexShader: `
        attribute float aSize;
        uniform float uPixelRatio;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uPixelRatio * clamp(6.0 / max(-mv.z, 1.5), 0.5, 2.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(uColor, smoothstep(0.5, 0.12, d) * uOpacity);
        }
      `
    });
    return new THREE.Points(geo, mat);
  }

  // Live 4-mode visual palettes (Modern Ren / Daylight Oil / Particles / Classic Oil) — ZERO photorealism!
  const MODE_PALETTES = {
    "modern-ren": {
      isDark: false,
      clear: new THREE.Color("#f7f4ec"),
      paper: new THREE.Color("#f7f4ec"),
      overlay: new THREE.Color("#efeae0"),
      bgTint: new THREE.Color("#ffffff"),
      dissolve: new THREE.Color("#254a91"),
      ring: new THREE.Color("#b59048"),
      node: new THREE.Color("#1d4ea8"),
      particle: new THREE.Color("#b59048")
    },
    "daylight-oil": {
      isDark: false,
      clear: new THREE.Color("#f4f1ea"),
      paper: new THREE.Color("#f4f1ea"),
      overlay: new THREE.Color("#ece8de"),
      bgTint: new THREE.Color("#ffffff"),
      dissolve: new THREE.Color("#3a3529"),
      ring: new THREE.Color("#8a8370"),
      node: new THREE.Color("#2855c8"),
      particle: new THREE.Color("#8a7e68")
    },
    "particles": {
      isDark: false,
      clear: new THREE.Color("#f4f6fa"),
      paper: new THREE.Color("#f4f6fa"),
      overlay: new THREE.Color("#e8edf6"),
      bgTint: new THREE.Color("#ffffff"),
      dissolve: new THREE.Color("#245bff"),
      ring: new THREE.Color("#3b6ee8"),
      node: new THREE.Color("#245bff"),
      particle: new THREE.Color("#245bff")
    },
    "classic-oil": {
      isDark: true,
      clear: new THREE.Color("#07080a"),
      paper: new THREE.Color("#0b0c10"),
      overlay: new THREE.Color("#dcdcd0"),
      bgTint: new THREE.Color("#ffffff"),
      dissolve: new THREE.Color("#f7f4e8"),
      ring: new THREE.Color("#ffe28c"),
      node: new THREE.Color("#ffe596"),
      particle: new THREE.Color("#ffe28c")
    }
  };
  let activeMode = (document.documentElement.dataset.mode && MODE_PALETTES[document.documentElement.dataset.mode])
    ? document.documentElement.dataset.mode
    : "modern-ren";

  const dayBgThesis = loadTex("assets/thinkdo-oil-light/oil-light-thesis-bg.jpg");
  const dayBgCola = loadTex("assets/thinkdo-oil-light/oil-light-cola-bg.jpg");
  const dayBgContext = loadTex("assets/thinkdo-oil-light/oil-light-context-bg.jpg");
  const dayBgMemory = loadTex("assets/thinkdo-oil-light/oil-light-memory-bg.jpg");
  const dayBgBench = loadTex("assets/thinkdo-oil-light/oil-light-bench-bg.jpg");
  const renBgThesis = loadTex("assets/thinkdo-ren-bright/ren-bright-thesis-bg.jpg");
  const renBgCola = loadTex("assets/thinkdo-ren-bright/ren-bright-cola-bg.jpg");
  const renBgContext = loadTex("assets/thinkdo-ren-bright/ren-bright-context-bg.jpg");
  const renBgMemory = loadTex("assets/thinkdo-ren-bright/ren-bright-memory-bg.jpg");
  const renBgBench = loadTex("assets/thinkdo-ren-bright/ren-bright-bench-bg.jpg");
  const classicBgSidekick = loadTex("assets/layers/sidekick-bg.jpg");
  const classicBgAgentic = loadTex("assets/layers/agentic-bg.jpg");
  const classicBgOnline = loadTex("assets/layers/online-bg.jpg");
  const classicBgShipping = loadTex("assets/layers/shipping-bg.jpg");
  const classicBgTeam = loadTex("assets/scenes/scene-colonnade.jpg");

  const modeTintedBgs = [];
  const modeOrbitalGroups = [];
  const modeCallbacks = [];
  const oilBindings = [];

  function pickTexForMode(binding, mode) {
    if (mode === "classic-oil") return binding.classicTex;
    if (mode === "modern-ren" && binding.renTex) return binding.renTex;
    return binding.daylightTex;
  }

  function bindOil(mat, daylightTex, classicTex, renTex = null) {
    const binding = { mat, daylightTex, classicTex, renTex };
    oilBindings.push(binding);
    const isBg = mat.uniforms.uIsBg && mat.uniforms.uIsBg.value > 0.5;
    const allTexes = [daylightTex, classicTex, renTex].filter(Boolean);
    for (const tex of allTexes) {
      if (!isBg && tex.userData && !tex.userData.sdf && tex.userData.sdfListeners) {
        tex.userData.sdfListeners.push(sdfTex => {
          if (mat.uniforms.uMap.value === tex) {
            mat.uniforms.uSdf.value = sdfTex;
            mat.uniforms.uHasSdf.value = 1.0;
          }
        });
      }
    }
    const initTex = pickTexForMode(binding, activeMode);
    mat.uniforms.uMap.value = initTex;
    mat.uniforms.uIsLight.value = activeMode === "classic-oil" ? 0.0 : 1.0;
    if (!isBg && initTex && initTex.userData && initTex.userData.sdf) {
      mat.uniforms.uSdf.value = initTex.userData.sdf;
      mat.uniforms.uHasSdf.value = 1.0;
    } else {
      mat.uniforms.uHasSdf.value = 0.0;
    }
  }

  const particleEngine = createParticleSculptureEngine();

  const chapters = new Map();

  // =========================================================================
  // 0. HERO (Pure Impressionist / Chiaroscuro Oil Painting: SF Bay + Painted Reaching Hands!)
  // =========================================================================
  {
    const g = new THREE.Group();
    const bgDay = loadTex("assets/thinkdo-oil-light/oil-light-hero-bg.jpg");
    const bgCls = loadTex("assets/thinkdo/thinkdo-hero-bg.jpg");
    const bgRen = loadTex("assets/thinkdo-ren-bright/ren-bright-hero-bg.jpg");
    const leftDay = loadTex("assets/thinkdo-oil-light/oil-light-hero-left.png");
    const leftCls = loadTex("assets/thinkdo/thinkdo-hero-left.png");
    const leftRen = loadTex("assets/thinkdo-ren-bright/ren-bright-hero-left.png");
    const rightDay = loadTex("assets/thinkdo-oil-light/oil-light-hero-right.png");
    const rightCls = loadTex("assets/thinkdo/thinkdo-hero-right.png");
    const rightRen = loadTex("assets/thinkdo-ren-bright/ren-bright-hero-right.png");

    const bg = createCurvedBackdrop(bgRen, mudNormalTex, { width: 18.4, height: 10.35, z: -5.6, isLight: true });
    const leftFig = createCutoutPlane(leftRen, mudNormalTex, 5.5, 4.12, { isLight: true });
    const rightFig = createCutoutPlane(rightRen, mudNormalTex, 5.5, 4.12, { isLight: true });
    bindOil(bg.mat, bgDay, bgCls, bgRen);
    bindOil(leftFig.mat, leftDay, leftCls, leftRen);
    bindOil(rightFig.mat, rightDay, rightCls, rightRen);
    modeTintedBgs.push(bg);

    const sparkHaloMat = new THREE.MeshBasicMaterial({
      map: makeRadialGlowTexture(),
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sparkHalo = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), sparkHaloMat);

    const rings = createOrbitalRings("#6d6b61", 0.18, 1.0);
    modeOrbitalGroups.push(rings);
    g.add(bg.mesh, leftFig.mesh, rightFig.mesh, sparkHalo, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("hero", {
      group: g,
      theme: "light",
      subjects: [leftFig, rightFig],
      update(p, time, mouse, intro) {
        const pal = MODE_PALETTES[activeMode];
        const pullBack = Math.sin(clamp(p / 0.65, 0, 1) * Math.PI) * 0.95;
        const flyThrough = smooth(0.58, 1.0, p);
        const camZ = 6.55 + pullBack - flyThrough * 2.55 + (1 - intro) * 1.5;
        camera.fov = mix(35, 25, flyThrough);
        camera.position.set(Math.sin((mouse.x - 0.5) * 0.1) * 0.52, (mouse.y - 0.5) * 0.24 + p * 0.12, camZ);
        camera.lookAt(0, p * 0.04, -2.2);
        camera.updateProjectionMatrix();

        const bgDim = smooth(0.56, 0.96, p);
        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;
        bg.mat.uniforms.uSketch.value = bgDim * (pal.isDark ? 0.55 : 0.25);
        if (pal.isDark) bg.mat.uniforms.uTint.value.setScalar(mix(1.0, 0.30, bgDim));
        else bg.mat.uniforms.uTint.value.copy(pal.bgTint);

        const partOut = Math.sin(clamp(p / 0.58, 0, 1) * Math.PI) * 0.45;
        const leftExit = smooth(0.55, 0.96, p);
        leftFig.mesh.position.set(
          -2.55 - partOut - leftExit * 0.95 + (mouse.x - 0.5) * 0.18,
          0.18 + Math.sin(time * 0.9) * 0.05 + partOut * 0.18 + leftExit * 1.05,
          -1.15 + leftExit * 0.65
        );
        leftFig.mesh.rotation.z = -0.04 + partOut * 0.07 + leftExit * 0.05;
        leftFig.mat.uniforms.uTime.value = time;
        leftFig.mat.uniforms.uSketch.value = smooth(0.54, 0.86, p) * 0.75;
        leftFig.mat.uniforms.uVisibility.value = 1.0 - smooth(0.48, 0.92, p);

        const rightExit = smooth(0.58, 0.96, p);
        rightFig.mesh.position.set(
          2.55 + partOut * 1.08 + rightExit * 0.85 + (mouse.x - 0.5) * 0.24,
          0.10 + Math.cos(time * 0.85) * 0.05 - partOut * 0.08 + rightExit * 1.15,
          -0.95 + rightExit * 0.60
        );
        rightFig.mesh.rotation.z = 0.04 - partOut * 0.06 - rightExit * 0.05;
        rightFig.mat.uniforms.uTime.value = time;
        rightFig.mat.uniforms.uSketch.value = smooth(0.56, 0.88, p) * 0.75;
        rightFig.mat.uniforms.uVisibility.value = 1.0 - smooth(0.50, 0.94, p);

        const sparkOut = smooth(0.45, 0.78, p);
        const pulse = 1.0 + Math.sin(time * 2.4) * 0.12;
        sparkHalo.position.set((mouse.x - 0.5) * 0.28, 0.22 + (mouse.y - 0.5) * 0.16, -0.35 + sparkOut * 1.1);
        sparkHalo.scale.setScalar((1.0 + sparkOut * 1.6) * pulse);
        sparkHaloMat.opacity = (pal.isDark ? 0.72 : 0.36) * (1.0 - sparkOut);

        rings.rotation.z = p * 0.5 + time * 0.02;
        rings.rotation.y = (mouse.x - 0.5) * 0.18;
        return { overlayPos: -1.0, darken: 0.0 };
      }
    });
  }

  // =========================================================================
  // 1. THESIS — INTERACTIVE INTELLIGENCE (Impasto Oil Geometric Prisms / Indigo Scholar!)
  // =========================================================================
  {
    const g = new THREE.Group();
    const bg = createCurvedBackdrop(renBgThesis, mudNormalTex, { width: 18.2, height: 10.24, z: -5.6, isLight: true });
    const subDay = loadTex("assets/thinkdo-oil-light/oil-light-thesis.png");
    const subCls = loadTex("assets/thinkdo/thinkdo-thesis-subject.png");
    const subRen = loadTex("assets/thinkdo-ren-bright/ren-bright-thesis.png");
    const person = createCutoutPlane(subRen, mudNormalTex, 5.5, 4.12, { isLight: true });
    bindOil(bg.mat, dayBgThesis, classicBgSidekick, renBgThesis);
    bindOil(person.mat, subDay, subCls, subRen);
    modeTintedBgs.push(bg);

    const rings = createOrbitalRings("#6d6b61", 0.18, 1.15);
    modeOrbitalGroups.push(rings);
    g.add(bg.mesh, person.mesh, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("thesis", {
      group: g,
      theme: "light",
      subjects: [person],
      update(p, time, mouse) {
        const camZ = mix(5.4, 6.45, smooth(0.0, 0.28, p));
        camera.fov = mix(31, 35, smooth(0.0, 0.25, p));
        camera.position.set(mix(-0.18, 0.18, p) + Math.sin((mouse.x - 0.5) * 0.1) * 0.45, mix(0.18, -0.06, p) + (mouse.y - 0.5) * 0.2, camZ);
        camera.lookAt(0.12, -0.05, -2.0);
        camera.updateProjectionMatrix();

        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;

        const pOut = smooth(0.16, 0.34, p);
        person.mesh.position.set(
          1.45 + pOut * 1.15 + (mouse.x - 0.5) * 0.22,
          0.02 + Math.sin(time * 0.9) * 0.06 - pOut * 0.48,
          -1.25 + pOut * 0.5
        );
        person.mat.uniforms.uTime.value = time;
        person.mat.uniforms.uVisibility.value = 1.0 - pOut;
        person.mat.uniforms.uSketch.value = smooth(0.18, 0.34, p) * 0.5;

        rings.rotation.z = -p * 0.9 + time * 0.03;
        return { overlayPos: -1.0, darken: 0.0 };
      }
    });
  }

  // =========================================================================
  // 2. COLA — INTERACTION FOUNDATION MODEL (Pure Impasto Oil Spiral + Pure Particle Orbital Rings!)
  // =========================================================================
  {
    const g = new THREE.Group();
    const bg = createCurvedBackdrop(renBgCola, mudNormalTex, { width: 18.2, height: 10.24, z: -5.6, isLight: true });
    const colaDay = loadTex("assets/thinkdo-oil-light/oil-light-cola.png");
    const colaCls = loadTex("assets/thinkdo/thinkdo-cola-core.png");
    const colaRen = loadTex("assets/thinkdo-ren-bright/ren-bright-cola.png");
    const colaCore = createCutoutPlane(colaRen, mudNormalTex, 4.3, 4.3, { isLight: true });
    bindOil(bg.mat, dayBgCola, classicBgAgentic, renBgCola);
    bindOil(colaCore.mat, colaDay, colaCls, colaRen);
    modeTintedBgs.push(bg);

    // Pure luminous particle orbital rings (ZERO solid metallic CGI torus meshes!)
    const gyroParticles = createParticleRingField([2.05, 2.42, 2.78], 180, "#2855c8");
    modeCallbacks.push(pal => {
      gyroParticles.material.uniforms.uColor.value.copy(pal.node);
    });

    const rings = createOrbitalRings("#6d6b61", 0.16, 0.95);
    modeOrbitalGroups.push(rings);
    g.add(bg.mesh, colaCore.mesh, gyroParticles, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("cola", {
      group: g,
      theme: "light",
      subjects: [colaCore],
      update(p, time, mouse) {
        const pal = MODE_PALETTES[activeMode];
        camera.fov = mix(27, 34, smooth(0.0, 0.55, p));
        camera.position.set(mix(0.1, -0.05, p) + (mouse.x - 0.5) * 0.42, mix(0.28, -0.08, p) + (mouse.y - 0.5) * 0.2, mix(5.3, 6.65, p));
        camera.lookAt(0.15, 0.05, -2.0);
        camera.updateProjectionMatrix();

        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;

        const cOut = smooth(0.50, 0.80, p);
        const cx = 1.18 + (mouse.x - 0.5) * 0.24;
        const cy = 0.04 + Math.sin(time * 1.1) * 0.08 - cOut * 0.9;
        const cz = -0.65 + cOut * 0.65;
        colaCore.mesh.position.set(cx, cy, cz);
        colaCore.mesh.rotation.z = time * 0.08 - p * 0.35;
        colaCore.mat.uniforms.uTime.value = time;
        colaCore.mat.uniforms.uVisibility.value = 1.0 - cOut;
        colaCore.mat.uniforms.uSketch.value = smooth(0.48, 0.78, p) * 0.55;

        gyroParticles.position.set(cx, cy, cz + 0.18);
        gyroParticles.rotation.set(time * 0.22 + p * 1.6, -time * 0.30 - p * 2.2, time * 0.12);
        gyroParticles.material.uniforms.uOpacity.value = 0.82 * (1.0 - cOut);

        rings.rotation.z = p * 0.4 + time * 0.02;
        const darken = pal.isDark ? (smooth(0.42, 0.62, p) * (1.0 - smooth(0.78, 0.94, p)) * 0.55) : 0.0;
        return { overlayPos: -1.0, darken };
      }
    });
  }

  // =========================================================================
  // 3. CONTEXT — MIXED-INITIATIVE CONTEXT (Paul Klee Impasto Oil Panels / Renaissance Study!)
  // =========================================================================
  {
    const g = new THREE.Group();
    const bg = createCurvedBackdrop(renBgContext, mudNormalTex, { width: 18.2, height: 10.24, z: -5.6, isLight: true });
    const subDay = loadTex("assets/thinkdo-oil-light/oil-light-context.png");
    const subCls = loadTex("assets/thinkdo/thinkdo-context-subject.png");
    const subRen = loadTex("assets/thinkdo-ren-bright/ren-bright-context.png");
    const painter = createCutoutPlane(subRen, mudNormalTex, 5.8, 3.26, { isLight: true });
    bindOil(bg.mat, dayBgContext, classicBgOnline, renBgContext);
    bindOil(painter.mat, subDay, subCls, subRen);
    modeTintedBgs.push(bg);
    const codeBgTex = loadTex("assets/thinkdo-ren-bright/ren-bright-context-bg2.jpg");
    const codeBg = createCurvedBackdrop(codeBgTex, mudNormalTex, { width: 18.2, height: 10.24, z: -5.3, isLight: true });
    codeBg.mat.transparent = true;
    bindOil(codeBg.mat, dayBgContext, codeBgTex, codeBgTex);
    modeTintedBgs.push(codeBg);
    const rings = createOrbitalRings("#6d6b61", 0.16, 1.0);
    modeOrbitalGroups.push(rings);
    g.add(bg.mesh, codeBg.mesh, painter.mesh, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("context", {
      group: g,
      theme: "light",
      subjects: [painter],
      update(p, time, mouse) {
        camera.fov = mix(28, 34, smooth(0.0, 0.35, p));
        camera.position.set(mix(-0.35, 0.1, p) + (mouse.x - 0.5) * 0.45, mix(0.25, -0.25, smooth(0.0, 0.4, p)) + (mouse.y - 0.5) * 0.2, mix(5.2, 6.45, smooth(0.0, 0.35, p)));
        camera.lookAt(0, -0.05, -2.0);
        camera.updateProjectionMatrix();

        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;

        const codeIn = smooth(0.42, 0.62, p);
        codeBg.mesh.visible = codeIn > 0.005;
        codeBg.mat.uniforms.uTime.value = time;
        codeBg.mat.uniforms.uVisibility.value = codeIn;
        codeBg.mat.uniforms.uOpacity.value = codeIn;

        const pExit = smooth(0.14, 0.30, p);
        painter.mesh.position.set(
          1.38 + (mouse.x - 0.5) * 0.22,
          -0.15 + Math.sin(time * 0.8) * 0.06 - pExit * 2.8,
          -1.08 + pExit * 0.75
        );
        painter.mat.uniforms.uTime.value = time;
        painter.mat.uniforms.uVisibility.value = 1.0 - smooth(0.18, 0.32, p);
        painter.mat.uniforms.uSketch.value = smooth(0.16, 0.30, p) * 0.55;

        rings.rotation.z = p * 0.45 + time * 0.02;
        return { overlayPos: -1.0, darken: 0.0 };
      }
    });
  }

  // =========================================================================
  // 4. RETAIL (4 INDEPENDENT LAYERS matching 08-retail-entry & 09-retail-mid!)
  // Arched sandstone loggia & skate wall BG | Marble POS counter | Closest fluted stone column | Rotating 3D POS Hub!
  // =========================================================================
  {
    const g = new THREE.Group();
    const bg = createCurvedBackdrop(loadTex("assets/layers/retail-bg.jpg"), mudNormalTex, { width: 19.2, height: 10.8, z: -5.6 });
    const counter = createCutoutPlane(loadTex("assets/layers/retail-counter.png"), mudNormalTex, 9.6, 5.4);
    const column = createCutoutPlane(loadTex("assets/layers/retail-column.png"), mudNormalTex, 3.6, 5.6);

    // Real 3D brushed-aluminum Shopify POS Hub hardware rotating beneath the marble counter (`09-retail-mid.png`)
    const hubGroup = new THREE.Group();
    const hubAlumMat = new THREE.MeshStandardMaterial({
      color: "#e6eaef",
      metalness: 0.28,
      roughness: 0.26,
      emissive: "#8b929b",
      emissiveIntensity: 0.34,
      transparent: true,
      opacity: 1.0
    });
    const hubPortMat = new THREE.MeshBasicMaterial({ map: makePosHubPortsTexture(), transparent: true, opacity: 1.0 });
    const hubBody = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, 0.74), hubAlumMat);
    const portPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.30),
      hubPortMat
    );
    portPanel.position.z = 0.375;
    hubGroup.add(hubBody, portPanel);

    const rings = createOrbitalRings("#ffe28c", 0.16, 1.05);
    g.add(bg.mesh, counter.mesh, column.mesh, hubGroup, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("retail", {
      group: g,
      theme: "dark",
      update(p, time, mouse) {
        // Camera pans across gallery (right skate wall -> left arched Tuscan loggia, matching 08 -> 09!)
        const panX = mix(1.15, -1.05, smooth(0.0, 0.85, p));
        camera.fov = mix(28, 36, smooth(0.0, 0.45, p));
        camera.position.set(panX + (mouse.x - 0.5) * 0.45, mix(0.1, -0.15, p) + (mouse.y - 0.5) * 0.2, mix(5.8, 6.6, p));
        camera.lookAt(panX * 0.45, -0.08, -2.0);
        camera.updateProjectionMatrix();

        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;
        bg.mat.uniforms.uSketch.value = smooth(0.80, 1.0, p) * 0.42;

        // Layer 1: Closest foreground fluted stone column sweeps across camera with dramatic 3D parallax & dissolves!
        const colExit = smooth(0.58, 0.84, p);
        column.mesh.position.set(
          mix(-1.85, 2.35, smooth(0.0, 0.80, p)) + colExit * 1.45 + (mouse.x - 0.5) * 0.45,
          0.1,
          0.42
        );
        column.mat.uniforms.uTime.value = time;
        column.mat.uniforms.uVisibility.value = 1.0 - colExit;
        column.mat.uniforms.uSketch.value = smooth(0.54, 0.80, p) * 0.7;

        // Layer 2: Travertine marble counter slides horizontally & drops down independently on exit
        const ctrOut = smooth(0.64, 0.90, p);
        counter.mesh.position.set(
          mix(1.3, -0.6, smooth(0.0, 0.74, p)) + (mouse.x - 0.5) * 0.28,
          -1.45 - ctrOut * 1.95,
          -0.78 + ctrOut * 0.6
        );
        counter.mat.uniforms.uTime.value = time;
        counter.mat.uniforms.uVisibility.value = 1.0 - smooth(0.68, 0.92, p);
        counter.mat.uniforms.uSketch.value = smooth(0.66, 0.88, p) * 0.6;

        // Layer 3: Real 3D aluminum POS Hub emerges, spins in 3D, and fades smoothly out beneath counter
        const hubIn = easeOutCubic(smooth(0.14, 0.32, p));
        const hubOut = smooth(0.60, 0.82, p);
        const hubAlpha = hubIn * (1.0 - hubOut);
        hubGroup.visible = hubAlpha > 0.01;
        hubGroup.position.set(
          mix(0.4, -0.35, smooth(0.15, 0.72, p)) + (mouse.x - 0.5) * 0.35,
          mix(-2.4, -1.22, hubIn) - hubOut * 1.35,
          mix(0.6, 0.15, hubIn) - hubOut * 1.15
        );
        hubGroup.rotation.set(0.25 + p * 1.2, -1.1 + p * 7.2 + time * 0.25, -0.15 * Math.sin(p * Math.PI));
        hubGroup.scale.setScalar(0.75 + 0.25 * hubIn);
        hubAlumMat.opacity = hubAlpha;
        hubPortMat.opacity = hubAlpha;

        rings.rotation.z = p * 0.45 + time * 0.02;
        return { overlayPos: -1.0, darken: 0.0 };
      }
    });
  }

  // =========================================================================
  // 5. MARKETING (3+ INDEPENDENT LAYERS matching 10-marketing-entry!)
  // Pastoral valley & lake BG | Tall roadside skate billboard right | Dark foreground hills + shepherd & sheep bottom!
  // =========================================================================
  {
    const g = new THREE.Group();
    const bg = createCurvedBackdrop(loadTex("assets/layers/marketing-bg.jpg"), mudNormalTex, { width: 18.4, height: 10.35, z: -5.6 });
    const billboard = createCutoutPlane(loadTex("assets/layers/marketing-billboard.png"), mudNormalTex, 3.6, 4.8);
    const fgHills = createCutoutPlane(loadTex("assets/layers/marketing-fg.png"), mudNormalTex, 10.6, 5.96);
    const rings = createOrbitalRings("#f7f7ee", 0.15, 1.0);
    g.add(bg.mesh, billboard.mesh, fgHills.mesh, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("marketing", {
      group: g,
      theme: "dark",
      update(p, time, mouse) {
        camera.fov = mix(30, 35, p);
        camera.position.set(mix(0.15, -0.15, p) + (mouse.x - 0.5) * 0.45, mix(0.28, -0.35, p) + (mouse.y - 0.5) * 0.2, mix(5.4, 6.75, p));
        camera.lookAt(0, -0.05, -2.0);
        camera.updateProjectionMatrix();

        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;
        bg.mat.uniforms.uSketch.value = smooth(0.76, 1.0, p) * 0.45;

        // Layer 1: Roadside skate billboard stands on right, shifts & dissolves via uVisibility mid-chapter!
        const bbOut = smooth(0.44, 0.74, p);
        billboard.mesh.position.set(
          1.95 + bbOut * 1.15 + (mouse.x - 0.5) * 0.3,
          -0.28 - bbOut * 0.65,
          -0.65 + bbOut * 0.7
        );
        billboard.mat.uniforms.uTime.value = time;
        billboard.mat.uniforms.uVisibility.value = 1.0 - bbOut;
        billboard.mat.uniforms.uSketch.value = smooth(0.42, 0.70, p) * 0.8;

        // Layer 2: Closest foreground silhouette hills + shepherd & sheep DROP DOWNWARD FIRST!
        const fgOut = smooth(0.24, 0.54, p);
        fgHills.mesh.position.set(
          (mouse.x - 0.5) * 0.44,
          -1.08 - fgOut * 2.5,
          0.36
        );
        fgHills.mat.uniforms.uTime.value = time;
        fgHills.mat.uniforms.uVisibility.value = 1.0 - smooth(0.34, 0.58, p);

        rings.rotation.z = p * 0.5 + time * 0.02;
        const darken = smooth(0.38, 0.6, p) * (1.0 - smooth(0.80, 0.94, p)) * 0.52;
        return { overlayPos: -1.0, darken };
      }
    });
  }

  // =========================================================================
  // 6. CHECKOUT (4 INDEPENDENT LAYERS matching 11-checkout-entry -> exit-checkout-1 -> exit-checkout-2!)
  // Misty blue mountains BG | Woman in hot-pink beanie & card (EXITS DOWNWARD FIRST!) | Left botanical foliage | Blue butterflies!
  // =========================================================================
  {
    const g = new THREE.Group();
    const bg = createCurvedBackdrop(loadTex("assets/layers/checkout-bg.jpg"), mudNormalTex, { width: 18.2, height: 10.24, z: -5.6 });
    const woman = createCutoutPlane(loadTex("assets/layers/checkout-woman.png"), mudNormalTex, 6.2, 4.65);
    const foliage = createCutoutPlane(loadTex("assets/layers/checkout-foliage.png"), mudNormalTex, 3.8, 5.1);

    // 3 fluttering iridescent Morpho blue butterflies with painted veined wings
    const wingTex = makeButterflyWingTexture();
    const butterflies = [];
    for (let i = 0; i < 3; i++) {
      const bf = new THREE.Group();
      const wMat = new THREE.MeshBasicMaterial({
        map: wingTex,
        transparent: true,
        opacity: 1.0,
        alphaTest: 0.03,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const rGeo = new THREE.PlaneGeometry(0.18, 0.18);
      rGeo.translate(0.09, 0, 0);
      const lGeo = new THREE.PlaneGeometry(0.18, 0.18);
      lGeo.scale(-1, 1, 1);
      lGeo.translate(-0.09, 0, 0);
      const lW = new THREE.Mesh(lGeo, wMat);
      const rW = new THREE.Mesh(rGeo, wMat);
      const bodyMat = new THREE.MeshBasicMaterial({ color: "#121826", transparent: true, opacity: 1.0 });
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.008, 0.06, 4, 8),
        bodyMat
      );
      bf.add(lW, rW, body);
      bf.rotation.x = -0.35;
      g.add(bf);
      butterflies.push({ group: bf, lW, rW, wMat, bodyMat, phase: i * 2.1 });
    }

    const rings = createOrbitalRings("#f7f7ee", 0.14, 1.0);
    g.add(bg.mesh, woman.mesh, foliage.mesh, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("checkout", {
      group: g,
      theme: "dark",
      subjects: [woman],
      update(p, time, mouse) {
        camera.fov = mix(30, 35, p);
        camera.position.set(mix(-0.2, 0.1, p) + (mouse.x - 0.5) * 0.45, mix(0.2, -0.05, p) + (mouse.y - 0.5) * 0.2, mix(5.5, 6.6, p));
        camera.lookAt(0, 0.05, -2.0);
        camera.updateProjectionMatrix();

        // Layer 0: Misty blue mountain landscape stays calm & visible behind cards (`exit-checkout-1`)!
        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;
        bg.mat.uniforms.uSketch.value = smooth(0.76, 1.0, p) * 0.42;

        // Layer 1: Woman in pink beanie DROPS COMPLETELY DOWNWARD OUT OF FRAME when cards enter (`exit-checkout-1`)!
        const wExit = smooth(0.24, 0.54, p);
        woman.mesh.position.set(
          0.18 + (mouse.x - 0.5) * 0.24,
          -0.38 - wExit * 3.85,
          -1.0 + wExit * 0.5
        );
        woman.mat.uniforms.uTime.value = time;
        woman.mat.uniforms.uVisibility.value = 1.0 - smooth(0.38, 0.58, p);

        // Layer 2: Left botanical foliage stays framing the left edge LONGER and etches into silverpoint (`exit-checkout-2`)!
        const fOut = smooth(0.64, 0.92, p);
        foliage.mesh.position.set(
          -3.15 - fOut * 0.95 + (mouse.x - 0.5) * 0.42,
          0.42 - fOut * 0.35,
          0.35
        );
        foliage.mat.uniforms.uTime.value = time;
        foliage.mat.uniforms.uSketch.value = smooth(0.60, 0.88, p);
        foliage.mat.uniforms.uVisibility.value = 1.0 - smooth(0.76, 0.94, p);

        // Layer 3: Butterflies flutter across the open mountain sky & dissolve upward cleanly before Operations!
        const bfOut = smooth(0.52, 0.80, p);
        const bfOffsets = [
          { x0: -2.05, x1: 1.85, y: 0.72 },
          { x0: -0.95, x1: 2.35, y: -0.18 },
          { x0: 1.55, x1: -1.45, y: 0.88 }
        ];
        for (let i = 0; i < butterflies.length; i++) {
          const b = butterflies[i];
          const o = bfOffsets[i];
          const flap = Math.sin(time * 14 + b.phase) * 0.75;
          b.lW.rotation.y = flap;
          b.rW.rotation.y = -flap;
          b.group.visible = bfOut < 0.99;
          b.wMat.opacity = 1.0 - bfOut;
          b.bodyMat.opacity = 1.0 - bfOut;
          b.group.scale.setScalar(1.0 - bfOut * 0.35);
          b.group.position.set(
            mix(o.x0, o.x1, p) + Math.sin(time * 1.1 + b.phase) * 0.22,
            o.y + bfOut * 1.4 + Math.cos(time * 1.6 + b.phase) * 0.14,
            -0.35 + i * 0.2
          );
        }

        rings.rotation.z = p * 0.45 + time * 0.02;
        return { overlayPos: -1.0, darken: 0.0 };
      }
    });
  }

  // =========================================================================
  // =========================================================================
  // 4. MEMORY — MAAS (Pure 3D Geodesic Particle Constellation + 8 Orbiting MaaS Particle Clouds!)
  // =========================================================================
  {
    const g = new THREE.Group();
    const bg = createCurvedBackdrop(renBgMemory, mudNormalTex, { width: 18.2, height: 10.24, z: -5.6, isLight: true });
    bindOil(bg.mat, dayBgMemory, classicBgSidekick, renBgMemory);
    modeTintedBgs.push(bg);

    // Pure particle geodesic sphere + 8 satellite MaaS particle clouds (ZERO solid CGI meshes!)
    const MCOUNT = 3200;
    const mPos = new Float32Array(MCOUNT * 3);
    const mSize = new Float32Array(MCOUNT);
    for (let i = 0; i < MCOUNT; i++) {
      const s1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const s2 = Math.abs(Math.sin(i * 78.233 + 1.3) * 29831.12) % 1;
      const s3 = Math.abs(Math.sin(i * 39.421 + 7.1) * 19283.71) % 1;
      if (i < MCOUNT * 0.62) {
        const phi = Math.acos(2 * s1 - 1);
        const theta = s2 * Math.PI * 2;
        const r = 1.18 + (s3 - 0.5) * 0.06;
        mPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        mPos[i * 3 + 1] = r * Math.cos(phi);
        mPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        mSize[i] = 2.8 + s3 * 3.4;
      } else {
        const c = i % 8;
        const a = (c / 8) * Math.PI * 2;
        const cx = Math.cos(a) * 2.25;
        const cy = Math.sin(a * 1.5 + c) * 0.85;
        const cz = Math.sin(a) * 1.55;
        const phi = Math.acos(2 * s1 - 1);
        const theta = s2 * Math.PI * 2;
        const sr = 0.22 * Math.cbrt(s3);
        mPos[i * 3] = cx + sr * Math.sin(phi) * Math.cos(theta);
        mPos[i * 3 + 1] = cy + sr * Math.cos(phi);
        mPos[i * 3 + 2] = cz + sr * Math.sin(phi) * Math.sin(theta);
        mSize[i] = 3.2 + s3 * 4.2;
      }
    }
    const maasGeo = new THREE.BufferGeometry();
    maasGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
    maasGeo.setAttribute("aSize", new THREE.BufferAttribute(mSize, 1));
    const maasMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color("#2855c8") },
        uOpacity: { value: 0.86 },
        uPixelRatio: { value: Math.min(devicePixelRatio || 1, 2) }
      },
      vertexShader: `
        attribute float aSize;
        uniform float uPixelRatio;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uPixelRatio * clamp(6.4 / max(-mv.z, 1.5), 0.5, 2.2);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(uColor, smoothstep(0.5, 0.12, d) * uOpacity);
        }
      `
    });
    const maasCloud = new THREE.Points(maasGeo, maasMat);
    const maasRing = createParticleRingField([1.65, 2.28], 160, "#8a8370");
    const globeGroup = new THREE.Group();
    globeGroup.add(maasCloud, maasRing);

    modeCallbacks.push(pal => {
      maasMat.uniforms.uColor.value.copy(pal.node);
      maasRing.material.uniforms.uColor.value.copy(pal.ring);
    });

    // Invisible silhouette cutout proxy so Context -> Memory crossfade uses the exact MaaS constellation SDF!
    const maasSilCanvas = document.createElement("canvas");
    maasSilCanvas.width = 256;
    maasSilCanvas.height = 256;
    const mCtx = maasSilCanvas.getContext("2d");
    mCtx.fillStyle = "#ffffff";
    mCtx.beginPath();
    mCtx.arc(128, 128, 66, 0, Math.PI * 2);
    mCtx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.25;
      mCtx.beginPath();
      mCtx.arc(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 84, 18 + (i % 3) * 5, 0, Math.PI * 2);
      mCtx.fill();
    }
    const maasSilTex = new THREE.CanvasTexture(maasSilCanvas);
    maasSilTex.userData = { sdf: buildAlphaSdfTexture(maasSilCanvas), sdfListeners: [] };
    const maasSil = createCutoutPlane(maasSilTex, mudNormalTex, 4.8, 4.8, { isLight: true });
    maasSil.mat.uniforms.uOpacity.value = 0.0;

    const rings = createOrbitalRings("#6d6b61", 0.18, 1.05);
    modeOrbitalGroups.push(rings);
    g.add(bg.mesh, globeGroup, maasSil.mesh, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("memory", {
      group: g,
      theme: "light",
      subjects: [maasSil],
      update(p, time, mouse) {
        camera.fov = mix(27, 34, p);
        camera.position.set(mix(0.15, -0.05, p) + (mouse.x - 0.5) * 0.42, mix(0.28, -0.18, p) + (mouse.y - 0.5) * 0.2, mix(5.3, 6.75, p));
        camera.lookAt(0, -0.04, -2.0);
        camera.updateProjectionMatrix();

        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;

        const gOut = smooth(0.58, 0.86, p);
        globeGroup.position.set(
          1.15 + (mouse.x - 0.5) * 0.36,
          -0.04 + gOut * 1.45,
          0.08 + gOut * 0.85
        );
        maasSil.mesh.position.copy(globeGroup.position);
        maasCloud.rotation.y = time * 0.24 + p * 2.8;
        maasCloud.rotation.x = 0.20 + Math.sin(time * 0.3) * 0.08;
        maasRing.rotation.y = -time * 0.18 - p * 1.9;
        maasMat.uniforms.uOpacity.value = 0.86 * (1.0 - gOut);
        maasRing.material.uniforms.uOpacity.value = 0.72 * (1.0 - gOut);

        rings.rotation.z = p * 0.55 + time * 0.025;
        return { overlayPos: -1.0, darken: 0.0 };
      }
    });
  }

  // =========================================================================
  // 8. SHOP APP (3 INDEPENDENT LAYERS matching 13-shopapp-entry!)
  // Nocturnal starry mountain BG | Rider in violet cap & smartphone | White Renaissance horse head closest-right!
  // =========================================================================
  {
    const g = new THREE.Group();
    const bg = createCurvedBackdrop(loadTex("assets/scenes/scene-night-peak.jpg"), mudNormalTex, { width: 18.2, height: 10.24, z: -5.6 });
    const rider = createCutoutPlane(loadTex("assets/layers/shopapp-rider.png"), mudNormalTex, 4.1, 5.4);
    const horse = createCutoutPlane(loadTex("assets/layers/shopapp-horse.png"), mudNormalTex, 4.5, 3.4);
    const rings = createOrbitalRings("#c9b6ff", 0.16, 1.0);
    g.add(bg.mesh, rider.mesh, horse.mesh, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("shop-app", {
      group: g,
      theme: "dark",
      subjects: [rider, horse],
      update(p, time, mouse) {
        camera.fov = mix(29, 35, p);
        camera.position.set((mouse.x - 0.5) * 0.45, mix(0.24, -0.1, p) + (mouse.y - 0.5) * 0.2, mix(5.5, 6.7, p));
        camera.lookAt(0, 0, -2.0);
        camera.updateProjectionMatrix();

        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;
        bg.mat.uniforms.uSketch.value = smooth(0.76, 1.0, p) * 0.42;

        // Layer 1: White horse head at closest right foreground sweeps outward-right & EXITS FIRST!
        const hOut = smooth(0.30, 0.62, p);
        horse.mesh.position.set(
          2.18 + hOut * 2.6 + (mouse.x - 0.5) * 0.4,
          -0.95 - hOut * 1.15,
          0.25 + hOut * 0.65
        );
        horse.mesh.rotation.z = -0.04 - hOut * 0.14;
        horse.mat.uniforms.uTime.value = time;
        horse.mat.uniforms.uVisibility.value = 1.0 - smooth(0.42, 0.66, p);

        // Layer 2: Rider in violet cap glides downward-left & dissolves AFTER the horse!
        const rOut = smooth(0.48, 0.80, p);
        rider.mesh.position.set(
          -0.38 - rOut * 1.35 + (mouse.x - 0.5) * 0.24,
          -0.42 - rOut * 2.1,
          -1.0 + rOut * 0.45
        );
        rider.mat.uniforms.uTime.value = time;
        rider.mat.uniforms.uVisibility.value = 1.0 - smooth(0.56, 0.84, p);
        rider.mat.uniforms.uSketch.value = smooth(0.52, 0.78, p) * 0.85;

        rings.rotation.z = -p * 0.45 + time * 0.02;
        return { overlayPos: -1.0, darken: 0.0 };
      }
    });
  }

  // =========================================================================
  // 5. TEAM — BAY AREA NEOLAB (Sunlit Impressionist California Garden Atelier / Colonnade Oil!)
  // =========================================================================
  {
    const g = new THREE.Group();
    const bgDay = loadTex("assets/thinkdo-oil-light/oil-light-team-bg.jpg");
    const bgRen = loadTex("assets/thinkdo-ren-bright/ren-bright-team-bg.jpg");
    const bg = createCurvedBackdrop(bgRen, mudNormalTex, { width: 18.2, height: 10.24, z: -5.6, isLight: true });
    bindOil(bg.mat, bgDay, classicBgTeam, bgRen);
    modeTintedBgs.push(bg);
    const teamParticles = createParticleRingField([1.45, 2.1], 140, "#8a8370");
    modeCallbacks.push(pal => { teamParticles.material.uniforms.uColor.value.copy(pal.ring); });
    const teamSilCanvas = document.createElement("canvas");
    teamSilCanvas.width = 256;
    teamSilCanvas.height = 256;
    const tCtx = teamSilCanvas.getContext("2d");
    tCtx.fillStyle = "#ffffff";
    // Three Renaissance scholar silhouettes standing together on the right colonnade
    for (const [cx, cy, rw, rh, hr] of [[86, 152, 26, 56, 16], [132, 142, 30, 64, 18], [176, 154, 26, 54, 16]]) {
      tCtx.beginPath();
      tCtx.arc(cx, cy - rh - hr * 0.6, hr, 0, Math.PI * 2);
      tCtx.fill();
      tCtx.beginPath();
      tCtx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
      tCtx.fill();
    }
    const teamSilTex = new THREE.CanvasTexture(teamSilCanvas);
    teamSilTex.userData = { sdf: buildAlphaSdfTexture(teamSilCanvas), sdfListeners: [] };
    const teamSil = createCutoutPlane(teamSilTex, mudNormalTex, 5.2, 4.6, { isLight: true });
    teamSil.mat.uniforms.uOpacity.value = 0.0;

    const rings = createOrbitalRings("#6d6b61", 0.16, 1.0);
    modeOrbitalGroups.push(rings);
    g.add(bg.mesh, teamParticles, teamSil.mesh, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("team", {
      group: g,
      theme: "light",
      subjects: [teamSil],
      update(p, time, mouse) {
        camera.fov = mix(30, 35, p);
        camera.position.set(mix(-0.25, 0.05, p) + (mouse.x - 0.5) * 0.45, mix(0.28, -0.15, p) + (mouse.y - 0.5) * 0.2, mix(5.5, 6.75, p));
        camera.lookAt(0, -0.05, -2.0);
        camera.updateProjectionMatrix();

        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;

        const cOut = smooth(0.38, 0.72, p);
        teamParticles.position.set(1.6 + (mouse.x - 0.5) * 0.28, 0.2 - cOut * 1.4, -0.65);
        teamSil.mesh.position.set(1.38 + (mouse.x - 0.5) * 0.24, -0.12 - cOut * 1.2, -0.95);
        teamParticles.rotation.set(time * 0.14, time * 0.22 + p * 1.2, 0);
        teamParticles.material.uniforms.uOpacity.value = 0.65 * (1.0 - cOut);

        rings.rotation.z = p * 0.4 + time * 0.02;
        return { overlayPos: -1.0, darken: 0.0 };
      }
    });
  }

  // =========================================================================
  // 10. FINANCE (4 INDEPENDENT LAYERS matching 15-finance-entry -> exit-finance-1!)
  // Dark moonlit storm sky BG | Rose-gold gown woman raising smartphone (SINKS DOWNWARD!) |
  // Left & Right silhouetted laurel trees (STAY FRAMING!) | 3D tumbling gold coins arc!
  // =========================================================================
  {
    const g = new THREE.Group();
    const bg = createCurvedBackdrop(loadTex("assets/layers/finance-bg.jpg"), mudNormalTex, { width: 18.2, height: 10.24, z: -5.6 });
    const woman = createCutoutPlane(loadTex("assets/layers/finance-woman.png"), mudNormalTex, 6.4, 4.8);
    const trees = createCutoutPlane(loadTex("assets/layers/finance-trees.png"), mudNormalTex, 10.6, 5.96);
    trees.mat.uniforms.uTint.value.set("#e6d8b4");

    // 9 real 3D metallic gold coins tumbling in a celestial arc (`15-finance-entry` & `exit-finance-1`)!
    const coinTex = makeGoldCoinTexture();
    const coinGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.036, 32);
    const coinRimMat = new THREE.MeshStandardMaterial({
      color: "#f4cf6a",
      metalness: 0.35,
      roughness: 0.25,
      emissive: "#a8761c",
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 1.0
    });
    const coinFaceMat = new THREE.MeshStandardMaterial({
      map: coinTex,
      metalness: 0.28,
      roughness: 0.28,
      emissive: "#b58424",
      emissiveMap: coinTex,
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 1.0
    });
    const coinMaterials = [coinRimMat, coinFaceMat, coinFaceMat];
    const coins = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(coinGeo, coinMaterials);
      g.add(m);
      coins.push({ mesh: m, idx: i });
    }

    const rings = createOrbitalRings("#ffe28c", 0.16, 1.0);
    g.add(bg.mesh, woman.mesh, trees.mesh, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("finance", {
      group: g,
      theme: "dark",
      subjects: [woman],
      update(p, time, mouse) {
        camera.fov = mix(30, 35, p);
        camera.position.set(mix(-0.1, 0.05, p) + (mouse.x - 0.5) * 0.45, mix(0.28, -0.1, p) + (mouse.y - 0.5) * 0.2, mix(5.4, 6.75, p));
        camera.lookAt(0, 0.05, -2.0);
        camera.updateProjectionMatrix();

        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;

        // Layer 1: Woman in rose-gold gown SINKS DOWNWARD leaving only her raised hand & coins (`exit-finance-1`)!
        const wExit = smooth(0.24, 0.58, p);
        woman.mesh.position.set(
          (mouse.x - 0.5) * 0.22,
          -0.68 - wExit * 2.85,
          -1.1 + wExit * 0.4
        );
        woman.mat.uniforms.uTime.value = time;
        woman.mat.uniforms.uVisibility.value = 1.0 - smooth(0.50, 0.76, p);

        // Layer 2: Flanking laurel trees STAY at left & right margins at closest depth (+0.32), parting & dissolving on exit!
        const tOut = smooth(0.64, 0.92, p);
        trees.mesh.position.set(
          (mouse.x - 0.5) * 0.42,
          -0.15 - tOut * 0.5,
          0.32
        );
        trees.mesh.scale.set(1 + tOut * 0.35, 1 + tOut * 0.1, 1);
        trees.mat.uniforms.uTime.value = time;
        trees.mat.uniforms.uVisibility.value = 1.0 - smooth(0.72, 0.94, p);
        trees.mat.uniforms.uSketch.value = smooth(0.68, 0.92, p) * 0.65;

        // Layer 3: Tumbling 3D gold coins arc across upper sky, float upward & fade smoothly out!
        const coinOut = smooth(0.58, 0.84, p);
        coinRimMat.opacity = 1.0 - coinOut;
        coinFaceMat.opacity = 1.0 - coinOut;
        for (const c of coins) {
          const t = (c.idx / 8) - 0.5;
          const arcX = t * 3.1 + Math.sin(time * 0.8 + c.idx) * 0.08;
          const arcY = 1.15 - t * t * 1.45 + p * 0.95 + coinOut * 0.9 + Math.cos(time * 1.1 + c.idx) * 0.1;
          c.mesh.visible = coinOut < 0.99;
          c.mesh.position.set(arcX + (mouse.x - 0.5) * 0.3, arcY, -0.25 + (c.idx % 3) * 0.18);
          c.mesh.rotation.set(time * 1.3 + c.idx, time * 1.9 + c.idx * 0.7, c.idx * 0.5);
          c.mesh.scale.setScalar(1.0 - coinOut * 0.45);
        }

        rings.rotation.z = p * 0.5 + time * 0.025;
        return { overlayPos: -1.0, darken: 0.0 };
      }
    });
  }

  // =========================================================================
  // 6. BENCHMARKS & EVALS (Cezanne Impasto Oil Astrolabe & Cobalt Polyhedron / Classic Oil!)
  // =========================================================================
  {
    const g = new THREE.Group();
    const bg = createCurvedBackdrop(renBgBench, mudNormalTex, { width: 18.2, height: 10.24, z: -5.6, isLight: true });
    const subDay = loadTex("assets/thinkdo-oil-light/oil-light-bench.png");
    const subCls = loadTex("assets/thinkdo/thinkdo-bench-subject.png");
    const subRen = loadTex("assets/thinkdo-ren-bright/ren-bright-bench.png");
    const cheetah = createCutoutPlane(subRen, mudNormalTex, 5.2, 2.93, { isLight: true });
    bindOil(bg.mat, dayBgBench, classicBgShipping, renBgBench);
    bindOil(cheetah.mat, subDay, subCls, subRen);
    modeTintedBgs.push(bg);
    const rings = createOrbitalRings("#6d6b61", 0.16, 1.0);
    modeOrbitalGroups.push(rings);
    g.add(bg.mesh, cheetah.mesh, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("benchmarks", {
      group: g,
      theme: "light",
      subjects: [cheetah],
      update(p, time, mouse) {
        camera.fov = mix(30, 35, p);
        camera.position.set(mix(-0.28, 0.08, p) + (mouse.x - 0.5) * 0.45, mix(0.24, -0.18, p) + (mouse.y - 0.5) * 0.2, mix(5.4, 6.75, p));
        camera.lookAt(0, -0.05, -2.0);
        camera.updateProjectionMatrix();

        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;

        const chOut = smooth(0.18, 0.38, p);
        cheetah.mesh.position.set(
          1.48 + chOut * 0.95 + (mouse.x - 0.5) * 0.22,
          -0.16 - chOut * 1.2,
          -1.05 + chOut * 0.55
        );
        cheetah.mat.uniforms.uTime.value = time;
        cheetah.mat.uniforms.uVisibility.value = 1.0 - chOut;
        cheetah.mat.uniforms.uSketch.value = smooth(0.16, 0.36, p) * 0.55;

        rings.rotation.z = p * 0.45 + time * 0.02;
        return { overlayPos: -1.0, darken: 0.0 };
      }
    });
  }

  // =========================================================================
  // 12. DEVELOPER (3 INDEPENDENT LAYERS, LIGHT THEME matching 17-developer-entry -> exit-dev-1!)
  // Warm Da Vinci cream parchment BG | Sepia silverpoint portrait with headphones | Floating sepia blueprint schematics!
  // Portrait glides downward & dissolves gently leaving clean cream parchment for the catalog!
  // =========================================================================
  {
    const g = new THREE.Group();
    const pubBgTex = loadTex("assets/thinkdo-ren-bright/ren-bright-pub-bg.jpg");
    const bg = createCurvedBackdrop(pubBgTex, mudNormalTex, { width: 18.2, height: 10.24, z: -5.6, isLight: true });
    modeTintedBgs.push(bg);
    const portrait = createCutoutPlane(loadTex("assets/thinkdo-ren-bright/ren-bright-pub-subject.png"), mudNormalTex, 4.6, 3.45, { isLight: true });
    const sketches = createCutoutPlane(daVinciSketchTex, mudNormalTex, 3.6, 3.6, { isLight: true });
    const rings = createOrbitalRings("#292919", 0.13, 1.05);
    modeOrbitalGroups.push(rings);
    g.add(bg.mesh, portrait.mesh, sketches.mesh, rings);
    g.visible = false;
    scene.add(g);

    chapters.set("publications", {
      group: g,
      theme: "light",
      subjects: [portrait],
      update(p, time, mouse) {
        camera.fov = mix(30, 34, p);
        camera.position.set((mouse.x - 0.5) * 0.36, mix(0.18, -0.12, p) + (mouse.y - 0.5) * 0.16, mix(5.8, 6.8, p));
        camera.lookAt(0, 0, -2.0);
        camera.updateProjectionMatrix();

        bg.mat.uniforms.uTime.value = time;
        bg.mat.uniforms.uVisibility.value = 1.0;

        // Layer 1: Sepia developer portrait ALREADY framed at p=0, then glides downward & dissolves off-stage (`exit-dev-1`)!
        const pOut = smooth(0.16, 0.38, p);
        portrait.mesh.position.set(
          1.52 + pOut * 1.1 + (mouse.x - 0.5) * 0.2,
          -0.18 - pOut * 2.8,
          -1.08
        );
        portrait.mat.uniforms.uTime.value = time;
        portrait.mat.uniforms.uVisibility.value = 1.0 - pOut;

        // Layer 2: Floating Da Vinci sepia blueprint schematics visible above pointing finger, dissolve before catalog!
        const sOut = smooth(0.14, 0.34, p);
        sketches.mesh.position.set(
          -1.05 + (mouse.x - 0.5) * 0.34,
          0.92 + p * 1.1 + Math.sin(time * 0.7) * 0.08,
          0.25
        );
        sketches.mesh.rotation.z = time * 0.04 + p * 0.35;
        sketches.mat.uniforms.uTime.value = time;
        sketches.mat.uniforms.uVisibility.value = 1.0 - sOut;

        // Gently fade orbital rings behind the long Developer catalog so parchment reads cleanly
        const ringAlpha = 0.13 * (1.0 - smooth(0.22, 0.42, p));
        rings.rotation.z = p * 0.4 + time * 0.015;
        for (const child of rings.children) child.material.opacity = ringAlpha;
        return { overlayPos: -1.0, darken: 0.0 };
      }
    });
  }

  const particles = createBokehParticles();
  scene.add(particles);

  const rtOpts = { depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const targetA = new THREE.WebGLRenderTarget(2, 2, rtOpts);
  const targetB = new THREE.WebGLRenderTarget(2, 2, rtOpts);
  const targetMask = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // =========================================================================
  // AUTHENTIC SHOPIFY WINTER '26 POST-COMPOSITE PASS:
  // Silhouette-tracking chalk/star CrossFade (driven by `tMask` subject SDFs!) + `Overlay` + `uDarken`!
  // =========================================================================
  const composite = new THREE.ShaderMaterial({
    uniforms: {
      tCurrent: { value: targetA.texture },
      tNext: { value: targetB.texture },
      tMask: { value: targetMask.texture },
      tMudNormal: { value: mudNormalTex },
      tNoise: { value: noiseTex },
      uProgress: { value: 0 },
      uAspect: { value: 1.6 },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uIsHero: { value: 1.0 },
      uHasMask: { value: 0.0 },
      uNextIsLight: { value: 1.0 },
      uDarken: { value: 0.0 },
      uOverlayPos: { value: -1.0 },
      uOverlayColor: { value: new THREE.Color("#eae6dc") },
      uPaperBg: { value: new THREE.Color("#f3f0e8") },
      uDissolveCol: { value: new THREE.Color("#2c2b24") },
      uDarkMode: { value: 0.0 },
      uIntro: { value: 1.0 }
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tCurrent;
      uniform sampler2D tNext;
      uniform sampler2D tMask;
      uniform sampler2D tMudNormal;
      uniform sampler2D tNoise;
      uniform float uProgress;
      uniform float uAspect;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uIsHero;
      uniform float uHasMask;
      uniform float uNextIsLight;
      uniform float uDarken;
      uniform float uOverlayPos;
      uniform vec3 uOverlayColor;
      uniform vec3 uPaperBg;
      uniform vec3 uDissolveCol;
      uniform float uDarkMode;
      uniform float uIntro;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float sampleNoise(vec2 uv) {
        return texture2D(tNoise, uv).r * 2.0 - 1.0;
      }

      float luma(vec3 c) {
        return dot(c, vec3(0.299, 0.587, 0.114));
      }

      float sampleMaskRing(vec2 uv, float r) {
        vec2 rx = vec2(r / max(uAspect, 1.0), r);
        float s = 0.0;
        s += texture2D(tMask, clamp(uv + vec2( rx.x,  0.0),  0.0, 1.0)).r;
        s += texture2D(tMask, clamp(uv + vec2(-rx.x,  0.0),  0.0, 1.0)).r;
        s += texture2D(tMask, clamp(uv + vec2( 0.0,  rx.y),  0.0, 1.0)).r;
        s += texture2D(tMask, clamp(uv + vec2( 0.0, -rx.y),  0.0, 1.0)).r;
        s += texture2D(tMask, clamp(uv + vec2( rx.x,  rx.y) * 0.707, 0.0, 1.0)).r;
        s += texture2D(tMask, clamp(uv + vec2(-rx.x,  rx.y) * 0.707, 0.0, 1.0)).r;
        s += texture2D(tMask, clamp(uv + vec2( rx.x, -rx.y) * 0.707, 0.0, 1.0)).r;
        s += texture2D(tMask, clamp(uv + vec2(-rx.x, -rx.y) * 0.707, 0.0, 1.0)).r;
        return s * 0.125;
      }

      void main() {
        vec2 uv = vUv;
        bool isHero = uIsHero > 0.5;
        bool hasMask = uHasMask > 0.5;
        float progress = uProgress;

        vec2 sceneCenter = vec2(0.5, 0.49);
        vec2 currentUV = uv;
        vec2 nextUV = uv;
        if (isHero && uProgress > 0.001) {
          currentUV = (uv - sceneCenter) * (1.0 - smoothstep(0.15, 1.0, uProgress) * 0.06) + sceneCenter;
        }

        vec4 current = texture2D(tCurrent, clamp(currentUV, 0.0, 1.0));
        vec4 next = texture2D(tNext, clamp(nextUV, 0.0, 1.0));

        // Authentic fwidth hardware-derivative silverpoint edge detection (from Background.js uI)
        vec3 currentEdges = vec3(0.0);
        vec3 nextEdges = vec3(0.0);
        if ((uProgress > 0.01 && uProgress < 0.99) || uDarken > 0.001) {
          float curLuma = luma(current.rgb);
          currentEdges = vec3(clamp(fwidth(curLuma) * mix(5.0, 11.0, progress), 0.0, 1.0));
          float nxtLuma = luma(next.rgb);
          nextEdges = vec3(clamp(fwidth(nxtLuma) * mix(5.0, 11.0, 1.0 - progress), 0.0, 1.0));
        }

        vec3 mudNormal = texture2D(tMudNormal, uv * 2.0).rgb;
        float mudOffset = (mudNormal.r - 0.5) * 0.22;

        vec2 aspectUv = vec2(uv.x * uAspect, uv.y) + vec2(0.0, uTime * 0.018);
        float currentNoise = sampleNoise(aspectUv * 0.30 - uTime * 0.005);

        vec4 outCol = current;

        if (uProgress > 0.001) {
          float threshold;
          float pEff = smoothstep(0.0, 0.98, progress) * 1.12 - 0.06;
          float silhouetteFocus = 0.0;

          if (hasMask) {
            // TRUE FULL-SCREEN SILHOUETTE-TRACKING DISSOLVE CONTOUR:
            // Crisp contour & stippled particles right on the subject silhouette; wide, seamless painterly cloud blend across the background!
            vec4 m0 = texture2D(tMask, uv);
            float r1 = sampleMaskRing(uv, 0.014);
            float r2 = sampleMaskRing(uv, 0.032);
            float aura = clamp(m0.r * 0.72 + r1 * 0.18 + r2 * 0.10, 0.0, 1.0);

            silhouetteFocus = clamp(max(m0.b, smoothstep(0.34, 0.82, aura)), 0.0, 1.0);

            float outerContour = smoothstep(0.08, 1.0, aura) * 0.64;
            float silField = mix(outerContour, 0.64 + m0.g * 0.36, m0.b);

            float jitterAmp = mix(0.18, 0.035, silhouetteFocus);
            float organicJitter = (currentNoise - 0.5) * jitterAmp + mudOffset * mix(0.22, 0.05, silhouetteFocus);
            threshold = clamp((1.0 - silField) * 0.88 + 0.06 + organicJitter, 0.02, 0.98);
          } else {
            // Non-figure architectural/landscape chapters use soft organic wave
            float ease = mix(progress * progress * (3.0 - 2.0 * progress), progress, 0.25);
            threshold = clamp(mix(uv.y, 1.0 - uv.x, 0.35) * 0.76 + 0.12 + (currentNoise - 0.5) * 0.20 + mudOffset * 0.25, 0.02, 0.98);
            pEff = ease * 1.12 - 0.06;
          }

          float edge = pEff - threshold;
          float aa = mix(0.24, 0.038, silhouetteFocus);
          float blendFactor = smoothstep(-aa, aa, edge);

          // Preserve natural oil colors in light modes (zero washed-out half-screen split!); Classic Oil uses chiaroscuro silverpoint
          vec3 lightSketch = mix(current.rgb, uPaperBg, 0.08) + uDissolveCol * clamp(currentEdges.r * 0.18, 0.0, 0.18) * silhouetteFocus;
          vec3 darkSketch = current.rgb * (isHero ? 0.65 : 0.14) + currentEdges * (isHero ? 0.55 : 0.72);
          vec3 curTarget = mix(lightSketch, darkSketch, uDarkMode);
          vec4 curMixed = mix(current, vec4(curTarget, 1.0), smoothstep(0.0, 0.45, progress));
          vec3 nxtLight = mix(next.rgb, uPaperBg, 0.05) + uDissolveCol * clamp(nextEdges.r * 0.14, 0.0, 0.14) * silhouetteFocus;
          vec3 nxtDark = nextEdges * 0.55 + next.rgb * 0.55;
          vec4 nxtMixed = mix(next, vec4(mix(nxtLight, nxtDark, uDarkMode), 1.0), smoothstep(0.45, 0.94, 1.0 - progress));
          outCol = mix(curMixed, nxtMixed, blendFactor);

          // Fine dappled ink / golden-chalk stipple contour confined strictly to the subject silhouette & close aura!
          float fadeActive = smoothstep(0.0, 0.06, uProgress) * smoothstep(1.0, 0.88, uProgress);
          float particleMask = hasMask ? smoothstep(0.14, 0.58, silhouetteFocus) : 0.40;
          float bandWidth = mix(0.06, 0.125, silhouetteFocus);
          float band = smoothstep(bandWidth, 0.0, abs(edge)) * fadeActive * particleMask;
          if (band > 0.005) {
            vec2 fleckCell = floor(vec2(gl_FragCoord.x * 0.42, gl_FragCoord.y * 0.88));
            float f1 = hash21(fleckCell);
            float f2 = hash21(floor(gl_FragCoord.xy * 0.82));
            float f3 = hash21(floor(vec2(gl_FragCoord.x * 0.26, gl_FragCoord.y * 0.65)) + 7.1);
            float star = hash21(floor(gl_FragCoord.xy * 0.40) + 31.7);

            float d = band * band;
            float stipple = clamp(
              step(1.0 - d * 1.05, f1) * 0.75 +
              step(1.0 - d * 0.62, f2) * 0.50 +
              step(1.0 - d * 0.40, f3) * 0.45,
              0.0, 1.0
            );
            float pearlPin = step(1.0 - d * 0.22, star);

            vec3 edgeInk = mix(uDissolveCol, vec3(0.99, 0.98, 0.94), pearlPin * 0.65);
            outCol.rgb = mix(outCol.rgb, edgeInk, clamp(stipple * band * 0.84, 0.0, 0.84));
            outCol.rgb = mix(outCol.rgb, vec3(1.0, 0.99, 0.95), pearlPin * band * (uDarkMode > 0.5 ? 0.95 : 0.65));
          }
        }

        if (uDarken > 0.001 && uDarkMode > 0.5) {
          outCol = mix(outCol, vec4(vec3(0.025 * uDarken) + currentEdges * 0.14, 1.0), uDarken);
        }

        // Cold-load radial sunlit paper reveal
        if (uIntro < 0.999) {
          float dist = length((uv - vec2(0.5)) * vec2(uAspect, 1.0)) * 0.72;
          float introMask = 1.0 - smoothstep(uIntro * 1.32 - 0.1, uIntro * 1.32 + 0.08, dist + currentNoise * 0.18);
          outCol.rgb = mix(uPaperBg, outCol.rgb, clamp(introMask, 0.0, 1.0));
        }

        // Authentic Torn Paper Overlay (Thesis & Context)
        if (abs(uOverlayPos) < 0.999) {
          float oMud = (texture2D(tMudNormal, uv * 2.0).r - 0.5) * mix(0.3, 0.55, 0.5 + 0.5 * sin(uTime - uv.x * 10.0)) * 0.12;
          float oNoise = sampleNoise(aspectUv * 0.38 - uTime * 0.006);
          float oThresh = mix(uv.y, uv.x, smoothstep(0.6, -0.4, abs(uv.x - 0.4)) * 0.18);
          oThresh = (oThresh * 2.0 - 1.0) / 1.15 + oNoise * 0.12 + oMud;
          oThresh = oThresh * 0.5 + 0.5;

          float oProg;
          float oThreshFinal = oThresh;
          if (uOverlayPos <= 0.0) {
            oProg = uOverlayPos + 1.0;
          } else {
            oProg = 1.0 - uOverlayPos;
            oThreshFinal = 1.0 - oThresh;
          }

          float oEdge = oProg - oThreshFinal;
          float oAA = max(fwidth(oEdge) * 6.0, 0.005);
          float oAlpha = smoothstep(-oAA, oAA, oEdge);
          float oRim = smoothstep(0.018, 0.0, abs(oEdge)) * smoothstep(0.0, 0.05, oProg) * smoothstep(1.0, 0.95, oProg);

          vec3 paperCol = uOverlayColor + vec3(0.010) * oNoise;
          paperCol = mix(paperCol, vec3(1.0, 1.0, 0.99), oRim * 0.92);
          outCol.rgb = mix(outCol.rgb, paperCol, oAlpha);
          outCol.rgb = mix(outCol.rgb, vec3(1.0), oRim * 0.30);
        }

        gl_FragColor = vec4(outCol.rgb, 1.0);
      }
    `
  });
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), composite));

  const sections = ORDER.map(id => document.getElementById(id === "hero" ? "top" : id)).filter(Boolean);
  sections.forEach(el => { el.dataset.sectionId = el.id === "top" ? "hero" : el.id; });

  const mouse = new THREE.Vector2(0.5, 0.5);
  const mouseTarget = new THREE.Vector2(0.5, 0.5);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const introStart = performance.now() + 80;
  let introProgress = reduce || window.scrollY > 100 ? 1 : 0;

  const state = { chapter: "hero", nextChapter: null, crossfade: 0, overlayPos: -1, position: 0, ctx: canvas.dataset.ctx, theme: "light", mode: activeMode, chaptersLayered: 8 };
  window.__stage = state;

  function applyStageMode(mode) {
    if (!MODE_PALETTES[mode]) return;
    activeMode = mode;
    state.mode = mode;
    const pal = MODE_PALETTES[mode];
    const isClassic = mode === "classic-oil";
    composite.uniforms.uOverlayColor.value.copy(pal.overlay);
    composite.uniforms.uPaperBg.value.copy(pal.paper);
    composite.uniforms.uDissolveCol.value.copy(pal.dissolve);
    composite.uniforms.uDarkMode.value = isClassic ? 1.0 : 0.0;
    for (const bg of modeTintedBgs) bg.mat.uniforms.uTint.value.copy(pal.bgTint);
    for (const rg of modeOrbitalGroups) {
      for (const line of rg.children) if (line.material) line.material.color.copy(pal.ring);
    }
    for (const b of oilBindings) {
      const tex = pickTexForMode(b, mode);
      const isBg = b.mat.uniforms.uIsBg && b.mat.uniforms.uIsBg.value > 0.5;
      b.mat.uniforms.uMap.value = tex;
      b.mat.uniforms.uIsLight.value = isClassic ? 0.0 : 1.0;
      if (!isBg && tex && tex.userData && tex.userData.sdf) {
        b.mat.uniforms.uSdf.value = tex.userData.sdf;
        b.mat.uniforms.uHasSdf.value = 1.0;
      } else {
        b.mat.uniforms.uHasSdf.value = 0.0;
      }
    }
    for (const [key, ch] of chapters) {
      ch.theme = (isClassic && key !== "publications") ? "dark" : "light";
    }
    for (const fn of modeCallbacks) fn(pal);
  }
  window.__setStageMode = applyStageMode;
  applyStageMode(activeMode);

  function resize() {
    const w = root.clientWidth || innerWidth;
    const h = root.clientHeight || innerHeight;
    const dpr = Math.max(1, Math.min(devicePixelRatio || 1, 2));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    targetA.setSize(Math.round(w * dpr), Math.round(h * dpr));
    targetB.setSize(Math.round(w * dpr), Math.round(h * dpr));
    targetMask.setSize(Math.max(2, Math.round(w * 0.35)), Math.max(2, Math.round(h * 0.35)));
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    composite.uniforms.uAspect.value = w / Math.max(h, 1);
    particles.material.uniforms.uPixelRatio.value = dpr;
    particleEngine.resize(w, h, dpr);
  }
  resize();
  addEventListener("resize", resize);
  addEventListener("pointermove", event => {
    mouseTarget.set(event.clientX / innerWidth, 1 - event.clientY / innerHeight);
  });

  function measure() {
    const vh = innerHeight;
    const scrollY = window.scrollY;
    return sections.map(el => {
      const id = el.dataset.sectionId;
      const top = el.getBoundingClientRect().top + scrollY;
      const height = el.getBoundingClientRect().height;
      const early = EARLY.has(id) ? 0.2 : 0;
      return { id, el, top, height, early, ...progressOf(scrollY, top, height, vh, early) };
    });
  }

  const CLEAR_DARK = new THREE.Color("#07080a");
  const CLEAR_LIGHT = new THREE.Color("#eae9df");
  const CLEAR_BLACK = new THREE.Color("#000000");
  const GOLD = new THREE.Color("#ffe28c");
  const SEPIA = new THREE.Color("#5c5240");

  function renderChapter(id, p, time, target, entryContour = 0.0) {
    for (const [key, ch] of chapters) ch.group.visible = key === id;
    const ch = chapters.get(id);
    const pal = MODE_PALETTES[activeMode];
    particles.visible = true;
    particles.material.uniforms.uTime.value = reduce ? 0 : time;
    particles.material.uniforms.uColor.value.copy(pal.particle);
    particles.material.uniforms.uOpacity.value = 0.24;
    particles.material.blending = THREE.NormalBlending;

    const fx = ch.update(p, time, mouse, introProgress) || { overlayPos: -1.0, darken: 0.0 };
    if (ch.subjects) {
      for (const s of ch.subjects) {
        if (s.mat && s.mat.uniforms && s.mat.uniforms.uContour) {
          s.mat.uniforms.uContour.value = entryContour;
          s.mat.uniforms.uMaskMode.value = 0.0;
        }
      }
    }
    renderer.setRenderTarget(target);
    renderer.setClearColor(pal.clear, 1);
    renderer.render(scene, camera);
    return fx;
  }

  // Renders ONLY the chapter's subject silhouette SDFs into `targetMask` so CrossFade hugs the exact person!
  function renderChapterMask(id, target) {
    const ch = chapters.get(id);
    if (!ch || !ch.subjects || ch.subjects.length === 0) return false;
    const subjectMeshes = new Set(ch.subjects.map(s => s.mesh));
    const savedVis = [];
    const savedBlend = [];
    const savedScales = [];
    particles.visible = false;
    ch.group.traverse(obj => {
      if (obj.isMesh || obj.isLineLoop || obj.isLine || obj.isPoints) {
        savedVis.push([obj, obj.visible]);
        obj.visible = subjectMeshes.has(obj);
      }
    });
    for (const s of ch.subjects) {
      if (s.mesh) {
        savedScales.push([s.mesh, s.mesh.scale.x, s.mesh.scale.y, s.mesh.scale.z]);
        s.mesh.scale.multiplyScalar(3.5);
      }
      if (s.mat && s.mat.uniforms && s.mat.uniforms.uMaskMode) {
        savedBlend.push([s.mat, s.mat.blending, s.mat.blendEquation, s.mat.blendSrc, s.mat.blendDst, s.mat.depthWrite]);
        s.mat.uniforms.uMaskMode.value = 1.0;
        s.mat.blending = THREE.CustomBlending;
        s.mat.blendEquation = THREE.MaxEquation;
        s.mat.blendSrc = THREE.OneFactor;
        s.mat.blendDst = THREE.OneFactor;
        s.mat.depthWrite = false;
      }
    }
    renderer.setRenderTarget(target);
    renderer.setClearColor(CLEAR_BLACK, 0);
    renderer.render(scene, camera);

    for (const [mesh, sx, sy, sz] of savedScales) {
      mesh.scale.set(sx, sy, sz);
    }
    for (const [mat, b, eq, src, dst, dw] of savedBlend) {
      mat.uniforms.uMaskMode.value = 0.0;
      mat.blending = b;
      mat.blendEquation = eq;
      mat.blendSrc = src;
      mat.blendDst = dst;
      mat.depthWrite = dw;
    }
    for (const [obj, v] of savedVis) obj.visible = v;
    particles.visible = true;
    return true;
  }

  root.classList.add("is-on");
  const clock = new THREE.Clock();

  function frame() {
    requestAnimationFrame(frame);
    const time = clock.elapsedTime;
    if (!reduce && window.scrollY <= 100 && introProgress < 1) {
      const t = clamp((performance.now() - introStart) / 2000, 0, 1);
      introProgress = easeOutCubic(t);
    } else {
      introProgress = 1;
    }

    mouse.lerp(mouseTarget, 0.15);
    const rows = measure();
    const vh = innerHeight;

    // Seamless switch boundary matching crossfade = 1.0 -> ZERO pop across all 12 chapter transitions!
    const switchOffset = vh * 0.10;
    const switchY = window.scrollY + switchOffset;
    let activeIdx = 0;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].top <= switchY) activeIdx = i;
    }
    const current = rows[activeIdx];
    const next = rows[activeIdx + 1] || null;

    // CrossFade window between chapters
    let crossfade = 0;
    if (next) {
      const distToNext = next.top - window.scrollY;
      if (current.id === "hero") {
        crossfade = 1 - smooth(switchOffset, vh * 0.78, distToNext);
      } else if (current.id === "thesis" && MODE_PALETTES[activeMode].isDark) {
        // Classic Oil swaps behind Thesis's full cream parchment before it tears upward
        crossfade = 1 - smooth(vh * 0.82, vh * 1.18, distToNext);
      } else {
        // Unobstructed silhouette-tracking dissolve as the previous card exits and the next opener enters!
        crossfade = 1 - smooth(switchOffset, vh * 0.52, distToNext);
      }
    }

    // Continuous local progress starting at EXACTLY 0.000 at switchY so targetB(nextP=0) === targetA(curP=0)!
    const curOrigin = current.id === "hero" ? 0 : current.top - switchOffset;
    const curEnd = next ? (next.top - switchOffset) : (current.top + current.height);
    const curSpan = Math.max(curEnd - curOrigin, 1);
    const curP = clamp((window.scrollY - curOrigin) / curSpan, 0, 1);

    // Pure 3D Particles mode: render 15,000 GPU-morphed 3D particles directly (ZERO images/meshes!)
    if (activeMode === "particles") {
      document.documentElement.dataset.theme = "light";
      document.documentElement.dataset.railTheme = "light";
      document.body.dataset.atHero = window.scrollY < vh * 0.22 ? "true" : "false";
      particleEngine.render(current.id, next ? next.id : null, crossfade, curP, time, mouse);
      state.chapter = current.id;
      state.nextChapter = next ? next.id : null;
      state.crossfade = Number(crossfade.toFixed(3));
      state.overlayPos = -1;
      state.position = Number(curP.toFixed(3));
      state.theme = "light";
      return;
    }

    const fxA = renderChapter(current.id, curP, time, targetA, 0.0);
    let hasMask = false;
    if (next && crossfade > 0.001) {
      // Subtle silhouette sparkle pulses cleanly from 0 -> 0.18 -> 0 across crossfade (zero pop at 1.0!)
      const entryContour = Math.sin(crossfade * Math.PI) * 0.18;
      renderChapter(next.id, 0.0, time, targetB, entryContour);
      hasMask = renderChapterMask(next.id, targetMask);
      if (!hasMask) {
        // When next chapter has no cutout subject (e.g. Memory or Team), track current chapter's subject silhouette!
        renderChapter(current.id, 0.0, time, targetMask, 0.0);
        hasMask = renderChapterMask(current.id, targetMask);
      }
    } else {
      renderer.setRenderTarget(targetB);
      renderer.render(scene, camera);
    }

    // Global DOM-locked torn cream parchment overlays (used only in dark Classic Oil mode so light modes keep their painted landscapes!)
    let finalOverlay = -1.0;
    if (MODE_PALETTES[activeMode].isDark) {
      const thesisBoard = document.querySelector("#thesis .feature-board");
      const contextBoard = document.querySelector("#context .feature-board");
      const skOverlay = computeParchmentOverlay(thesisBoard, 0.85, -0.14);
      const onOverlay = computeParchmentOverlay(contextBoard, 0.88, 0.14);
      if (Math.abs(skOverlay) < 0.999) finalOverlay = skOverlay;
      else if (Math.abs(onOverlay) < 0.999) finalOverlay = onOverlay;
    }

    const curTheme = chapters.get(current.id).theme;
    const nxtTheme = next ? chapters.get(next.id).theme : curTheme;
    // Bottom-left rail & top-left header switch smoothly as the silhouette reveal reaches the margins
    const railBaseTheme = (crossfade > 0.55 && next) ? nxtTheme : curTheme;
    const headerBaseTheme = (crossfade > 0.78 && next) ? nxtTheme : curTheme;
    // Independently switch top header & bottom-left rail ink as the torn cream parchment sweeps across each zone!
    const railTheme = (railBaseTheme === "light" || (finalOverlay > -0.78 && finalOverlay < 0.20)) ? "light" : "dark";
    const headerTheme = (headerBaseTheme === "light" || (finalOverlay > -0.14 && finalOverlay < 0.72)) ? "light" : "dark";
    const theme = headerTheme;
    if (document.documentElement.dataset.theme !== theme) {
      document.documentElement.dataset.theme = theme;
    }
    if (document.documentElement.dataset.railTheme !== railTheme) {
      document.documentElement.dataset.railTheme = railTheme;
    }
    document.body.dataset.atHero = window.scrollY < vh * 0.22 ? "true" : "false";

    composite.uniforms.uTime.value = time;
    composite.uniforms.uMouse.value.copy(mouse);
    composite.uniforms.uProgress.value = crossfade;
    composite.uniforms.uIsHero.value = current.id === "hero" ? 1.0 : 0.0;
    composite.uniforms.uHasMask.value = hasMask ? 1.0 : 0.0;
    composite.uniforms.uNextIsLight.value = (next && nxtTheme === "light") ? 1.0 : 0.0;
    composite.uniforms.uDarken.value = fxA.darken * (1.0 - crossfade);
    composite.uniforms.uOverlayPos.value = finalOverlay;
    composite.uniforms.uIntro.value = introProgress;

    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCam);

    state.chapter = current.id;
    state.nextChapter = next ? next.id : null;
    state.crossfade = Number(crossfade.toFixed(3));
    state.overlayPos = Number(finalOverlay.toFixed(3));
    state.position = Number(current.position.toFixed(3));
    state.theme = theme;
  }

  requestAnimationFrame(frame);
  return state;
}
