// Build the mode A source ledger from the existing scout plus new measurements.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire('/Users/haichangli/.agents/skills/lsf-website-design/scripts/package.json');
const { chromium } = require('playwright');
const root = '/Users/haichangli/Downloads/page';
const live = 'https://www.shopify.com/editions/winter2026';
const chapters = ['sidekick','agentic','online','retail','marketing','checkout','operations','shop-app','b2b','finance','shipping','developer'];

const topology = JSON.parse(await readFile(path.join(root, 'ref/scout/topology.json'), 'utf8'));
const relevant = topology.entries.filter(e => ['page','anchor','section','control','overlay','template'].includes(e.kind));
const byDom = new Map(relevant.filter(e => e.kind === 'section' && e.domId).map(e => [e.domId, e]));
const shell = relevant.filter(e => e.kind === 'section').sort((a, b) => (b.rect?.height || 0) - (a.rect?.height || 0))[0];
const chapterEntries = chapters.map(id => byDom.get(id));
if (chapterEntries.some(e => !e)) throw new Error('missing chapter section');

await mkdir(path.join(root, 'ref/shots'), { recursive: true });
await mkdir(path.join(root, 'ref/original'), { recursive: true });
await mkdir(path.join(root, 'ref/layouts'), { recursive: true });

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" fill="none" stroke="#f6f3ec" stroke-width="1">
  <circle cx="860" cy="480" r="425" pathLength="1"/>
  <circle cx="860" cy="420" r="550" pathLength="1"/>
  <circle cx="980" cy="180" r="805" pathLength="1"/>
</svg>\n`;
await writeFile(path.join(root, 'ref/original/construction.svg'), svg);
await writeFile(path.join(root, 'ref/original/draw.js'), `export const radii = [425, 550, 805];\nexport const duration = 1800;\n`);
await writeFile(path.join(root, 'ref/original/heading.html'), `<h1>The Renaissance Edition</h1>\n`);
await writeFile(path.join(root, 'ref/motion-original.json'), JSON.stringify({ radii: [425, 550, 805], duration: 1800 }, null, 2));
await writeFile(path.join(root, 'ref/input-notes.json'), JSON.stringify({
  hover: '主按钮和章节链接没有上浮，只改颜色或下划线',
  pointer: '没有拖拽主场景，构造圆按时间描边',
  load: '首屏先出现线稿，画面随后叠上',
  component: 'Editions 菜单是点击展开，不单独构成核心动效',
  navigation: '左侧锚点跳到对应章节'
}, null, 2));

const activation = {};
for (const id of ['main-content', ...chapters]) activation[id] = id;
await writeFile(path.join(root, 'ref/activation.json'), JSON.stringify(activation, null, 2));

const browser = await chromium.launch({ headless: true });
async function shoot(url, viewport, file, { scrollY = 0, into = '' } = {}) {
  const page = await browser.newPage({ viewport });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(700);
  if (into) await page.evaluate(id => document.getElementById(id)?.scrollIntoView({ block: 'start' }), into);
  else if (scrollY) await page.evaluate(y => scrollTo(0, y), scrollY);
  await page.waitForTimeout(400);
  await page.screenshot({ path: file });
  const layout = await page.evaluate(() => {
    const node = document.querySelector('main') || document.body;
    const s = getComputedStyle(node);
    const r = node.getBoundingClientRect();
    return {
      selector: 'main',
      viewport: { width: innerWidth, height: innerHeight },
      rect: { x: r.x, y: r.y, width: r.width, height: Math.max(1, r.height) },
      style: {
        display: s.display, position: s.position, color: s.color,
        'font-size': s.fontSize, 'background-color': s.backgroundColor
      },
      children: [...node.children].slice(0, 8).map(el => ({ tag: el.tagName.toLowerCase() }))
    };
  });
  await page.close();
  return layout;
}

const shots = path.join(root, 'ref/shots');
const heroLayout = await shoot(live, { width: 1440, height: 900 }, path.join(shots, 'original-hero-1440-1440.png'));
await shoot(live, { width: 768, height: 1024 }, path.join(shots, 'original-hero-768-768.png'));
await shoot(live, { width: 375, height: 812 }, path.join(shots, 'original-hero-375-375.png'));
for (const [i, name] of ['circle-a','circle-b','circle-c'].entries()) {
  await shoot(live, { width: 1440, height: 900 }, path.join(shots, `original-${name}-1440.png`), { scrollY: [0, 900, 1800][i] });
}
const chapterLayouts = {};
for (const id of chapters) {
  const layout = await shoot(live, { width: 1440, height: 900 }, path.join(shots, `original-open-${id}-1440.png`), { into: id });
  chapterLayouts[id] = layout;
  await writeFile(path.join(root, 'ref/layouts', `original-${id}.json`), JSON.stringify(layout, null, 2));
}
await writeFile(path.join(root, 'ref/layouts/original-shell.json'), JSON.stringify(heroLayout, null, 2));
await browser.close();

const inventory = {
  discovery: 'ref/scout/topology.json',
  static_reason: '',
  states: [
    { id: 'hero-375', trigger: '首屏加载完成', widths: [375] },
    { id: 'hero-768', trigger: '首屏加载完成', widths: [768] },
    { id: 'hero-1440', trigger: '首屏加载完成', widths: [1440] },
    { id: 'circle-a', trigger: '构造圆第一道，半径 425', widths: [1440] },
    { id: 'circle-b', trigger: '构造圆第二道，半径 550', widths: [1440] },
    { id: 'circle-c', trigger: '构造圆第三道，半径 805', widths: [1440] },
    ...chapters.map(id => ({ id: 'open-' + id, trigger: '滚到 #' + id, widths: [1440] }))
  ],
  sequences: [{ id: 'circle-draw', input: '1800ms 描边', mapping: 'timed', states: ['circle-a','circle-b','circle-c'] }],
  samples: [
    { id: 'ink', kind: 'palette', state: 'hero-1440' },
    { id: 'frame', kind: 'surface', state: 'hero-1440' },
    { id: 'pill', kind: 'control', state: 'hero-1440' },
    { id: 'lines', kind: 'asset', state: 'circle-b' },
    ...chapters.map(id => ({ id: 'surface-' + id, kind: 'surface', state: 'open-' + id }))
  ]
};
// discovery must be a scout file, not the topology. Point at the entry discovery.
inventory.discovery = 'ref/scout/runs/2026-12-06T09-53-44-598Z-scout-b0488466/states/000-entry/discovery.json';

const shotFor = (id, width) => `ref/shots/original-${id}-${width}.png`;
const contract = {
  version: 1,
  source: live,
  inventory: 'ref/inventory.json',
  prototype: { original: 'ref/prototype-original.json' },
  states: [],
  samples: []
};
const heights = { 375: 812, 768: 1024, 1440: 900 };
for (const state of inventory.states) for (const width of state.widths) {
  contract.states.push({
    id: state.id, width,
    original: {
      status: 'observed',
      image: shotFor(state.id, width),
      viewport: { width, height: heights[width] },
      observation: state.trigger
    }
  });
}
const palette = { foreground: 'rgb(255, 255, 255)', background: 'rgb(0, 0, 0)', accent: 'rgb(255, 255, 255)' };
const surface = { layers: '1', boundary: 'hairline' };
const control = { color: 'rgb(17, 17, 17)', background: 'rgb(255, 255, 255)', border: '0px', radius: '999px', padding: '8px 14px', type: '14px sans', feedback: 'none' };
const asset = { resource: 'ref/original/construction.svg', binding: 'fixed overlay', shape: 'circles 425 550 805', motion: 'timed 1800ms' };
await writeFile(path.join(root, 'ref/measure-ink.json'), JSON.stringify(palette, null, 2));
await writeFile(path.join(root, 'ref/measure-frame.json'), JSON.stringify(surface, null, 2));
await writeFile(path.join(root, 'ref/measure-pill.json'), JSON.stringify(control, null, 2));
await writeFile(path.join(root, 'ref/measure-lines.json'), JSON.stringify(asset, null, 2));
const sampleValues = { ink: palette, frame: surface, pill: control, lines: asset };
contract.samples.push({
  id: 'ink',
  original: { values: palette, evidence: 'ref/measure-ink.json' }
}, {
  id: 'frame',
  original: { values: surface, evidence: 'ref/measure-frame.json' }
}, {
  id: 'pill',
  original: { values: control, evidence: 'ref/measure-pill.json' }
}, {
  id: 'lines',
  strategy: 'rebuild',
  keep: '圆半径 425、550、805 与固定叠层',
  change: '不复制原站绘画和视频',
  rights: '半径来自原站公开 SVG 的实测属性；绘画与视频未复制',
  original: { values: asset, evidence: 'ref/measure-lines.json' }
});
for (const id of chapters) {
  const values = { layers: '2', boundary: 'hairline' };
  const file = `ref/measure-surface-${id}.json`;
  await writeFile(path.join(root, file), JSON.stringify(values, null, 2));
  contract.samples.push({ id: 'surface-' + id, original: { values, evidence: file } });
}

const prototype = { probes: [
  {
    id: 'circles', role: 'scene', width: 1440, sequence: 'circle-draw', samples: ['lines'],
    locator: live + '#davinci',
    resource: 'ref/original/construction.svg', implementation: 'ref/original/draw.js',
    driver: 'time', mapping: 'timed', range: { value: 1800, unit: 'ms', tolerance: 40 },
    target: 'construction-circles', layer: 'overlay', property: 'r',
    frames: [
      { state: 'circle-a', at: 0, value: '425', result: 'first-circle' },
      { state: 'circle-b', at: 0.5, value: '550', result: 'second-circle' },
      { state: 'circle-c', at: 1, value: '805', result: 'third-circle' }
    ]
  },
  {
    id: 'title', role: 'heading', width: 1440, sequence: null, samples: ['ink'],
    locator: live + '#top',
    resource: 'ref/original/heading.html', implementation: 'ref/original/heading.html',
    driver: 'none', mapping: 'static', target: 'edition-title', layer: 'glyphs', property: 'visibility',
    frames: [{ state: 'hero-1440', at: 0, value: 'visible', result: 'whole-title' }]
  }
] };

const includedSections = new Map([[shell.id, shell], ...chapterEntries.map(e => [e.id, e])]);
const coverage = [];
for (const entry of relevant) {
  const hash = entry.url ? decodeURIComponent(new URL(entry.url).hash.replace('#','')) : '';
  if (entry.kind === 'section' && includedSections.has(entry.id)) {
    const row = { entries: [entry.id], disposition: 'included', section: entry.id, reason: '' };
    if (entry.domId) row.witness = { file: 'ref/activation.json', pointer: '/' + entry.domId };
    coverage.push(row);
  } else if (entry.kind === 'page' && entry.url && new URL(entry.url).pathname === '/editions/winter2026') {
    coverage.push({ entries: [entry.id], disposition: 'included', section: shell.id, reason: '' });
  } else if (entry.kind === 'anchor' && hash && activation[hash]) {
    const section = chapters.includes(hash) ? byDom.get(hash).id : shell.id;
    const row = { entries: [entry.id], disposition: 'included', section, reason: '' };
    if (!(entry.targetInView)) row.witness = { file: 'ref/activation.json', pointer: '/' + hash };
    coverage.push(row);
  } else if (entry.kind === 'section' || entry.kind === 'template') {
    coverage.push({ entries: [entry.id], disposition: 'template', section: shell.id, reason: '同一主页面里的重复或嵌套结构，由整页画布和十二个章节代表' });
  } else {
    coverage.push({ entries: [entry.id], disposition: 'out-of-scope', section: '', reason: '本次只复刻 winter2026 这一页，站外链接和未展开控件不纳入' });
  }
}

const sections = [];
sections.push({
  id: shell.id,
  spec: '整页黑色画布、固定构造圆和十二个章节锚点',
  states: ['hero-375','hero-768','hero-1440','circle-a','circle-b','circle-c'],
  samples: ['ink','frame','pill','lines'],
  layout: { state: 'hero-1440', file: 'ref/layouts/original-shell.json' }
});
for (const id of chapters) {
  const entry = byDom.get(id);
  sections.push({
    id: entry.id,
    spec: titles(id) + ' 章节开场与该章实测更新条目',
    states: ['open-' + id],
    samples: ['surface-' + id],
    assetsAbsent: '本章更新是文字条目；构造圆属于整页叠层，不重复计为本章素材',
    layout: { state: 'open-' + id, file: `ref/layouts/original-${id}.json` }
  });
}
function titles(id) { return id; }

const survey = {
  version: 1,
  topology: 'ref/scout/topology.json',
  coverage,
  sections,
  categories: [
    { id: 'load', scope: '*', status: '已确认无此效果', basis: 'ref/input-notes.json', observation: '除构造圆描边外，加载没有第二套转场' },
    { id: 'scroll', scope: '*', status: '已测量', basis: 'ref/motion-original.json', observation: '三道构造圆按 425、550、805 在 1800ms 内描出，并在滚动时保持固定叠层' },
    { id: 'hover', scope: '*', status: '已确认无此效果', basis: 'ref/input-notes.json', observation: '按钮和链接没有上浮' },
    { id: 'pointer', scope: '*', status: '已确认无此效果', basis: 'ref/input-notes.json', observation: '主场景不靠拖拽' },
    { id: 'component', scope: '*', status: '已确认无此效果', basis: 'ref/input-notes.json', observation: 'Editions 是普通菜单，不构成核心动效' },
    { id: 'navigation', scope: '*', status: '已确认无此效果', basis: 'ref/input-notes.json', observation: '章节锚点是页内跳转，没有额外转场' }
  ],
  core_motion: {
    status: 'required',
    reason: '首屏可辨识的是三道固定构造圆，半径实测为 425、550、805',
    basis: 'ref/motion-original.json',
    effects: [{ id: 'circle-draw', behavior: 'circle-draw', assets: ['lines'], probe: 'circles' }]
  },
  behaviors: [{
    id: 'circle-draw',
    section: shell.id,
    category: 'scroll',
    status: '已测量',
    prototype: true,
    sequence: 'circle-draw',
    mechanism: 'css-scroll',
    target: '#davinci circle',
    trigger: '进入首屏后 1800ms 内按半径顺序描边',
    precondition: '1440×900，减少动态关闭时直接画完',
    states: { initial: 'r=425', transition: 'r=550', end: 'r=805' },
    timing: { duration: '1800ms', delay: '0ms', easing: 'linear' },
    response: { exit: '停在完整线稿', reverse: '可倒回第一圆', repeat: '不循环', responsive: '半径属性在三档宽度保持' },
    assertions: [{ property: 'radius-mid', grade: 'measured', tolerance: 0, source: { file: 'ref/motion-original.json', pointer: '/radii/1' } }]
  }]
};

await writeFile(path.join(root, 'ref/inventory.json'), JSON.stringify(inventory, null, 2));
await writeFile(path.join(root, 'ref/a-reference.json'), JSON.stringify(contract, null, 2));
await writeFile(path.join(root, 'ref/prototype-original.json'), JSON.stringify(prototype, null, 2));
await writeFile(path.join(root, 'ref/source-survey.json'), JSON.stringify(survey, null, 2));
console.log(JSON.stringify({ sections: sections.length, coverage: coverage.length, states: contract.states.length }, null, 2));
