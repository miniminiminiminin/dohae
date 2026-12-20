#!/usr/bin/env node
// dohae — 글로 적은 도해를 판면에 맞춘 SVG 로 그리고 결함을 검사한다.
//
//   dohae render <그림.dohae|글.md> [-o 출력.svg] [--width px] [--height px] [--theme 발표]
//   dohae check  <그림.dohae|글.md …> [--width px] [--height px]
//   dohae drawio <그림.dohae> [-o 출력.drawio]
//   dohae types  [--json]
//   dohae suggest <글.md> [--json]
//   dohae editor [출력.html]
//   dohae pan render <그림.pan> [-o 출력.svg] [--board]
//   dohae pan check  <글.md>
//
// .md 를 주면 ```dohae · ```mermaid · ```pan 울타리를 모두 찾는다.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderSVG, toDrawio, check, FORM_INFO } from '../src/dohae.mjs';
import { suggestFigures } from '../src/suggest.mjs';
import { panSvg, panFences } from '../pan/pan.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(name); if (i < 0) return undefined; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const bool = (name) => { const i = argv.indexOf(name); if (i < 0) return false; argv.splice(i, 1); return true; };

const out = flag('-o') ?? flag('--out');
const width = flag('--width');
const height = flag('--height');
const theme = flag('--theme');
const json = bool('--json');
const board = bool('--board');
const opt = { ...(width && { maxWidth: +width }), ...(height && { maxHeight: +height }), ...(theme && { theme }) };
const [cmd, ...rest] = argv;

const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r/g, '');
const fences = (text) => [...text.matchAll(/^```(dohae|mermaid)[^\S\n]*\n([\s\S]*?)^```/gm)].map((m) => ({ src: m[2], line: text.slice(0, m.index).split('\n').length }));
const sources = (f) => (/\.(md|markdown)$/i.test(f) ? fences(read(f)) : [{ src: read(f), line: 1 }]);
const write = (text) => (out ? fs.writeFileSync(out, text) : process.stdout.write(text));
const die = (msg) => { console.error(msg); process.exit(1); };

function describe(c) {
  const parts = [`관통 ${c.throughNode}`, `포개짐 ${c.overlaps}`, `라벨 겹침 ${c.labelOverlap}`, `잘림 ${c.clipped ?? 0}`];
  if (c.fontPt) parts.push(`본문 ${(+c.fontPt).toFixed(1)}pt`, `보조 ${(+c.subPt).toFixed(1)}pt`);
  return `${c.defects ? '✖' : '✓'} ${c.kind ?? 'flow'} ${c.width}×${c.height}px · ${parts.join(' · ')}`;
}

switch (cmd) {
  case 'render': {
    const [file] = rest;
    if (!file) die('dohae render <그림.dohae|글.md>');
    const [first] = sources(file);
    if (!first) die(`${file}: 도해 울타리가 없다`);
    write(renderSVG(first.src, opt));
    break;
  }
  case 'drawio': {
    const [file] = rest;
    if (!file) die('dohae drawio <그림.dohae>');
    write(toDrawio(sources(file)[0].src, opt));
    break;
  }
  case 'check': {
    if (!rest.length) die('dohae check <그림.dohae|글.md …>');
    let bad = 0;
    for (const f of rest) {
      for (const { src, line } of sources(f)) {
        const c = check(src, opt);
        if (c.defects) bad++;
        console.log(`${f}:${line}  ${describe(c)}`);
        for (const a of c.advice ?? []) console.log(`   제안: ${a.message ?? a}`);
      }
    }
    process.exit(bad ? 1 : 0);
  }
  case 'types': {
    if (json) { console.log(JSON.stringify(FORM_INFO, null, 2)); break; }
    for (const [id, f] of Object.entries(FORM_INFO)) console.log(`${id.padEnd(12)} ${f.label} — ${f.purpose}`);
    break;
  }
  case 'suggest': {
    const [file] = rest;
    if (!file) die('dohae suggest <글.md>');
    const found = suggestFigures(read(file));
    if (json) { console.log(JSON.stringify(found, null, 2)); break; }
    for (const s of found) console.log(`${file}:${s.line}  ${s.form}${s.near ? ' (근처에 도해 있음)' : ''}\n   ${s.why}\n   「${s.excerpt}」`);
    if (!found.length) console.log('후보 없음');
    break;
  }
  case 'editor': {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'src/editor.mjs'), path.resolve(rest[0] ?? 'dohae-editor.html')], { stdio: 'inherit' });
    process.exit(r.status ?? 1);
  }
  case 'pan': {
    const [sub, file] = rest;
    if (sub === 'render' && file) {
      if (board) {
        const r = spawnSync(PYTHON, ['-I', '-X', 'utf8', path.join(ROOT, 'pan/pan.py'), 'render', file], { encoding: 'utf8' });
        if (r.status !== 0) die(r.stderr || r.error?.message);
        write(r.stdout);
      } else {
        const text = read(file);
        write(panSvg(/\.(md|markdown)$/i.test(file) ? panFences(text)[0] : text));
      }
      break;
    }
    if (sub === 'check' && file) {
      const r = spawnSync(PYTHON, ['-I', '-X', 'utf8', path.join(ROOT, 'pan/pan_batch.py'), 'check', file], { stdio: 'inherit' });
      process.exit(r.status ?? 1);
    }
    die('dohae pan render <그림.pan> [--board] | dohae pan check <글.md>');
  }
  default:
    console.log(read(fileURLToPath(import.meta.url)).split('\n').slice(1, 13).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(cmd ? 1 : 0);
}
