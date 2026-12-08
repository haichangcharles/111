import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire('/Users/haichangli/.agents/skills/lsf-website-design/scripts/package.json');
const { chromium } = require('playwright');

const outDir = '/Users/haichangli/Downloads/page/ref/frames';
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await page.goto('https://www.shopify.com/editions/winter2026', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(2500);
for (const sel of ['#onetrust-accept-btn-handler', 'button:has-text("Accept")']) {
  const el = page.locator(sel).first();
  if (await el.isVisible().catch(() => false)) {
    await el.click({ timeout: 2000 }).catch(() => {});
  }
}

const structure = await page.evaluate(() => {
  const styleOf = (el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id || null,
      text: (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 180),
      y: Math.round(r.top + scrollY),
      x: Math.round(r.left),
      w: Math.round(r.width),
      h: Math.round(r.height),
      color: s.color,
      background: s.backgroundColor,
      fontFamily: s.fontFamily,
      fontSize: s.fontSize,
      fontWeight: s.fontWeight,
      letterSpacing: s.letterSpacing,
      lineHeight: s.lineHeight,
      textTransform: s.textTransform,
    };
  };
  const headings = [...document.querySelectorAll('h1,h2,h3,h4')].map(styleOf);
  const nav = [...document.querySelectorAll('header a, header button, aside a, footer a')].slice(0, 80).map((el) => ({
    text: (el.innerText || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 80),
    href: el.getAttribute('href'),
    y: Math.round(el.getBoundingClientRect().top + scrollY),
  }));
  const sections = [...document.querySelectorAll('main section, main [id], aside')].slice(0, 120).map((el) => ({
    tag: el.tagName.toLowerCase(),
    id: el.id || null,
    cls: String(el.className).slice(0, 120),
    y: Math.round(el.getBoundingClientRect().top + scrollY),
    h: Math.round(el.getBoundingClientRect().height),
    text: (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 100),
  }));
  const body = getComputedStyle(document.body);
  const canvases = [...document.querySelectorAll('canvas')].map((c) => ({
    w: c.width, h: c.height, type: c.__lsfType || null, id: c.id || null,
  }));
  return {
    title: document.title,
    scrollHeight: document.documentElement.scrollHeight,
    body: { bg: body.backgroundColor, color: body.color, font: body.fontFamily },
    counts: {
      canvas: document.querySelectorAll('canvas').length,
      video: document.querySelectorAll('video').length,
      svg: document.querySelectorAll('svg').length,
      img: document.querySelectorAll('img').length,
      iframe: document.querySelectorAll('iframe').length,
    },
    canvases,
    headings,
    nav,
    sections,
  };
});

await writeFile('/Users/haichangli/Downloads/page/ref/structure.json', JSON.stringify(structure, null, 2));

const targets = [];
const seen = new Set();
for (const h of structure.headings) {
  if (!['h1', 'h2'].includes(h.tag)) continue;
  const key = h.text.slice(0, 60);
  if (!key || seen.has(key)) continue;
  seen.add(key);
  targets.push(h);
}
const shots = [];
for (let i = 0; i < Math.min(targets.length, 24); i++) {
  const h = targets[i];
  await page.evaluate((y) => scrollTo({ top: Math.max(0, y - 80), behavior: 'instant' }), h.y);
  await page.waitForTimeout(700);
  const name = String(i).padStart(2, '0') + '.png';
  await page.screenshot({ path: path.join(outDir, name), timeout: 15000 });
  shots.push({ file: name, text: h.text, y: h.y, tag: h.tag });
}
await writeFile('/Users/haichangli/Downloads/page/ref/frames/index.json', JSON.stringify(shots, null, 2));
console.log(JSON.stringify({
  scrollHeight: structure.scrollHeight,
  counts: structure.counts,
  headingCount: structure.headings.length,
  h2: structure.headings.filter((h) => h.tag === 'h2').map((h) => h.text),
  shots: shots.length,
}, null, 2));
await browser.close();
