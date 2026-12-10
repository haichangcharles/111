import Lenis from "./scripts/lenis.js?v=thinkdo15";
import { startStage } from "./src/stage/stage.js?v=thinkdo18";

// lenis.js damp — smooth the construction intro with the same exponential blend.
function lerp(x, y, t) {
  return (1 - t) * x + t * y;
}
function damp(x, y, lambda, deltaTime) {
  return lerp(x, y, 1 - Math.exp(-lambda * deltaTime));
}

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// CountUp.jsx — makeSpring / expo, retained for the measured "150+" figure.
const makeSpring = overshoot => {
  const log = Math.log(Math.min(0.5, Math.max(0.001, overshoot)));
  const zeta = -log / Math.sqrt(Math.PI * Math.PI + log * log);
  const damped = Math.PI / 0.52;
  const natural = damped / Math.sqrt(1 - zeta * zeta);
  const raw = t =>
    1 - Math.exp(-zeta * natural * t) * (Math.cos(damped * t) + ((zeta * natural) / damped) * Math.sin(damped * t));
  const residual = 1 - raw(1);
  return t => (t >= 1 ? 1 : raw(t) + residual * t * t * t);
};
const expo = t => (t >= 1 ? 1 : (1 - Math.pow(2, -10 * t)) / (1 - Math.pow(2, -10)));
const spring = makeSpring(0.06);

// SplitText.jsx wave effect: y of 0.45em, waveEase.
const waveEase = t => 1 - Math.cos(t * Math.PI * 1.5) * Math.pow(1 - t, 1.2);

// BlurText.jsx: blurTo and the soft keyframe opacity.
const blurTo = px => `blur(${Math.max(0, px)}px)`;
const CSS_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

const stageRoot = document.getElementById("stage-root");
if (stageRoot) startStage(stageRoot);

const lenis = reduce ? null : new Lenis({ duration: 1, smoothWheel: true, wheelMultiplier: 1, orientation: "vertical", syncTouch: false });
if (lenis) {
  const loop = time => {
    lenis.raf(time);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

const canvas = document.getElementById("lines");
const ctx = canvas.getContext("2d");
let pointer = 0.5;
let intro = reduce ? 1 : 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
addEventListener("resize", resize);

function lineRgb() {
  const mode = document.documentElement.dataset.mode || "modern-ren";
  if (mode === "classic-oil") return "246,243,236";
  if (mode === "particles") return "36,91,255";
  if (mode === "modern-ren") return "168,128,54";
  return "44,43,36";
}

function strokeCircle(x, y, r, alpha) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(${lineRgb()},${(alpha * 0.42).toFixed(3)})`;
  ctx.stroke();
}

function drawLines(now) {
  const w = innerWidth;
  const h = innerHeight;
  const t = reduce ? 1 : Math.min(1, intro);
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.55 + pointer * 0.15;
  const shift = (scrollY / 900) * 40;
  const cx = w * (0.62 + Math.sin(scrollY / 1800) * 0.08);
  const cy = h * (0.48 + Math.cos(scrollY / 2200) * 0.06) - shift * 0.15;
  ctx.save();
  ctx.setLineDash([8, 10]);
  ctx.lineDashOffset = reduce ? 0 : -now / 40;
  strokeCircle(cx, cy, Math.min(w, h) * 0.22 * t, 0.45);
  strokeCircle(cx, cy, Math.min(w, h) * 0.46 * t, 0.28);
  strokeCircle(w * 0.2, h * 0.72, 180 * t, 0.22);
  ctx.restore();
  ctx.beginPath();
  ctx.strokeStyle = `rgba(${lineRgb()},0.11)`;
  const x0 = w * 0.18;
  const y0 = h * 0.22;
  const rw = w * 0.46 * t;
  const rh = rw / 1.618;
  ctx.strokeRect(x0, y0, rw, rh);
  ctx.beginPath();
  ctx.moveTo(x0, 0);
  ctx.lineTo(x0, h);
  ctx.moveTo(0, y0 + rh);
  ctx.lineTo(w, y0 + rh);
  ctx.moveTo(cx - 220, cy);
  ctx.lineTo(cx + 220, cy);
  ctx.moveTo(cx, cy - 220);
  ctx.lineTo(cx, cy + 220);
  ctx.stroke();
  if (!reduce && intro < 1) intro = damp(intro, 1, 3, 0.016);
  requestAnimationFrame(drawLines);
}
requestAnimationFrame(drawLines);
addEventListener("pointermove", event => {
  pointer = event.clientX / innerWidth;
});

function splitWave(el) {
  const text = el.textContent;
  el.setAttribute("aria-label", text.trim());
  el.textContent = "";
  [...text].forEach(ch => {
    const span = document.createElement("span");
    span.textContent = ch === " " ? "\u00a0" : ch;
    span.style.display = "inline-block";
    span.style.opacity = reduce ? "1" : "0";
    span.style.transform = reduce ? "none" : "translateY(0.45em)";
    el.appendChild(span);
  });
}

function playWave(el) {
  if (el.dataset.played === "1" || reduce) return;
  el.dataset.played = "1";
  const spans = [...el.children];
  const start = performance.now();
  const dur = 620;
  const step = now => {
    const p = (now - start) / dur;
    spans.forEach((span, i) => {
      const local = Math.min(1, Math.max(0, p * 1.4 - (i / Math.max(1, spans.length)) * 0.45));
      const eased = waveEase(local);
      span.style.opacity = String(eased);
      span.style.transform = `translateY(${(1 - eased) * 0.45}em)`;
    });
    if (p < 1.35) requestAnimationFrame(step);
    else spans.forEach(s => { s.style.opacity = "1"; s.style.transform = "none"; });
  };
  requestAnimationFrame(step);
}

function prepareBlur(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = "";
  words.forEach((word, i) => {
    const span = document.createElement("span");
    span.className = "blur-word";
    if (i === 0 && word.length > 0) {
      const cap = document.createElement("span");
      cap.className = "drop-cap";
      cap.textContent = word[0];
      span.append(cap, document.createTextNode(word.slice(1) + (i < words.length - 1 ? "\u00a0" : "")));
    } else {
      span.textContent = word + (i < words.length - 1 ? "\u00a0" : "");
    }
    span.style.display = "inline-block";
    span.style.willChange = "transform, filter, opacity";
    if (!reduce) {
      span.style.filter = blurTo(8);
      span.style.opacity = "0.32";
      span.style.transform = "translateY(12px) scale(1.04)";
      span.style.transition = `filter 700ms ${CSS_EASE} ${i * 40}ms, opacity 700ms ${CSS_EASE} ${i * 40}ms, transform 700ms ${CSS_EASE} ${i * 40}ms`;
    }
    el.appendChild(span);
  });
}

function playBlur(el) {
  if (el.dataset.played === "1" || reduce) return;
  el.dataset.played = "1";
  el.querySelectorAll(".blur-word").forEach(span => {
    span.style.filter = blurTo(0);
    span.style.opacity = "1";
    span.style.transform = "none";
  });
}

function playCount(el) {
  if (el.dataset.played === "1") return;
  el.dataset.played = "1";
  const target = Number(el.dataset.count || 150);
  if (reduce) {
    el.textContent = String(target);
    return;
  }
  const start = performance.now();
  const dur = 1500;
  const step = now => {
    const t = Math.min(1, (now - start) / dur);
    const eased = t < 0.72 ? expo(t / 0.72) * 0.86 : spring(t);
    el.textContent = String(Math.round(Math.min(1, eased) * target));
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = String(target);
  };
  requestAnimationFrame(step);
}

document.querySelectorAll(".wave").forEach(splitWave);
document.querySelectorAll(".blur-target").forEach(prepareBlur);

const seen = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    if (el.classList.contains("wave")) playWave(el);
    if (el.classList.contains("blur-target")) playBlur(el);
    if (el.id === "count") playCount(el);
  });
}, { threshold: 0.2 });
document.querySelectorAll(".wave, .blur-target, #count").forEach(el => seen.observe(el));

const chapters = [...document.querySelectorAll(".chapter")];
const links = [...document.querySelectorAll(".rail-nav a")];
function markChapter() {
  const y = (lenis ? scrollY : window.scrollY) + innerHeight * 0.45;
  let current = chapters[0];
  for (const section of chapters) {
    if (section.offsetTop <= y) current = section;
  }
  if (current) document.documentElement.dataset.chapter = current.id;
  links.forEach(link => {
    const on = link.getAttribute("href") === "#" + current.id;
    link.closest("li")?.classList.toggle("is-active", on);
    if (on) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
}
addEventListener("scroll", markChapter, { passive: true });
markChapter();

const editions = document.getElementById("editions");
const editionsBtn = editions.querySelector(".t-morph-plus");
function setEditions(open) {
  editions.dataset.open = open ? "true" : "false";
  editionsBtn.setAttribute("aria-expanded", open ? "true" : "false");
}
editionsBtn.addEventListener("click", () => setEditions(editions.dataset.open !== "true"));
document.addEventListener("click", event => {
  if (!editions.contains(event.target)) setEditions(false);
});

const rail = document.getElementById("rail");
const menuBtn = document.querySelector(".menu-open");
menuBtn.addEventListener("click", () => {
  const open = rail.dataset.open !== "true";
  rail.dataset.open = open ? "true" : "false";
  menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
});
rail.addEventListener("click", event => {
  if (event.target.closest("a")) {
    rail.dataset.open = "false";
    menuBtn.setAttribute("aria-expanded", "false");
  }
});

const dialog = document.getElementById("search-dialog");
const input = document.getElementById("search-input");
const results = document.getElementById("search-results");
const catalog = [...document.querySelectorAll("main h2, main h3, .kicker, .script, .lede")].map(node => ({
  text: node.textContent.replace(/\s+/g, " ").trim(),
  href: "#" + (node.closest("section")?.id || "top")
}));

function renderSearch(query) {
  const q = query.trim().toLowerCase();
  const hits = catalog.filter(item => !q || item.text.toLowerCase().includes(q)).slice(0, 12);
  results.replaceChildren();
  if (!hits.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "No matching updates";
    results.append(li);
    return;
  }
  for (const hit of hits) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = hit.href;
    a.textContent = hit.text;
    a.addEventListener("click", () => dialog.close());
    li.append(a);
    results.append(li);
  }
}

document.querySelector(".search-open").addEventListener("click", () => {
  dialog.showModal();
  renderSearch("");
  input.value = "";
  input.focus();
  lenis?.stop();
});
dialog.addEventListener("close", () => lenis?.start());
input.addEventListener("input", () => renderSearch(input.value));
addEventListener("keydown", event => {
  if (event.key === "/" && document.activeElement !== input) {
    event.preventDefault();
    document.querySelector(".search-open").click();
  }
  if (event.key === "Escape") setEditions(false);
});

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener("click", event => {
    const id = anchor.getAttribute("href").slice(1);
    const target = document.getElementById(id);
    if (!target || !lenis) return;
    event.preventDefault();
    lenis.scrollTo(target, { offset: -8 });
  });
});

// Top-right visual switcher: exactly Modern Ren (default), Daylight Oil, Particles.
const MODES = new Set(["modern-ren", "daylight-oil", "particles"]);
const modeSwitch = document.getElementById("mode-switch");
function applyMode(nextMode, persist = true) {
  const mode = MODES.has(nextMode) ? nextMode : "modern-ren";
  const isDark = mode === "classic-oil";
  document.documentElement.dataset.mode = mode;
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  document.documentElement.dataset.railTheme = isDark ? "dark" : "light";
  if (modeSwitch) {
    modeSwitch.querySelectorAll("button[data-mode]").forEach(btn => {
      const on = btn.dataset.mode === mode;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.classList.toggle("is-active", on);
    });
  }
  if (typeof window.__setStageMode === "function") window.__setStageMode(mode);
  if (persist) {
    try { localStorage.setItem("thinkdo-mode-v2", mode); } catch {}
  }
}
const savedMode = (() => {
  try { return localStorage.getItem("thinkdo-mode-v2"); } catch { return null; }
})();
const initialMode = MODES.has(savedMode) ? savedMode : "modern-ren";
applyMode(initialMode, savedMode != null && savedMode !== initialMode);
if (modeSwitch) {
  modeSwitch.addEventListener("click", event => {
    const btn = event.target.closest("button[data-mode]");
    if (btn) applyMode(btn.dataset.mode);
  });
}
