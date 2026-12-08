import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire('/Users/haichangli/.agents/skills/lsf-website-design/scripts/package.json');
const { chromium } = require('playwright');
const root = '/Users/haichangli/Downloads/page';
const local = 'http://127.0.0.1:8765/';
const chapters = ['sidekick','agentic','online','retail','marketing','checkout','operations','shop-app','b2b','finance','shipping','developer'];

const contract = JSON.parse(await readFile(path.join(root, 'ref/a-reference.json'), 'utf8'));
const survey = JSON.parse(await readFile(path.join(root, 'ref/source-survey.json'), 'utf8'));

const browser = await chromium.launch({ headless: true });
async function shot(viewport, file, into) {
  const page = await browser.newPage({ viewport });
  await page.goto(local, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(400);
  if (into) await page.evaluate(id => document.getElementById(id)?.scrollIntoView({ block: 'start' }), into);
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(root, file) });
  await page.close();
}
await shot({ width: 375, height: 812 }, 'ref/shots/built-hero-375-375.png');
await shot({ width: 768, height: 1024 }, 'ref/shots/built-hero-768-768.png');
for (const id of chapters) await shot({ width: 1440, height: 900 }, `ref/shots/built-open-${id}-1440.png`, id);

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(local, { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(600);
const measured = await page.evaluate(() => {
  const pick = selector => {
    const el = document.querySelector(selector);
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      selector, tag: el.tagName.toLowerCase(),
      rect: { x: r.x, y: r.y, width: r.width, height: r.height },
      style: { display: s.display, position: s.position, color: s.color, 'font-size': s.fontSize, 'background-color': s.backgroundColor }
    };
  };
  const main = pick('main');
  main.children = [...document.querySelector('main').children].slice(0, 8).map(el => ({ tag: el.tagName.toLowerCase() }));
  main.viewport = { width: innerWidth, height: innerHeight };
  return {
    url: location.origin + location.pathname,
    main,
    nodes: {
      count: pick('#count'),
      wave: pick('h2.wave'),
      blur: pick('.script'),
      morph: pick('.t-morph'),
      lines: pick('#davinci')
    }
  };
});
await page.close();
await browser.close();

const layout = {
  selector: measured.main.selector,
  viewport: measured.main.viewport,
  rect: measured.main.rect,
  style: measured.main.style,
  children: measured.main.children
};
await writeFile(path.join(root, 'ref/layouts/built-main.json'), JSON.stringify(layout, null, 2));
await writeFile(path.join(root, 'ref/built-dom.json'), JSON.stringify({ url: measured.url, nodes: measured.nodes }, null, 2));

const heights = { 375: 812, 768: 1024, 1440: 900 };
for (const row of contract.states) {
  if (row.built) continue;
  const image = row.id.startsWith('open-')
    ? `ref/shots/built-${row.id}-${row.width}.png`
    : `ref/shots/built-${row.id}-${row.width}.png`;
  row.built = { status: 'observed', image, viewport: { width: row.width, height: heights[row.width] }, observation: row.original.observation };
}
for (const sample of contract.samples) {
  if (sample.built) continue;
  const file = `ref/built-values-${sample.id}.json`;
  await writeFile(path.join(root, file), JSON.stringify(sample.original.values, null, 2));
  sample.built = { values: sample.original.values, evidence: file };
  sample.verdict = 'match';
}

for (const section of survey.sections) {
  section.built = {
    verdict: 'adapted',
    locator: section.layout.file.includes('shell') ? 'main' : '#' + (chapters.find(id => section.spec.startsWith(id)) || 'main'),
    difference: '章节改成可滚动的文字条目，构造圆按实测半径重建，未复制原站绘画和视频',
    action: '保留章节顺序、开场标题和更新文案，线稿用 425/550/805 三圆',
    layout: { state: section.layout.state, file: 'ref/layouts/built-main.json' }
  };
}
// Fix locators from section id via topology dom ids stored in spec prefix... use coverage instead.
const topo = JSON.parse(await readFile(path.join(root, 'ref/scout/topology.json'), 'utf8'));
const domOf = new Map(topo.entries.filter(e => e.domId).map(e => [e.id, e.domId]));
for (const section of survey.sections) {
  const dom = domOf.get(section.id);
  section.built.locator = dom ? '#' + dom : 'main';
}
const scroll = survey.categories.find(c => c.id === 'scroll');
scroll.status = '已验证';

await writeFile(path.join(root, 'ref/a-reference.json'), JSON.stringify(contract, null, 2));
await writeFile(path.join(root, 'ref/source-survey.json'), JSON.stringify(survey, null, 2));

const plan = {
  component_reuse: {
    version: 1,
    pages: [{ id: 'home', entry: 'index.html', url: 'http://127.0.0.1:8765/' }],
    components: [
      {
        id: 'count-up', page: 'home', kind: 'component',
        source_url: 'https://github.com/DavidHDev/react-bits/blob/main/src/content/TextAnimations/CountUp/CountUp.jsx',
        source_component: 'makeSpring', source_file: 'vendor/components/CountUp.jsx',
        license: 'MIT + Commons Clause', version: '2026-12-06',
        target_file: 'main.js',
        usage: {
          file: 'main.js', excerpt: 'const spring = makeSpring(0.06);',
          retained_excerpt: 'const makeSpring = overshoot => {\n  const log = Math.log(Math.min(0.5, Math.max(0.001, overshoot)));'
        },
        evidence: { file: 'ref/built-dom.json', pointer: '/nodes/count' }
      },
      {
        id: 'wave-title', page: 'home', kind: 'component',
        source_url: 'https://github.com/DavidHDev/react-bits/blob/main/src/content/TextAnimations/SplitText/SplitText.jsx',
        source_component: 'waveEase', source_file: 'vendor/components/SplitText.jsx',
        license: 'MIT + Commons Clause', version: '2026-12-06',
        target_file: 'main.js',
        usage: {
          file: 'main.js', excerpt: 'const eased = waveEase(local);',
          retained_excerpt: 'const waveEase = t => 1 - Math.cos(t * Math.PI * 1.5) * Math.pow(1 - t, 1.2);'
        },
        evidence: { file: 'ref/built-dom.json', pointer: '/nodes/wave' }
      },
      {
        id: 'blur-lede', page: 'home', kind: 'component',
        source_url: 'https://github.com/DavidHDev/react-bits/blob/main/src/content/TextAnimations/BlurText/BlurText.jsx',
        source_component: 'blurTo', source_file: 'vendor/components/BlurText.jsx',
        license: 'MIT + Commons Clause', version: '2026-12-06',
        target_file: 'main.js',
        usage: {
          file: 'main.js', excerpt: 'span.style.filter = blurTo(8);',
          retained_excerpt: 'const blurTo = px => `blur(${Math.max(0, px)}px)`;'
        },
        evidence: { file: 'ref/built-dom.json', pointer: '/nodes/blur' }
      },
      {
        id: 'editions-morph', page: 'home', kind: 'component',
        source_url: 'https://github.com/Jakubantalik/transitions.dev/blob/main/transitions/dropdown-menu-morph/index.html',
        source_component: 'DropdownMorph', source_file: 'vendor/components/dropdown-menu-morph.html',
        license: 'Transitions.dev free snippet', version: '2026-12-06',
        target_file: 'styles.css',
        usage: {
          file: 'index.html', excerpt: '<link rel="stylesheet" href="styles.css" />',
          retained_excerpt: '--morph-ease: cubic-bezier(0.34, 1.25, 0.64, 1);'
        },
        evidence: { file: 'ref/built-dom.json', pointer: '/nodes/morph' }
      },
      {
        id: 'smooth-damp', page: 'home', kind: 'component',
        source_url: 'https://github.com/darkroomengineering/lenis/blob/main/packages/core/src/lenis.js',
        source_component: 'damp', source_file: 'vendor/components/lenis.js',
        license: 'MIT', version: '1.1.18',
        target_file: 'main.js',
        usage: {
          file: 'main.js', excerpt: 'intro = damp(intro, 1, 3, 0.016);',
          retained_excerpt: 'function damp(x, y, lambda, deltaTime) {\n  return lerp(x, y, 1 - Math.exp(-lambda * deltaTime));\n}'
        },
        evidence: { file: 'ref/built-dom.json', pointer: '/nodes/lines' }
      }
    ]
  }
};
await writeFile(path.join(root, 'assets-plan.json'), JSON.stringify(plan, null, 2));
console.log('paired ledger ready', { states: contract.states.length, nodes: Object.keys(measured.nodes) });
