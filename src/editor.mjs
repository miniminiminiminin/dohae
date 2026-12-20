#!/usr/bin/env node
// 도해 편집기 — 원문(왼쪽)과 그림(오른쪽)을 나란히 두고, 그림을 손으로 고치면 그 결과가 **원문에 남는다**.
//   · 상자를 끌어 다른 칸에 놓으면 원문 끝 「%% 손 배치」 아래에 `ID =행,열` 줄이 생긴다.
//   · 선을 두 번 누르면 나가는 변이 아래→오른쪽→왼쪽→위→자동 순으로 바뀌고(`A.오른쪽 --> B`),
//     Shift 를 누르고 두 번 누르면 들어가는 변이 바뀐다(`A --> B.위`).
//   · 원문을 고치면 바로 다시 그린다. 검사(관통·포개짐·라벨 겹침·잘림·글자 pt)는 아래 줄에 늘 보인다.
// 엔진(dohae.mjs)을 그대로 심으므로 책에 굽는 그림과 편집기의 그림이 같다.
//   node scripts/dohae/editor.mjs <출력.html>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { diagramFit } from './fit.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.argv[2] ?? path.join(HERE, '도해편집기.html'));
const bookFit = process.env.BOOK_DIAGRAM_FIT ? JSON.parse(process.env.BOOK_DIAGRAM_FIT)
  : process.env.BOOK_DIR ? diagramFit(JSON.parse(fs.readFileSync(path.join(process.env.BOOK_DIR, 'book.json'), 'utf8'))) : {};
const engine = buildSync({ entryPoints: [path.join(HERE, 'dohae.mjs')], bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'Dohae', target: 'es2022' }).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const sample = `도해 아래
열 경찰 사법경찰관
열 검사 공소청 검사
A[수사 종결 | 법 제245조의5 ①] @경찰
B{범죄 혐의 인정 여부} @경찰
C[송치 | 기록·목록 송부] @경찰
D[불송치 | 결정서·목록 송부] @경찰
R[기록 수리] @검사
E([공소제기 여부 결정]) @검사
A --> B
B --> C : 인정
B --> D : 불인정
C ==> R : 송치
R ==> E
D --> C : 이의신청 시 지체 없이 송치`;

const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>도해 편집기</title>
<style>
:root{--ink:#1e1e1e;--sub:#666;--line:#d6d6d6;--bg:#f3f3f1}
*{box-sizing:border-box} body{margin:0;font-family:'NanumGothic','Malgun Gothic',sans-serif;background:var(--bg);color:var(--ink);height:100vh;display:flex;flex-direction:column}
header{display:flex;gap:10px;align-items:center;padding:10px 16px;border-bottom:1px solid var(--line);background:#fff}
header h1{font-size:15px;margin:0 12px 0 0} header .sp{flex:1}
button,select{font:inherit;font-size:12.5px;padding:5px 10px;border:1px solid #bbb;background:#fff;border-radius:3px;cursor:pointer} button:hover{background:#f0f0f0}
main{flex:1;display:grid;grid-template-columns:minmax(300px,36%) 1fr;min-height:0}
textarea{width:100%;height:100%;border:0;border-right:1px solid var(--line);padding:14px;font:12.5px/1.6 'D2Coding','Consolas',monospace;resize:none;outline:none;background:#fcfcfc}
#view{overflow:auto;padding:24px;background:#fff;position:relative}
#page{display:inline-block;outline:1px dashed #ccc;outline-offset:8px;position:relative}
#page svg{display:block} #page g[data-id]{cursor:grab} #page path[data-e]{cursor:pointer}
#page path[data-e]:hover{stroke:#000!important;stroke-width:2.2!important}
#ghost{position:absolute;border:1.5px dashed #333;background:rgba(0,0,0,.04);pointer-events:none;display:none}
#cell{position:absolute;background:rgba(0,0,0,.06);pointer-events:none;display:none}
footer{padding:7px 16px;border-top:1px solid var(--line);background:#fff;font-size:12px;color:var(--sub);display:flex;gap:18px}
footer .bad{color:#a00;font-weight:700} footer .ok{color:#222;font-weight:700}
.help{font-size:11.5px;color:var(--sub)}
</style></head><body>
<header><h1>도해 편집기</h1>
<select id="theme"><option value="책">책(판면 실축척)</option><option value="발표">발표</option></select>
<button id="unpin">손 배치 지우기</button><button id="copy">원문 복사</button><button id="svg">SVG 저장</button><button id="drawio">.drawio 저장</button>
<span class="sp"></span><span class="help">상자 끌기 = 자리 고정 · 선 두 번 누르기 = 나가는 변 · Shift+두 번 = 들어가는 변</span></header>
<main><textarea id="src" spellcheck="false"></textarea><div id="view"><div id="page"></div><div id="cell"></div><div id="ghost"></div></div></main>
<footer><span id="stat"></span><span id="msg"></span></footer>
<script>
${engine}
const { parse, renderSVG, geometry, check, toDrawio, FORMS } = Dohae;
const BOOK_FIT = ${JSON.stringify(bookFit)};
const diagramOptions = (theme) => theme === '발표' ? { theme } : { ...BOOK_FIT, theme };
const $ = (s) => document.querySelector(s);
const ta = $('#src'), page = $('#page'), stat = $('#stat'), msg = $('#msg');
const SIDE_KO = { bottom: '아래', right: '오른쪽', left: '왼쪽', top: '위' };
const CYCLE = [null, 'bottom', 'right', 'left', 'top'];
function fromHash() { try { const m = location.hash.match(/src=([^&]+)/); return m ? decodeURIComponent(escape(atob(m[1]))) : null; } catch { return null; } }
ta.value = fromHash() ?? (localStorage.getItem('dohae.src') || ${JSON.stringify(sample)});
let geo = null;
function editGridAllowed() {
  if (geo?.kind === 'flow' && geo.X?.length && geo.Y?.length && geo.colW?.length && geo.rowH?.length) return true;
  msg.textContent = (FORMS[geo?.kind] || '해당') + ' 형식은 자동 배치를 사용한다. 위치·관계는 원문에서 고치고 SVG·Drawio로 내보낼 수 있다.';
  return false;
}
function draw() {
  const src = ta.value, theme = $('#theme').value;
  try {
    page.innerHTML = renderSVG(src, diagramOptions(theme));
    geo = geometry(src, diagramOptions(theme));
    drag = null;
    $('#ghost').style.display = $('#cell').style.display = 'none';
    $('#unpin').disabled = geo.kind !== 'flow';
    if (geo.kind !== 'flow') editGridAllowed();
    else msg.textContent = '흐름 형식은 상자 드래그와 선의 포트 편집을 지원한다.';
    const c = check(src, diagramOptions(theme));
    const parts = ['형식 ' + (c.kind || 'flow'), '관통 ' + c.throughNode, '포개짐 ' + c.overlaps, '라벨 겹침 ' + c.labelOverlap, '잘림 ' + (c.clipped ?? 0), '교차 ' + c.crossings,
      '축척 ' + Math.round((c.scale ?? 1) * 100) + '%', '본문 ' + c.fontPt + 'pt', '보조 ' + c.subPt + 'pt'];
    stat.innerHTML = '<span class="' + (c.defects ? 'bad' : 'ok') + '">' + (c.defects ? '✗ 결함 ' + c.defects : '✓ 결함 없음') + '</span> · ' + parts.join(' · ');
    try { localStorage.setItem('dohae.src', src); } catch {}
  } catch (err) { geo = null; drag = null; stat.innerHTML = '<span class="bad">원문 오류: ' + err.message + '</span>'; }
}
ta.addEventListener('input', () => { clearTimeout(draw.t); draw.t = setTimeout(draw, 180); });
$('#theme').onchange = draw;

// ── 손 배치: 상자를 끌어 칸에 놓는다 → 원문에 「ID =행,열」
function svgPoint(ev) { const svg = page.querySelector('svg'), r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; return [(ev.clientX - r.left) * vb.width / r.width, (ev.clientY - r.top) * vb.height / r.height]; }
function cellAt([x, y]) {
  const idx = (A, g, v) => { let i = 0; while (i + 1 < A.length - 1 && v >= A[i + 1] - g / 2) i++; return i; };
  const xi = idx(geo.X, geo.gapX, x), yi = idx(geo.Y, geo.gapY, y);
  return { xi, yi, row: geo.LR ? xi : yi, col: geo.LR ? yi : xi };
}
let drag = null;
page.addEventListener('pointerdown', (ev) => {
  const g = ev.target.closest('g[data-id]'); if (!g || !geo) return;
  if (!editGridAllowed()) return;
  const n = geo.nodes.find((n) => n.id === g.dataset.id); if (!n) { msg.textContent = '묶음 안의 상자는 묶음 원문에서 고친다'; return; }
  drag = { id: n.id, n }; ev.preventDefault(); page.setPointerCapture(ev.pointerId);
});
page.addEventListener('pointermove', (ev) => {
  if (!drag || !editGridAllowed()) return;
  const p = svgPoint(ev), c = cellAt(p), svg = page.querySelector('svg'), s = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
  const gh = $('#ghost'), ce = $('#cell'), off = page.offsetLeft, offT = page.offsetTop;
  Object.assign(gh.style, { display: 'block', left: off + (p[0] - drag.n.w / 2) * s + 'px', top: offT + (p[1] - drag.n.h / 2) * s + 'px', width: drag.n.w * s + 'px', height: drag.n.h * s + 'px' });
  Object.assign(ce.style, { display: 'block', left: off + geo.X[c.xi] * s + 'px', top: offT + geo.Y[c.yi] * s + 'px', width: geo.colW[c.xi] * s + 'px', height: geo.rowH[c.yi] * s + 'px' });
  msg.textContent = drag.id + ' → ' + c.row + '행 ' + c.col + '열';
});
page.addEventListener('pointerup', (ev) => {
  if (!drag || !editGridAllowed()) return;
  const c = cellAt(svgPoint(ev)), id = drag.id; drag = null;
  $('#ghost').style.display = $('#cell').style.display = 'none';
  if (c.row === geo.nodes.find((n) => n.id === id).row && c.col === geo.nodes.find((n) => n.id === id).col) return;
  pin(id, c.row, c.col);
});
function pin(id, r, c) {
  if (!editGridAllowed()) return;
  let lines = ta.value.split('\\n').filter((l) => !new RegExp('^\\\\s*' + id + '\\\\s*=\\\\d+,\\\\d+\\\\s*$').test(l));
  if (!lines.some((l) => /^%% 손 배치/.test(l))) { while (lines.length && !lines.at(-1).trim()) lines.pop(); lines.push('', '%% 손 배치 — 편집기가 쓴 자리 고정(=행,열). 지우면 자동 배치로 돌아간다'); }
  lines.push(id + ' =' + r + ',' + c);
  ta.value = lines.join('\\n'); draw(); msg.textContent = id + ' 를 ' + r + '행 ' + c + '열에 고정했다';
}
$('#unpin').onclick = () => { ta.value = ta.value.split('\\n').filter((l) => !/^\\s*[\\w가-힣]+\\s*=\\d+,\\d+\\s*$/.test(l) && !/^%% 손 배치/.test(l)).join('\\n').replace(/\\n+$/, ''); draw(); msg.textContent = '손 배치를 지웠다'; };

// ── 선의 변: 두 번 누르기 = 나가는 변, Shift+두 번 = 들어가는 변 → 원문에 「A.오른쪽」
page.addEventListener('dblclick', (ev) => {
  const p = ev.target.closest('path[data-e]'); if (!p) return;
  if (!editGridAllowed()) return;
  const k = +p.dataset.e; if (k < 0) { msg.textContent = '묶음 사이 선은 원문에서 고친다'; return; }
  const doc = parse(ta.value), e = doc.edges[k], end = ev.shiftKey ? 'to' : 'from';
  const cur = end === 'to' ? e.toPort : e.fromPort, next = CYCLE[(CYCLE.indexOf(cur) + 1) % CYCLE.length];
  const { line, text } = e.src, [a, b] = e.src[end], id = end === 'to' ? e.to : e.from;
  const tok = id + (next ? '.' + SIDE_KO[next] : '');
  const lines = ta.value.split('\\n'), indent = lines[line].match(/^\\s*/)[0];
  lines[line] = indent + text.slice(0, a) + tok + text.slice(b);
  ta.value = lines.join('\\n'); draw();
  msg.textContent = (end === 'to' ? '들어가는' : '나가는') + ' 변: ' + (next ? SIDE_KO[next] : '자동') + ' (' + e.from + ' → ' + e.to + ')';
});

// ── 내보내기
function save(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); }
$('#copy').onclick = async () => { try { await navigator.clipboard.writeText(ta.value); msg.textContent = '원문을 복사했다'; } catch { ta.select(); msg.textContent = '복사 권한이 없어 원문을 선택해 두었다(Ctrl+C)'; } };
$('#svg').onclick = () => save('도해.svg', renderSVG(ta.value, diagramOptions($('#theme').value)), 'image/svg+xml');
$('#drawio').onclick = () => save('도해.drawio', toDrawio(ta.value, diagramOptions($('#theme').value)), 'application/xml');
draw();
</script></body></html>`;
fs.writeFileSync(out, html);
console.log(out);
