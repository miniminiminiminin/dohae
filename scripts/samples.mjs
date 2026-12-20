#!/usr/bin/env node
// 지원하는 모든 형태의 견본을 그린다 — 형태 정본(FORM_INFO)의 문법 예시를 그대로 쓴다.
//   node scripts/samples.mjs            → docs/images/forms/<형태>.svg · examples/pan/*.pan → docs/images/pan/*.svg · docs/gallery.html
//   node scripts/samples.mjs --check    → 그리지 않고 검사만(결함이 있으면 1로 끝난다)
//   node scripts/samples.mjs --png      → 그린 SVG 마다 2배 PNG 도 (Chrome 이 필요하다, CHROME=경로)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderSVG, check, FORM_INFO } from '../src/dohae.mjs';
import { panSvg } from '../pan/pan.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const only = process.argv.includes('--check');
const png = process.argv.includes('--png');
// 기본 판면: B5 변형 책(182mm 폭에서 좌우 여백 48mm를 뺀 본문 틀)
const PAGE = { maxWidth: 506 };

let bad = 0, seen = 0;
const rows = [];
const formsDir = path.join(ROOT, 'docs/images/forms');
const panDir = path.join(ROOT, 'docs/images/pan');
if (!only) for (const d of [formsDir, panDir]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }

for (const [id, f] of Object.entries(FORM_INFO)) {
  const c = check(f.example, PAGE);
  seen++;
  if (c.defects) { bad++; console.log(`✖ ${id} 결함 ${c.defects}`); }
  if (only) continue;
  const file = path.join(formsDir, `${id}.svg`);
  fs.writeFileSync(file, renderSVG(f.example, PAGE));
  rows.push({ id, label: f.label, purpose: f.purpose, src: f.example, file });
}

const showDir = path.join(ROOT, 'docs/images/showcase');
const showSrc = path.join(ROOT, 'examples/dohae');
if (!only) { fs.rmSync(showDir, { recursive: true, force: true }); fs.mkdirSync(showDir, { recursive: true }); }
for (const name of fs.existsSync(showSrc) ? fs.readdirSync(showSrc).filter((n) => n.endsWith('.dohae')).sort() : []) {
  const src = fs.readFileSync(path.join(showSrc, name), 'utf8').replace(/\r/g, '');
  seen++;
  const c = check(src, PAGE);
  if (c.defects) { bad++; console.log(`✖ ${name} 결함 ${c.defects}`); }
  if (only) continue;
  const file = path.join(showDir, name.replace(/\.dohae$/, '.svg'));
  fs.writeFileSync(file, renderSVG(src, PAGE));
  rows.push({ id: `examples/${name}`, label: '예제', purpose: name, src, file });
}

const panSrc = path.join(ROOT, 'examples/pan');
for (const name of fs.existsSync(panSrc) ? fs.readdirSync(panSrc).filter((n) => n.endsWith('.pan')).sort() : []) {
  const src = fs.readFileSync(path.join(panSrc, name), 'utf8').replace(/\r/g, '');
  let svg;
  seen++;
  try { svg = panSvg(src); } catch (e) { bad++; console.log(`✖ pan ${name}: ${e.message}`); continue; }
  if (only) continue;
  const file = path.join(panDir, name.replace(/\.pan$/, '.svg'));
  fs.writeFileSync(file, svg);
  rows.push({ id: `pan/${name}`, label: '판서', purpose: src.split('\n')[0], src, file });
}

if (!only) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const cards = rows.map((r) => `<section><h2>${esc(r.label)} <small>${esc(r.id)}</small></h2><p>${esc(r.purpose)}</p>
<div class="fig"><img src="${path.relative(path.join(ROOT, 'docs'), r.file).replace(/\\/g, '/')}" alt="${esc(r.label)}"></div>
<details><summary>원문</summary><pre>${esc(r.src)}</pre></details></section>`).join('\n');
  fs.writeFileSync(path.join(ROOT, 'docs/gallery.html'), `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>dohae 형태 견본</title>
<style>body{margin:0 auto;max-width:760px;padding:40px 24px;font-family:'Pretendard','Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#1d1d1f;background:#fff}
h1{font-size:28px;margin:0 0 8px}h2{font-size:18px;margin:48px 0 4px}h2 small{color:#8a8a8e;font-weight:400;font-size:13px}p{color:#555;margin:0 0 12px}
.fig{border:1px solid #e6e6e8;border-radius:8px;padding:20px;text-align:center}.fig img{max-width:100%}pre{background:#f6f6f7;padding:12px;border-radius:6px;font-size:12px;overflow:auto}</style></head>
<body><h1>dohae 형태 견본</h1><p>${rows.length}장 · 판면 폭 ${PAGE.maxWidth}px · 엔진 예시 원문 그대로</p>${cards}</body></html>`);
}

if (png && !only) {
  const chrome = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => fs.existsSync(p));
  if (!chrome) { console.error('Chrome 을 찾지 못했다 — CHROME=경로'); process.exit(1); }
  for (const r of rows) {
    const svg = fs.readFileSync(r.file, 'utf8');
    const vb = /viewBox="[\d.\s-]*?([\d.]+)\s+([\d.]+)"/.exec(svg);
    const w = Math.ceil(+(/\swidth="([\d.]+)/.exec(svg)?.[1] ?? vb?.[1] ?? 600)) + 48;
    const h = Math.ceil(+(/\sheight="([\d.]+)/.exec(svg)?.[1] ?? vb?.[2] ?? 400)) + 48;
    const html = r.file.replace(/\.svg$/, '.tmp.html');
    fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#fff}body{padding:24px}</style>${svg}`);
    spawnSync(chrome, ['--headless=new', `--user-data-dir=${path.join(ROOT, 'out/chrome-profile')}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2', `--window-size=${w},${h}`, `--screenshot=${r.file.replace(/\.svg$/, '.png')}`, pathToFileURL(html).href], { stdio: 'ignore', timeout: 60000 });
    fs.rmSync(html);
  }
}

console.log(`${only ? '검사' : '그림'} ${seen}장 · 결함 ${bad}`);
process.exit(bad ? 1 : 0);
