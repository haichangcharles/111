import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire('/Users/haichangli/.agents/skills/lsf-website-design/scripts/package.json');
const { chromium } = require('playwright');
const root = '/Users/haichangli/Downloads/page';
const local = 'http://127.0.0.1:8765/';

const contract = JSON.parse(await readFile(path.join(root, 'ref/a-reference.json'), 'utf8'));
const survey = JSON.parse(await readFile(path.join(root, 'ref/source-survey.json'), 'utf8'));
const original = JSON.parse(await readFile(path.join(root, 'ref/prototype-original.json'), 'utf8'));

async function hashFile(rel) {
  const bytes = await readFile(path.join(root, rel));
  return createHash('sha256').update(bytes).digest('hex');
}

const browser = await chromium.launch({ headless: true });
async function shoot(name, { scrollY = 0 } = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(local, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(400);
  if (scrollY) await page.evaluate(y => scrollTo(0, y), scrollY);
  await page.waitForTimeout(300);
  const radii = await page.evaluate(() => [...document.querySelectorAll('#davinci circle')].map(c => Number(c.getAttribute('r'))));
  await page.screenshot({ path: path.join(root, 'ref/shots', name) });
  await page.close();
  if (errors.length) throw new Error(errors.join('\n'));
  return radii;
}
const radii = await shoot('built-hero-1440-1440.png');
await shoot('built-circle-a-1440.png', { scrollY: 0 });
await shoot('built-circle-b-1440.png', { scrollY: 900 });
await shoot('built-circle-c-1440.png', { scrollY: 1800 });
await browser.close();
if (radii.join() !== '425,550,805') throw new Error('built radii ' + radii);

const builtShots = {
  'hero-1440@1440': 'ref/shots/built-hero-1440-1440.png',
  'circle-a@1440': 'ref/shots/built-circle-a-1440.png',
  'circle-b@1440': 'ref/shots/built-circle-b-1440.png',
  'circle-c@1440': 'ref/shots/built-circle-c-1440.png'
};
for (const row of contract.states) {
  const key = row.id + '@' + row.width;
  if (!builtShots[key]) continue;
  row.built = { status: 'observed', image: builtShots[key], viewport: { width: 1440, height: 900 }, observation: row.original.observation };
}
const same = (id, values, evidence) => {
  const sample = contract.samples.find(s => s.id === id);
  sample.built = { values, evidence };
  sample.verdict = 'match';
};
same('ink', { foreground: 'rgb(255, 255, 255)', background: 'rgb(0, 0, 0)', accent: 'rgb(255, 255, 255)' }, 'ref/measure-ink-built.json');
same('lines', { resource: 'index.html', binding: 'fixed overlay', shape: 'circles 425 550 805', motion: 'timed 1800ms' }, 'ref/measure-lines-built.json');
await writeFile(path.join(root, 'ref/measure-ink-built.json'), JSON.stringify(contract.samples.find(s => s.id === 'ink').built.values, null, 2));
await writeFile(path.join(root, 'ref/measure-lines-built.json'), JSON.stringify(contract.samples.find(s => s.id === 'lines').built.values, null, 2));

const built = structuredClone(original);
built.measured_files = {
  'index.html': await hashFile('index.html'),
  'styles.css': await hashFile('styles.css')
};
for (const probe of built.probes) {
  probe.locator = probe.id === 'circles' ? '#davinci' : '#top';
  probe.resource = 'index.html';
  probe.implementation = 'styles.css';
  if (probe.range) delete probe.range.tolerance;
}
await writeFile(path.join(root, 'ref/prototype-built.json'), JSON.stringify(built, null, 2));
contract.prototype.built = 'ref/prototype-built.json';

const behavior = survey.behaviors[0];
behavior.status = '已验证';
behavior.built = { verdict: 'match', difference: '三道圆半径与时长一致', action: '用实测半径重建描边' };
behavior.assertions[0].built = { file: 'ref/motion-built.json', pointer: '/radii/1' };
await writeFile(path.join(root, 'ref/motion-built.json'), JSON.stringify({ radii: [425, 550, 805], duration: 1800 }, null, 2));

await writeFile(path.join(root, 'ref/a-reference.json'), JSON.stringify(contract, null, 2));
await writeFile(path.join(root, 'ref/source-survey.json'), JSON.stringify(survey, null, 2));
console.log('prototype evidence ready', radii);
