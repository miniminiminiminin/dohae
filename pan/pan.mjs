// 판서(pan) — 법률관계 관계도·대비·표·시간·흐름·스케치를 필기식 SVG 로. 문법: docs/PANSEO.md.
//
// 엔진은 pan.py — 이 파일은 node 에서 부르는 얇은 다리다.
//   panSvgs(srcs)        → [{svg}|{error}] — 한 번의 python 호출로 여러 장(같은 원고는 다시 그리지 않는다)
//   panSvg(src)          → SVG 문자열(오류면 던진다)
//   inlinePan(svg, pal)  → <style> 의 클래스·CSS 변수를 속성으로 푼 SVG — 출판본(DesignCraft·usvg)은 CSS 변수를 읽지 못한다
//   panFences(md)        → 글 속 ```pan 펜스 원고들
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BATCH = path.join(HERE, 'pan_batch.py');
const memo = new Map();

export function panFences(md) {
  return [...String(md).matchAll(/^```pan[ \t]*\r?\n([\s\S]*?)^```/gm)].map((m) => m[1].replace(/\r/g, ''));
}

export function panSvgs(srcs) {
  const todo = [...new Set(srcs.filter((s) => !memo.has(s)))];
  if (todo.length) {
    const r = spawnSync(PYTHON, ['-I', '-X', 'utf8', BATCH], { input: JSON.stringify(todo), encoding: 'utf8', maxBuffer: 256 << 20 });
    if (r.status !== 0) throw new Error(`판서 엔진(pan_batch.py)이 실패했다: ${r.stderr || r.error?.message || r.status}`);
    JSON.parse(r.stdout).forEach((res, k) => memo.set(todo[k], res));
  }
  return srcs.map((s) => memo.get(s));
}

export function panSvg(src) {
  const [res] = panSvgs([src]);
  if (res.error) throw new Error(`판서 그림 「${src.split('\n')[0]}」: ${res.error}`);
  return res.svg;
}

// 출판본 기본 색 — pan.py STYLE 의 대체값과 같다. 책이 --pan-* 를 정하면 그 값을 넘긴다.
const PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'paint-order'];

export function inlinePan(svg, palette = {}) {
  const style = /<style>([\s\S]*?)<\/style>/.exec(svg)?.[1] ?? '';
  const resolve = (v) => v.replace(/var\(--pan-([\w-]+),([^)]*)\)/g, (_, k, fb) => palette[k] ?? fb.trim());
  const rules = [...style.matchAll(/\.pan(?:\s+(\.[\w-]+|text))?\{([^}]*)\}/g)].map(([, sel = '', body]) => ({
    sel,
    decl: Object.fromEntries(body.split(';').filter(Boolean).map((d) => { const i = d.indexOf(':'); return [d.slice(0, i).trim(), resolve(d.slice(i + 1).trim())]; })),
  }));
  const root = rules.find((r) => !r.sel)?.decl ?? {};
  return svg
    .replace(/<style>[\s\S]*?<\/style>/, '')
    .replace(/<svg\b/, `<svg font-family="${(root['font-family'] ?? 'sans-serif').replace(/"/g, "'")}"`)
    .replace(/<(path|text|circle|ellipse|rect|line|polyline|polygon)\b([^>]*?)(\/?)>/g, (m, tag, attrs, close) => {
      const cls = (/\sclass="([^"]*)"/.exec(attrs)?.[1] ?? '').split(/\s+/).filter(Boolean);
      const got = {};
      for (const r of rules) {
        if (r.sel === 'text' ? tag === 'text' : r.sel && cls.includes(r.sel.slice(1))) Object.assign(got, r.decl);
      }
      const add = PROPS.filter((p) => got[p] != null && !new RegExp(`\\s${p}="`).test(attrs)).map((p) => ` ${p}="${got[p].replace(/"/g, "'")}"`).join('');
      return `<${tag}${attrs}${add}${close}>`;
    });
}
