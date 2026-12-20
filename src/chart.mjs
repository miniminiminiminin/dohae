// 수치 차트 — 막대·꺾은선·산점도. 원자료 표(CSV)의 값을 축·단위·기준선이 있는 실제 척도로 그린다.
// 개념도의 「폭」과 다르다: 막대 길이·점 위치는 값에 비례하고, check 가 그림 좌표를 값으로 되돌려 대조한다.
// 의존성 없음(브라우저 편집기에도 심긴다). 도해 엔진(dohae.mjs)이 머리줄을 보고 이 모듈로 넘긴다.
//
//   도해 막대 | 꺾은선 | 산점도
//   가로 연도                  ← 가로축 제목(| 단위)
//   세로 접수 건수 | 건         ← 세로축 제목 | 단위
//   세로범위 0 400             ← 값 축 범위를 고정(막대는 0을 포함해야 한다)
//   기준 0                     ← 꺾은선·산점도에서도 0을 축에 넣는다
//   배치 가로                  ← 막대를 가로로(범주 이름이 길 때)
//   값 표시                    ← 막대 끝에 값
//   이름 표시                  ← 산점도 점마다 첫 열의 이름
//   강조 2025                  ← 그 범주 막대만 제 농도, 나머지는 옅게(막대). 여러 번 쓸 수 있다
//   기준선 30 | 법정 한도       ← 값 축의 그 값에 점선과 이름(막대·꺾은선·산점도)
//   표지 2024 | 개정 시행       ← 가로축의 그 자리에 세로 점선과 이름(꺾은선)
//   출처 가상 자료             ← 그림 아래 출처·주
//   자료                       ← 이 줄 다음부터 끝까지 CSV(첫 줄은 머리). 빈칸·-·NA 는 결측
//   자료 파일 data/x.csv       ← 책 폴더 기준 CSV 파일(Node 에서만)

export const CHART_KINDS = ['bar', 'line', 'scatter'];
const MISSING = /^(?:|-|–|NA|N\/A|null)$/i;
const NUM = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
// 흑백 인쇄에서도 갈리는 계열: 농도 + 무늬(막대) / 선 모양 + 표지(꺾은선·산점도). 색만으로 계열을 가르지 않는다.
const BAR_FILL = ['#333333', '#9a9a9a', 'url(#HATCH)', '#d9d9d9'];
const DASH = ['', '6 3', '1.6 2.4', '8 3 2 3'];
const MARK = ['circle', 'square', 'triangle', 'diamond'];
const GRID = '#d6d6d6', AXIS = '#1a1a1a', SUB = '#4d4d4d';

function readFileSync(rel) {
  const fs = globalThis.process?.getBuiltinModule?.('node:fs'), path = globalThis.process?.getBuiltinModule?.('node:path');
  if (!fs) throw new Error('자료 파일은 Node 에서만 읽는다. 편집기에서는 `자료` 아래에 표를 직접 붙인다');
  const base = globalThis.process.env.BOOK_DIR || globalThis.process.cwd();
  const file = path.resolve(base, rel);
  if (!fs.existsSync(file)) throw new Error(`자료 파일이 없다: ${rel} (책 폴더 기준)`);
  return fs.readFileSync(file, 'utf8');
}

function splitRow(line) {
  const out = []; let cur = '', q = false;
  const sep = line.includes('\t') ? '\t' : ',';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (ch === sep && !q) { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

export function parseChart(lines, kind) {
  const fail = (m) => { throw new Error(`도해 ${kind}: ${m}`); };
  const doc = { kind, pro: 'chart', theme: null, x: { title: '', unit: '' }, y: { title: '', unit: '' }, zero: kind === 'bar', range: null, xRange: null, horizontal: false, values: false, names: false, notes: [], rows: null, header: null, highlight: [], refs: [], marks: [] };
  let i = 0, data = null;
  for (; i < lines.length; i++) {
    const t = lines[i].replace(/\s*%%.*$/, '').trim();
    if (!t) continue;
    let m;
    if (t === '자료') { data = lines.slice(i + 1); break; }
    if ((m = /^자료\s+파일\s+(.+)$/.exec(t))) { data = readFileSync(m[1].trim()).replace(/^﻿/, '').split(/\r?\n/); continue; }
    if ((m = /^테마\s+(책|발표)$/.exec(t))) { doc.theme = m[1]; continue; }
    if ((m = /^(가로|세로)\s+([^|]+?)(?:\s*\|\s*(.+))?$/.exec(t)) && !/^(가로|세로)범위/.test(t)) { const a = m[1] === '가로' ? doc.x : doc.y; a.title = m[2].trim(); a.unit = (m[3] || '').trim(); continue; }
    if ((m = /^(세로|가로)범위\s+(\S+)\s+(\S+)$/.exec(t))) {
      const lo = Number(m[2]), hi = Number(m[3]);
      if (!NUM.test(m[2]) || !NUM.test(m[3]) || !Number.isFinite(lo) || !Number.isFinite(hi) || !(lo < hi) || !Number.isFinite(hi - lo)) fail(`${m[1]}범위는 유한한 작은 수 큰 수 순서의 두 숫자다: ${t}`);
      if (m[1] === '세로') doc.range = [lo, hi]; else { if (kind !== 'scatter') fail('가로범위는 산점도에서만 쓴다'); doc.xRange = [lo, hi]; }
      continue;
    }
    if (t === '기준 0') { doc.zero = true; continue; }
    if (t === '배치 가로') { if (kind !== 'bar') fail('배치 가로는 막대에서만 쓴다'); doc.horizontal = true; continue; }
    if (t === '값 표시') { if (kind !== 'bar') fail('값 표시는 막대에서만 쓴다'); doc.values = true; continue; }
    if (t === '이름 표시') { if (kind !== 'scatter') fail('이름 표시는 산점도에서만 쓴다'); doc.names = true; continue; }
    // 모양: 누적(합·100%) 막대 · 롤리팝 · 면 · 계단 · 거품(산점도 넷째 열이 크기)
    if ((m = /^누적(?:\s+(100))?$/.exec(t))) { if (kind !== 'bar') fail('누적은 막대에서만 쓴다'); doc.stack = m[1] ? 'pct' : 'sum'; continue; }
    if ((m = /^모양\s+(롤리팝|거품)$/.exec(t))) {
      if (m[1] === '롤리팝' && kind !== 'bar') fail('롤리팝은 막대에서만 쓴다');
      if (m[1] === '거품' && kind !== 'scatter') fail('거품은 산점도에서만 쓴다');
      doc[m[1] === '롤리팝' ? 'lollipop' : 'bubble'] = true; continue;
    }
    if (t === '면' || t === '계단') { if (kind !== 'line') fail(`${t}은 꺾은선에서만 쓴다`); doc[t === '면' ? 'area' : 'step'] = true; continue; }
    if ((m = /^세로기준\s+(\S+)(?:\s*\|\s*(.+))?$/.exec(t))) {
      if (kind !== 'scatter') fail('세로기준은 산점도에서만 쓴다(사분면 십자선은 기준선과 함께)');
      if (!NUM.test(m[1])) fail(`세로기준 값은 숫자다: ${t}`);
      (doc.xrefs ??= []).push({ v: Number(m[1]), name: (m[2] || '').trim() }); continue;
    }
    // 말풍선 주석: 가로축 자리 하나에 문장과 화살표(「이 시점에 급증」) — 인쇄면에서는 마우스를 올릴 수 없다
    if ((m = /^주석\s+([^|]+?)\s*\|\s*(.+)$/.exec(t))) { if (kind === 'scatter') fail('산점도의 주석은 이름 표시를 쓴다'); (doc.callouts ??= []).push({ at: m[1].trim(), text: m[2].trim() }); continue; }
    // 주석: 독자가 그래프에서 무엇을 봐야 하는지 — 강조할 범주, 견줄 기준값, 사건이 일어난 자리
    if ((m = /^강조\s+(.+)$/.exec(t))) { if (kind !== 'bar') fail('강조는 막대에서만 쓴다'); doc.highlight.push(m[1].trim()); continue; }
    if ((m = /^기준선\s+(\S+)(?:\s*\|\s*(.+))?$/.exec(t))) {
      if (!NUM.test(m[1]) || !Number.isFinite(Number(m[1]))) fail(`기준선 값은 숫자다: ${t}`);
      doc.refs.push({ v: Number(m[1]), name: (m[2] || '').trim() }); continue;
    }
    if ((m = /^표지\s+([^|]+?)\s*\|\s*(.+)$/.exec(t))) { if (kind !== 'line') fail('표지는 꺾은선에서만 쓴다'); doc.marks.push({ at: m[1].trim(), name: m[2].trim() }); continue; }
    if ((m = /^(출처|주)\s+(.+)$/.exec(t))) { doc.notes.push(`${m[1]}: ${m[2].trim()}`); continue; }
    fail(`지원하지 않는 구문: ${t}`);
  }
  if (!data) fail('`자료` 줄 아래에 CSV 표가 필요하다(첫 줄은 머리)');
  const rows = data.map((l) => l.replace(/\r/g, '')).filter((l) => l.trim() && !/^\s*%%/.test(l)).map(splitRow);
  if (rows.length < 2) fail('머리줄과 자료 한 줄 이상이 필요하다');
  const [header, ...body] = rows;
  body.forEach((r, k) => { if (r.length !== header.length) fail(`${k + 2}번째 줄의 값 개수(${r.length})가 머리줄(${header.length})과 다르다 — 천 단위 쉼표는 쓰지 않는다(1234 또는 "1,234")`); });
  const num = (s, where) => {
    if (MISSING.test(s)) return null;
    const v = s.replace(/^"|"$/g, '').replace(/,/g, '');
    if (!NUM.test(v)) fail(`${where}: 숫자가 아니다 — ${s}`);
    const value = Number(v);
    if (!Number.isFinite(value)) fail(`${where}: 유한한 숫자가 아니다 — ${s}`);
    return value;
  };
  doc.header = header;
  if (kind === 'scatter') {
    const labelCol = body.some((r) => !NUM.test(r[0]) && !MISSING.test(r[0]));
    const xi = labelCol ? 1 : 0, yi = xi + 1, si = doc.bubble ? yi + 1 : -1, gi = yi + 1 + (doc.bubble ? 1 : 0);
    if (header.length < (doc.bubble ? si : yi) + 1 || header.length > gi + 1) fail(doc.bubble ? '거품 산점도 열은 [이름,] 가로값, 세로값, 크기[, 묶음] 이다' : '산점도 열은 [이름,] 가로값, 세로값[, 묶음] 이다');
    doc.points = body.map((r, k) => ({ name: labelCol ? r[0] : '', x: num(r[xi], `${k + 2}행 ${header[xi]}`), y: num(r[yi], `${k + 2}행 ${header[yi]}`), size: doc.bubble ? num(r[si], `${k + 2}행 ${header[si]}`) : null, group: r[gi] ?? '' }));
    if (doc.bubble) { if (doc.points.some((p) => p.size != null && p.size < 0)) fail('거품 크기는 0 이상이다'); doc.sizeTitle = header[si]; }
    doc.groups = [...new Set(doc.points.map((p) => p.group))];
    if (doc.groups.length > 4) fail('묶음은 4개까지 — 흑백에서 표지 모양으로 가를 수 있는 수다');
    if (!doc.x.title) doc.x.title = header[xi];
    if (!doc.y.title) doc.y.title = header[yi];
    if (doc.names && !labelCol) fail('이름 표시에는 첫 열 이름이 필요하다');
    if (doc.points.filter((p) => p.x != null && p.y != null).length < 2) fail('값이 있는 점이 둘 이상 필요하다');
  } else {
    doc.series = header.slice(1);
    if (!doc.series.length) fail('첫 열(범주) 다음에 값 열이 하나 이상 필요하다');
    if (doc.series.length > 4) fail('계열은 4개까지 — 더 많으면 그림을 나눈다');
    doc.cats = body.map((r) => r[0]);
    if (doc.cats.some((c) => !c)) fail('범주(첫 열)가 비었다');
    if (new Set(doc.cats).size !== doc.cats.length) fail('범주(첫 열)가 중복되었다');
    doc.table = body.map((r, k) => doc.series.map((s, j) => num(r[j + 1], `${k + 2}행 ${s}`)));
    if (doc.table.flat().every((v) => v == null)) fail('값이 하나도 없다');
    doc.numericX = kind === 'line' && doc.cats.every((c) => NUM.test(c));
    if (doc.numericX && doc.cats.some((c) => !Number.isFinite(Number(c)))) fail('꺾은선의 가로값은 유한한 숫자여야 한다');
    if (doc.numericX) for (let k = 1; k < doc.cats.length; k++) if (!(Number(doc.cats[k]) > Number(doc.cats[k - 1]))) fail('꺾은선의 수치 가로값은 커지는 순서여야 한다');
    if (!doc.x.title) doc.x.title = header[0];
  }
  if (kind === 'bar' && doc.range && (doc.range[0] > 0 || doc.range[1] < 0)) fail('막대의 값 축은 0을 포함해야 한다(막대 길이가 값에 비례하도록)');
  if (doc.stack) {
    if (doc.series.length < 2) fail('누적에는 값 열이 둘 이상 필요하다');
    if (doc.table.flat().some((v) => v != null && v < 0)) fail('누적 막대에는 음수를 넣지 않는다(쌓은 길이가 합을 뜻하지 않게 된다)');
    if (doc.lollipop) fail('누적과 롤리팝은 함께 쓰지 않는다');
    if (doc.stack === 'pct' && doc.range) fail('100% 누적은 세로범위를 0~100으로 고정한다');
  }
  if (doc.area && doc.series.length > 1) fail('면은 계열 하나에만 — 여럿을 겹쳐 칠하면 뒤 계열이 가려진다(누적 면은 지원하지 않는다)');
  for (const c of doc.callouts ?? []) if (doc.numericX ? !(NUM.test(c.at) && Number(c.at) >= Number(doc.cats[0]) && Number(c.at) <= Number(doc.cats.at(-1))) : !doc.cats.includes(c.at)) fail(`주석 자리가 가로축에 없다: ${c.at}`);
  if ((doc.callouts ?? []).length > 3) fail('주석은 셋까지 — 많으면 아무것도 강조하지 않는다');
  if (doc.callouts?.length && doc.horizontal) fail('가로 막대에는 주석 대신 강조·기준선을 쓴다');
  for (const h of doc.highlight) if (!doc.cats.includes(h)) fail(`강조할 범주가 자료에 없다: ${h}`);
  if (doc.highlight.length && doc.highlight.length >= doc.cats.length) fail('강조는 일부 범주만 — 모두 강조하면 강조가 아니다');
  if (doc.range) for (const r of doc.refs) if (r.v < doc.range[0] || r.v > doc.range[1]) fail(`기준선 ${r.v}이 세로범위 밖이다`);
  for (const mk of doc.marks) {
    if (doc.numericX ? !(NUM.test(mk.at) && Number(mk.at) >= Number(doc.cats[0]) && Number(mk.at) <= Number(doc.cats.at(-1))) : !doc.cats.includes(mk.at)) fail(`표지 자리가 가로축에 없다: ${mk.at}`);
  }
  return doc;
}

// ── 척도
function niceTicks(lo, hi, n = 5) {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) throw new Error('차트 범위는 유한한 숫자여야 한다');
  if (lo === hi) {
    const pad = Math.abs(lo) * 0.1 || 1;
    if (Number.isFinite(lo - pad)) lo -= pad;
    if (Number.isFinite(hi + pad)) hi += pad;
  }
  if (!(hi > lo) || !Number.isFinite(hi - lo)) throw new Error('차트 범위가 수치 척도로 표현할 수 있는 한계를 넘었다');
  const span = hi - lo, raw = span / n || span, mag = 10 ** Math.floor(Math.log10(raw)) || raw, e = raw / mag;
  const step = (e >= 7.5 ? 10 : e >= 3.5 ? 5 : e >= 2.25 ? 2.5 : e >= 1.5 ? 2 : 1) * mag;
  const a = Math.floor(lo / step + 1e-9) * step, b = Math.ceil(hi / step - 1e-9) * step, ticks = [];
  const count = Math.round((b - a) / step);
  if (!Number.isFinite(a) || !Number.isFinite(b) || !(step > 0) || !Number.isFinite(count) || count > 1000) throw new Error('차트 범위의 눈금을 유한한 수로 만들 수 없다');
  for (let i = 0; i <= count; i++) ticks.push(+(a + i * step).toPrecision(14));
  return { lo: a, hi: b, step, ticks };
}
function fixedTicks(lo, hi) {
  const t = niceTicks(lo, hi);
  return { lo, hi, step: t.step, ticks: t.ticks.filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9) };
}
// 눈금 간격의 실제 소수 자릿수 — 자릿수를 log10 으로 어림하면 0.25 간격의 3.25 가 「3.3」, 2.5 간격의 77.5 가 「78」로 찍혔다(2026-11-01)
const decimals = (step) => Math.min(4, (String(+step.toPrecision(12)).split('.')[1] ?? '').length);
export function fmt(v, step = 1) {
  if (v !== 0 && (Math.abs(v) < 0.0001 || Math.abs(v) >= 1e9)) return v.toExponential(2).replace(/\.?(0+)(?=e)/, '').replace('e+', 'e');
  const s = Math.abs(v).toFixed(decimals(step));
  const [a, b] = s.split('.');
  const g = Math.abs(v) >= 1000 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : a;
  return (v < 0 && +s !== 0 ? '-' : '') + g + (b ? '.' + b : '');
}
/** 막대 끝 값 — 자료에 적힌 자릿수 그대로. 축 눈금 간격으로 반올림했더니 -19.68 이 「-20」, 25.1 이 「25」로 찍혔다(2026-10-29). */
const fmtValue = (v) => fmt(v, 10 ** -Math.min(4, (String(v).split('.')[1] ?? '').length));
const lin = (d0, d1, r0, r1) => { const f = (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0); f.inv = (p) => d0 + ((p - r0) / (r1 - r0)) * (d1 - d0); f.domain = [d0, d1]; f.range = [r0, r1]; return f; };

// ── 배치
export function layoutChart(doc, T, H) {
  const { textWidth, wrap } = H;
  const fs = T.subSize, lh = fs * 1.35, W = Math.round(T.maxWidth || 640);
  const texts = [], marks = [], lines = [], rules = [], legend = [], callouts = [];
  const txt = (s, x, y, o = {}) => { const w = textWidth(s, o.size ?? fs); const anchor = o.anchor ?? 'start'; const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x; const t = { s, x, y, size: o.size ?? fs, weight: o.weight ?? 400, fill: o.fill ?? T.ink, anchor, role: o.role ?? 'text', ...(o.slot ? {slot:o.slot} : {}), ...(o.halo ? { halo: o.halo } : {}), box: { x: x0, y: y - (o.size ?? fs) * 0.82, w, h: (o.size ?? fs) * 1.05 } }; texts.push(t); return t; };
  const series = doc.kind === 'scatter' ? doc.groups.filter((g) => g !== '' || doc.groups.length > 1) : doc.series;
  let top = 6;
  // 범례: 계열이 둘 이상이면 언제나(색·무늬만으로 계열을 읽게 하지 않는다)
  if (series.length > 1) {
    let x = 0, row = 0;
    for (let k = 0; k < series.length; k++) {
      const name = series[k] || '(묶음 없음)', w = 22 + textWidth(name, fs) + 14;
      if (x && x + w > W) { x = 0; row++; }
      legend.push({ k, name, x, y: top + row * lh });
      x += w;
    }
    top += (Math.max(...legend.map((l) => l.y)) - top) + lh + 6;
    for (const l of legend) txt(l.name, l.x + 22, l.y + fs * 0.82, { role: 'legend', fill: T.ink });
  }
  const yLabel = (a) => a.title + (a.unit ? ` (${a.unit})` : '');
  const notes = [...doc.notes];
  const missing = doc.kind === 'scatter' ? doc.points.filter((p) => p.x == null || p.y == null).length : doc.table.flat().filter((v) => v == null).length;
  if (missing) notes.push(doc.kind === 'line' ? `결측 ${missing}개 — 선이 끊긴 곳은 자료 없음` : doc.kind === 'bar' ? `결측 ${missing}개 — 「없음」 표시는 자료 없음` : `결측 ${missing}개 — 값이 빠진 점은 그리지 않음`);
  const noteLines = notes.flatMap((n) => wrap(n, fs, W - 4));
  const valueDomain = (vals, range, zero) => {
    if (range) return fixedTicks(range[0], range[1]);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    return niceTicks(lo, hi);
  };
  let plot, yS, xS, yT, xT, band = null;
  // 누적: 범주마다 계열을 쌓는다 — 값 축은 합(100% 누적이면 0~100). 조각은 [아래 누적, 위 누적] 구간
  const stackTotals = doc.stack ? doc.table.map((row) => row.reduce((s, v) => s + (v ?? 0), 0)) : null;
  const stackPart = (i, j) => { const row = doc.table[i], k = doc.stack === 'pct' ? 100 / (stackTotals[i] || 1) : 1; let lo = 0; for (let q = 0; q < j; q++) lo += (row[q] ?? 0) * k; return [lo, lo + (row[j] ?? 0) * k, (row[j] ?? 0) * k]; };
  const vals = doc.kind === 'scatter' ? doc.points.filter((p) => p.y != null).map((p) => p.y) : doc.stack ? (doc.stack === 'pct' ? [0, 100] : [0, ...stackTotals]) : doc.table.flat().filter((v) => v != null);
  yT = valueDomain([...vals, ...doc.refs.map((r) => r.v)], doc.stack === 'pct' ? [0, 100] : doc.range, doc.zero);   // 기준선도 축 안에 든다
  const muted = (i) => doc.highlight.length > 0 && !doc.highlight.includes(doc.cats[i]);
  const yFmt = (v) => fmt(v, yT.step);
  if (doc.kind === 'bar' && doc.horizontal) {
    // 가로 막대: 범주 이름이 왼쪽, 값 축이 아래
    const catW = Math.min(W * 0.32, Math.max(...doc.cats.map((c) => textWidth(c, fs))) + 2);
    const catLines = doc.cats.map((c) => wrap(c, fs, catW));
    const m = doc.series.length, rowH = Math.max(m * 13 + 10, ...catLines.map((l) => l.length * lh + 8));
    if (doc.x.title) { txt(doc.x.title, 0, top + fs * 0.82, { weight: 700, role: 'title' }); top += lh + 4; }
    // 값 표시는 막대 끝 바깥에 붙는다 — 음수 막대의 값은 왼쪽으로 나가 범주 이름을 덮었다(낙폭 그래프, 2026-10-29).
    // 실제로 찍힐 값 글자의 폭만큼 양옆 자리를 비운다.
    const valueW = (pick) => Math.max(0, ...doc.table.flat().filter((v) => v != null && pick(v)).map((v) => textWidth(fmtValue(v), fs) + 4));
    const left = catW + 10 + (doc.values ? valueW((v) => v < 0) : 0);
    const right = 10 + (doc.values ? Math.max(valueW((v) => v >= 0), textWidth(yFmt(yT.hi), fs) / 2) : textWidth(yFmt(yT.hi), fs) / 2);
    plot = { x: left, y: top, w: W - left - right, h: rowH * doc.cats.length };
    xS = lin(yT.lo, yT.hi, plot.x, plot.x + plot.w);
    band = rowH;
    doc.cats.forEach((c, i) => catLines[i].forEach((l, j) => txt(l, catW + 2, plot.y + i * rowH + rowH / 2 - (catLines[i].length - 1) * lh / 2 + j * lh + fs * 0.36, { anchor: 'end', role: 'tick' })));
    for (const v of yT.ticks) { const x = xS(v); rules.push({ x1: x, y1: plot.y, x2: x, y2: plot.y + plot.h, stroke: v === 0 ? AXIS : GRID, w: v === 0 ? 1 : 0.5 }); txt(yFmt(v), x, plot.y + plot.h + 4 + fs * 0.82, { anchor: 'middle', role: 'tick' }); }
    const bh = doc.stack ? rowH - 10 : (rowH - 10) / m;
    if (doc.stack) doc.table.forEach((row, i) => row.forEach((v, j) => {
      if (v == null) return;
      const [lo, hi, part] = stackPart(i, j), y = plot.y + i * rowH + 5.5, a = xS(lo), b = xS(hi);
      marks.push({ type: 'bar', series: j, cat: i, value: hi, base: lo, raw: part, rect: { x: a, y, w: b - a, h: bh - 1 }, valueAxis: 'x', muted: muted(i) });
      const label = doc.stack === 'pct' ? `${Math.round(part)}%` : fmtValue(part);
      if (doc.values && textWidth(label, fs) + 6 <= b - a) txt(label, (a + b) / 2, y + bh / 2 + fs * 0.36, { anchor: 'middle', role: 'inside', fill: j < 2 ? '#ffffff' : '#1a1a1a', halo: j >= 2 ? '#ffffff' : null });
    }));
    else doc.table.forEach((row, i) => row.forEach((v, j) => {
      const y = plot.y + i * rowH + 5 + j * bh + 0.5;
      if (v == null) { txt('없음', xS(0) + 4, y + bh / 2 + fs * 0.36, { fill: SUB, role: 'missing' }); return; }
      const a = xS(Math.max(Math.min(0, yT.hi), yT.lo)), b = xS(v);
      marks.push({ type: 'bar', series: j, cat: i, value: v, rect: { x: Math.min(a, b), y, w: Math.abs(b - a), h: bh - 1 }, valueAxis: 'x', base: Math.max(Math.min(0, yT.hi), yT.lo), muted: muted(i) });
      if (doc.values) txt(fmtValue(v), v >= 0 ? b + 4 : b - 4, y + bh / 2 + fs * 0.36, { anchor: v >= 0 ? 'start' : 'end', role: 'value' });
    }));
    for (const r of doc.refs) { const x = xS(r.v); rules.push({ x1: x, y1: plot.y - 2, x2: x, y2: plot.y + plot.h, stroke: AXIS, w: 0.9, dash: '4 3' }); if (r.name) txt(r.name, x + 4, plot.y + fs * 0.9, { role: 'ref', weight: 700 }); }
    top = plot.y + plot.h + 4 + lh;
    if (yLabel(doc.y)) { txt(yLabel(doc.y), plot.x + plot.w, top + fs * 0.82 + 2, { anchor: 'end', weight: 700, role: 'title' }); top += lh + 2; }
  } else {
    // 세로 막대·꺾은선·산점도: 값 축 제목은 축 위에 가로로(돌린 글자를 쓰지 않는다)
    if (yLabel(doc.y)) { txt(yLabel(doc.y), 0, top + fs * 0.82, { weight: 700, role: 'title' }); top += lh + 4; }
    if (doc.values) top += lh;
    const tickW = Math.max(...yT.ticks.map((v) => textWidth(yFmt(v), fs)));
    const direct = doc.kind === 'line' && doc.series.length > 1 ? Math.max(...doc.series.map((s) => textWidth(s, fs))) + 12 : 0;
    const left = tickW + 8;
    // 기준선 이름은 그림 오른쪽 바깥에 선과 같은 높이로 — 그림 안에 두면 막대·선을 덮었다
    const refW = Math.max(0, ...doc.refs.filter((r) => r.name).map((r) => textWidth(r.name, fs) + 8));
    let right = 8 + Math.max(direct, refW);
    let xTicks = null;
    if (doc.kind === 'scatter') { const xs = doc.points.filter((p) => p.x != null).map((p) => p.x); xT = valueDomain(xs, doc.xRange, doc.zero); right = Math.max(right, textWidth(fmt(xT.hi, xT.step), fs) / 2 + 2); }
    else if (doc.numericX) { const first=Number(doc.cats[0]),last=Number(doc.cats.at(-1)); xT = first === last ? niceTicks(first,last) : { lo:first,hi:last }; right = Math.max(right, textWidth(doc.cats.at(-1), fs) / 2 + 2); }
    const pw = W - left - right;
    const n = doc.kind === 'scatter' ? 0 : doc.cats.length;
    const slot = n ? pw / n : 0;
    const catLines = n && !doc.numericX ? doc.cats.map((c) => wrap(c, fs, (doc.kind === 'bar' ? slot : pw / Math.max(1, n - 1)) - 6)) : [];
    const xLabH = (catLines.length ? Math.max(...catLines.map((l) => l.length)) : 1) * lh;
    const xTitleH = doc.x.title ? lh + 2 : 0, notesH = noteLines.length ? noteLines.length * lh + 6 : 0;
    const maxH = T.maxHeight || 900;
    let ph = Math.max(140, Math.min(300, Math.round(pw * 0.5)));
    // 음수 막대의 값은 막대 끝 아래에 붙는다 — 그 한 줄만큼 범주 이름을 내린다(값이 범주 이름을 덮었다, 2026-10-29).
    const axisLabelGap = Math.max(9, Math.ceil(fs * 0.8)) + (doc.kind === 'bar' && doc.values && vals.some((v) => v < 0) ? lh : 0);
    const total = (p) => top + p + axisLabelGap + xLabH + xTitleH + notesH + 4;
    if (total(ph) > maxH) ph = Math.max(80, maxH - (total(ph) - ph));
    plot = { x: left, y: top, w: pw, h: ph };
    yS = lin(yT.lo, yT.hi, plot.y + plot.h, plot.y);
    for (const v of yT.ticks) { const y = yS(v); rules.push({ x1: plot.x, y1: y, x2: plot.x + plot.w, y2: y, stroke: v === 0 || (v === yT.lo && yT.lo > 0) ? AXIS : GRID, w: v === 0 ? 1 : 0.5 }); txt(yFmt(v), plot.x - 6, y + fs * 0.36, { anchor: 'end', role: 'tick' }); }
    if (yT.lo > 0 || yT.hi < 0) notes.length, noteLines.unshift(...wrap(`세로축은 ${yFmt(yT.lo)}에서 시작 — 0 기준선이 아니다`, fs, W - 4));
    const yBase = plot.y + plot.h + axisLabelGap;
    if (doc.kind === 'bar') {
      xS = (i) => plot.x + slot * (i + 0.5); band = slot;
      const m = doc.series.length, inner = slot * 0.72, bw = inner / m;
      doc.cats.forEach((c, i) => catLines[i].forEach((l, j) => txt(l, xS(i), yBase + fs * 0.82 + j * lh, { anchor: 'middle', role: 'tick', slot: [plot.x + slot * i, plot.x + slot * (i + 1)] })));
      const base = Math.max(Math.min(0, yT.hi), yT.lo);
      if (doc.stack) doc.table.forEach((row, i) => row.forEach((v, j) => {
        if (v == null) return;
        const [lo, hi, part] = stackPart(i, j), x = xS(i) - inner / 2 + 0.5, a = yS(lo), b = yS(hi);
        marks.push({ type: 'bar', series: j, cat: i, value: hi, base: lo, raw: part, rect: { x, y: b, w: inner - 1, h: a - b }, valueAxis: 'y', muted: muted(i) });
        const label = doc.stack === 'pct' ? `${Math.round(part)}%` : fmtValue(part);
        if (doc.values && a - b >= fs + 4 && textWidth(label, fs) + 4 <= inner) txt(label, x + (inner - 1) / 2, (a + b) / 2 + fs * 0.36, { anchor: 'middle', role: 'inside', fill: j < 2 ? '#ffffff' : '#1a1a1a', halo: j >= 2 ? '#ffffff' : null });
      }));
      else doc.table.forEach((row, i) => row.forEach((v, j) => {
        const x = xS(i) - inner / 2 + j * bw + 0.5;
        if (v == null) { txt('없음', x + (bw - 1) / 2, yS(base) - 4, { anchor: 'middle', fill: SUB, role: 'missing' }); return; }
        const a = yS(base), b = yS(v);
        marks.push({ type: 'bar', series: j, cat: i, value: v, rect: { x, y: Math.min(a, b), w: bw - 1, h: Math.abs(b - a) }, valueAxis: 'y', base, muted: muted(i) });
        if (doc.values) txt(fmtValue(v), x + (bw - 1) / 2, v >= 0 ? b - 4 : b + fs + 2, { anchor: 'middle', role: 'value' });
      }));
    } else if (doc.kind === 'line') {
      if (doc.numericX) {
        xS = lin(xT.lo, xT.hi, plot.x, plot.x + plot.w);
        xTicks = doc.cats.length <= 12 ? doc.cats.map((c) => [Number(c), c]) : niceTicks(xT.lo, xT.hi, 8).ticks.filter((v) => v >= xT.lo && v <= xT.hi).map((v) => [v, String(v)]);
        for (const [v, s] of xTicks) txt(s, xS(v), yBase + fs * 0.82, { anchor: 'middle', role: 'tick' });
      } else {
        const step = n > 1 ? pw / (n - 1) : 0, pos = (i) => (n > 1 ? plot.x + step * i : plot.x + pw / 2);
        xS = pos;
        doc.cats.forEach((c, i) => catLines[i].forEach((l, j) => txt(l, pos(i), yBase + fs * 0.82 + j * lh, { anchor: 'middle', role: 'tick' })));
      }
      const xOf = (i) => (doc.numericX ? xS(Number(doc.cats[i])) : xS(i));
      doc.series.forEach((s, j) => {
        let run = [];
        const flush = () => { if (run.length) lines.push({ series: j, pts: run }); run = []; };
        doc.table.forEach((row, i) => {
          const v = row[j];
          if (v == null) { flush(); return; }
          const p = [xOf(i), yS(v)]; run.push(p);
          marks.push({ type: 'point', series: j, cat: i, value: v, x: p[0], y: p[1], xValue: doc.numericX ? Number(doc.cats[i]) : null });
        });
        flush();
      });
      // 계열이 둘 이상이면 선 끝에 이름을 직접 붙인다(범례와 함께) — 끝점끼리 가까우면 위아래로 민다
      if (direct) {
        const ends = doc.series.flatMap((s, j) => { const last = marks.filter((m) => m.series === j).at(-1); return last ? [{ j, s, y: last.y, x: last.x }] : []; }).sort((a, b) => a.y - b.y);
        for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < lh) ends[k].y = ends[k - 1].y + lh;
        for (const e of ends) txt(e.s, plot.x + plot.w + 6, e.y + fs * 0.36, { role: 'direct' });
      }
    } else {
      xS = lin(xT.lo, xT.hi, plot.x, plot.x + plot.w);
      for (const v of xT.ticks) { const x = xS(v); rules.push({ x1: x, y1: plot.y, x2: x, y2: plot.y + plot.h, stroke: GRID, w: 0.5 }); txt(fmt(v, xT.step), x, yBase + fs * 0.82, { anchor: 'middle', role: 'tick' }); }
      doc.points.forEach((p, i) => {
        if (p.x == null || p.y == null) return;
        const g = Math.max(0, series.indexOf(p.group));
        // 거품: 면적이 크기에 비례(반지름은 제곱근) — 가장 큰 거품 반지름 16px
        const r = doc.bubble && p.size != null ? Math.max(1.5, 16 * Math.sqrt(p.size / (Math.max(...doc.points.map((q) => q.size ?? 0)) || 1))) : null;
        marks.push({ type: 'point', series: g, cat: i, value: p.y, xValue: p.x, x: xS(p.x), y: yS(p.y), name: p.name, ...(r ? { r, size: p.size } : {}) });
      });
      if (doc.names) {
        // 이름은 점 둘레 네 자리 중 다른 글자·점을 덮지 않는 곳에(없으면 check 가 결함으로 센다)
        const pts = marks.filter((m) => m.type === 'point');
        for (const m of pts) {
          const g = (m.r ?? 3) + 3;   // 거품이면 반지름만큼 비켜 놓는다
          const w = textWidth(m.name, fs), cands = [[m.x + g, m.y + fs * 0.36, 'start'], [m.x - g, m.y + fs * 0.36, 'end'], [m.x, m.y - g - 1, 'middle'], [m.x, m.y + fs + g - 1, 'middle']];
          let best = null;
          for (const [x, y, anchor] of cands) {
            const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x, box = { x: x0, y: y - fs * 0.82, w, h: fs * 1.05 };
            const hits = texts.filter((t) => H.rectHit(t.box, box)).length + pts.filter((o) => (o !== m || m.r) && H.rectHit({ x: o.x - (o.r ?? 4) * 0.7, y: o.y - (o.r ?? 4) * 0.7, w: (o.r ?? 4) * 1.4, h: (o.r ?? 4) * 1.4 }, box)).length + (box.x < plot.x || box.x + box.w > plot.x + plot.w || box.y < plot.y - 2 ? 1 : 0);
            if (!best || hits < best.hits) best = { x, y, anchor, hits };
            if (!hits) break;
          }
          txt(m.name, best.x, best.y, { anchor: best.anchor, role: 'name' });
        }
      }
    }
    // 기준선(가로 점선, 이름은 오른쪽 끝 위)과 표지(세로 점선, 이름은 그림 위쪽 안)
    for (const r of doc.refs) { const y = yS(r.v); rules.push({ x1: plot.x, y1: y, x2: plot.x + plot.w, y2: y, stroke: AXIS, w: 0.9, dash: '4 3' }); if (r.name) txt(r.name, plot.x + plot.w + 6, y + fs * 0.36, { role: 'ref', weight: 700 }); }
    for (const mk of doc.marks) {
      const x = doc.numericX ? xS(Number(mk.at)) : xS(doc.cats.indexOf(mk.at));
      rules.push({ x1: x, y1: plot.y, x2: x, y2: plot.y + plot.h, stroke: SUB, w: 0.8, dash: '2 3' });
      txt(mk.name, x + 4, plot.y + fs * 0.9, { role: 'ref' });
    }
    // 산점도 세로기준: 기준선(가로)과 함께 쓰면 사분면 십자선이 된다
    for (const r of doc.xrefs ?? []) { const x = xS(r.v); rules.push({ x1: x, y1: plot.y, x2: x, y2: plot.y + plot.h, stroke: AXIS, w: 0.9, dash: '4 3' }); if (r.name) txt(r.name, x + 4, plot.y + fs * 0.9, { role: 'ref', weight: 700 }); }
    // 말풍선 주석: 점(꺾은선은 첫 계열의 점, 막대는 그 범주의 가장 높은 막대 끝) 옆 빈자리에 문장, 문장에서 점까지 화살
    for (const c of doc.callouts ?? []) {
      const i = doc.numericX ? doc.cats.findIndex((x) => Number(x) === Number(c.at)) : doc.cats.indexOf(c.at);
      const at = doc.kind === 'line' ? marks.find((mk) => mk.type === 'point' && mk.series === 0 && mk.cat === i) : marks.filter((mk) => mk.type === 'bar' && mk.cat === i).sort((a, b) => a.rect.y - b.rect.y)[0];
      if (!at) continue;
      const px = at.type === 'point' ? at.x : at.rect.x + at.rect.w / 2, py = at.type === 'point' ? at.y : at.rect.y;
      const lines2 = wrap(c.text, fs, 130), tw = Math.max(...lines2.map((s) => textWidth(s, fs))), th = lines2.length * lh;
      const cands = [[px + 16, py - 22 - th], [px - 16 - tw, py - 22 - th], [px + 16, py + 18], [px - 16 - tw, py + 18], [px + 16, py - th / 2], [px - 16 - tw, py - th / 2]];
      let best = null;
      for (const [x, y] of cands) {
        const box = { x, y, w: tw, h: th };
        const hits = texts.filter((t) => H.rectHit(t.box, box)).length + marks.filter((mk) => H.rectHit(mk.rect ?? { x: mk.x - 4, y: mk.y - 4, w: 8, h: 8 }, box)).length + (x < plot.x || x + tw > W || y < 0 ? 1 : 0);
        if (!best || hits < best.hits) best = { x, y, hits };
        if (!hits) break;
      }
      lines2.forEach((s, k) => txt(s, best.x, best.y + fs * 0.86 + k * lh, { role: 'callout', weight: 700 }));
      const ax = best.x > px ? best.x - 3 : best.x + tw + 3, ay = Math.max(best.y, Math.min(best.y + th, py));
      const d = Math.hypot(px - ax, py - ay) || 1;
      callouts.push({ x1: ax, y1: ay, x2: px - ((px - ax) / d) * 5, y2: py - ((py - ay) / d) * 5 });
    }
    if (doc.kind !== 'bar' || true) rules.push({ x1: plot.x, y1: plot.y + plot.h, x2: plot.x + plot.w, y2: plot.y + plot.h, stroke: AXIS, w: yT.lo === 0 || doc.kind !== 'bar' ? 1 : 0.5, axis: true });
    top = yBase + xLabH;
    if (doc.x.title) { txt(yLabel(doc.x), plot.x + plot.w / 2, top + fs * 0.82 + 2, { anchor: 'middle', weight: 700, role: 'title' }); top += xTitleH; }
  }
  if (noteLines.length) { top += 6; noteLines.forEach((l, k) => txt(l, 0, top + fs * 0.82 + k * lh, { fill: SUB, role: 'note' })); top += noteLines.length * lh; }
  const L = { doc, T, pro: 'chart', W, H: Math.ceil(top + 6), plot, yS, xS, yT, xT, band, texts, marks, lines, rules, legend, missing, callouts, maxSize: doc.bubble ? Math.max(...doc.points.map((q) => q.size ?? 0)) : null, boxes: new Map(), edges: [], clusters: [], X: [], Y: [], colW: [], rowH: [] };
  return L;
}

// ── 그림
function marker(shape, x, y, k, fill) {
  const r = 3.2, f = k % 2 ? '#ffffff' : fill;
  if (shape === 'circle') return `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${fill}" stroke-width="1.1"/>`;
  if (shape === 'square') return `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" fill="${f}" stroke="${fill}" stroke-width="1.1"/>`;
  if (shape === 'triangle') return `<path d="M${x},${y - r * 1.2} L${x + r * 1.15},${y + r * 0.85} L${x - r * 1.15},${y + r * 0.85} Z" fill="${f}" stroke="${fill}" stroke-width="1.1"/>`;
  return `<path d="M${x},${y - r * 1.3} L${x + r * 1.3},${y} L${x},${y + r * 1.3} L${x - r * 1.3},${y} Z" fill="${f}" stroke="${fill}" stroke-width="1.1"/>`;
}
export function renderChart(L, H) {
  const { esc, r1 } = H, T = L.T, id = 'ch' + H.nextId();
  let s = `<defs><pattern id="${id}h" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(45)"><rect width="4" height="4" fill="#ffffff"/><line x1="0" y1="0" x2="0" y2="4" stroke="#333333" stroke-width="1.3"/></pattern></defs>`;
  const fill = (k) => BAR_FILL[k].replace('url(#HATCH)', `url(#${id}h)`);
  for (const r of L.rules.filter((r) => !r.axis && r.stroke === GRID)) s += `<line x1="${r1(r.x1)}" y1="${r1(r.y1)}" x2="${r1(r.x2)}" y2="${r1(r.y2)}" stroke="${r.stroke}" stroke-width="${r.w}"/>`;
  const D = L.doc;
  for (const m of L.marks.filter((m) => m.type === 'bar')) {
    if (D.lollipop) {   // 롤리팝: 기준에서 값까지 가는 선 + 끝의 원 — 항목이 많을 때 잉크를 줄인다
      const vert = m.valueAxis === 'y', cx = vert ? m.rect.x + m.rect.w / 2 : (m.value >= m.base ? m.rect.x + m.rect.w : m.rect.x), cy = vert ? (m.value >= m.base ? m.rect.y : m.rect.y + m.rect.h) : m.rect.y + m.rect.h / 2;
      const bx = vert ? cx : (m.value >= m.base ? m.rect.x : m.rect.x + m.rect.w), by = vert ? (m.value >= m.base ? m.rect.y + m.rect.h : m.rect.y) : cy;
      s += `<line x1="${r1(bx)}" y1="${r1(by)}" x2="${r1(cx)}" y2="${r1(cy)}" stroke="#1a1a1a" stroke-width="1.4"${m.muted ? ' stroke-opacity="0.35"' : ''}/><circle cx="${r1(cx)}" cy="${r1(cy)}" r="4.5" fill="${m.series ? '#ffffff' : '#1a1a1a'}" stroke="#1a1a1a" stroke-width="1.4"${m.muted ? ' opacity="0.35"' : ''}/>`;
      continue;
    }
    s += `<rect x="${r1(m.rect.x)}" y="${r1(m.rect.y)}" width="${r1(Math.max(0, m.rect.w))}" height="${r1(Math.max(0, m.rect.h))}" fill="${fill(m.series)}"${m.muted ? ' fill-opacity="0.32"' : ''} stroke="${D.stack ? '#ffffff' : '#1a1a1a'}" stroke-width="${D.stack ? 1 : m.series === 0 ? 0 : 0.6}"${m.muted && m.series ? ' stroke-opacity="0.4"' : ''}/>`;
  }
  // 면: 첫 계열 아래를 옅게 칠한다(기준선까지). 계단: 값이 다음 자리까지 유지되다 뚝 바뀐다(요율·법정 기준처럼)
  if (D.area) for (const ln of L.lines) { const base = L.yS(L.yT.lo > 0 ? L.yT.lo : L.yT.hi < 0 ? L.yT.hi : 0); s += `<path d="M${r1(ln.pts[0][0])},${r1(base)} ${ln.pts.map((p) => 'L' + r1(p[0]) + ',' + r1(p[1])).join(' ')} L${r1(ln.pts.at(-1)[0])},${r1(base)} Z" fill="#1a1a1a" fill-opacity="0.12"/>`; }
  for (const r of L.rules.filter((r) => r.axis || r.stroke !== GRID)) s += `<line x1="${r1(r.x1)}" y1="${r1(r.y1)}" x2="${r1(r.x2)}" y2="${r1(r.y2)}" stroke="${r.stroke}" stroke-width="${r.w}"${r.dash ? ` stroke-dasharray="${r.dash}"` : ''}/>`;
  const pathOf = (pts) => (D.step ? pts.map((p, i) => (i ? `H${r1(p[0])} V${r1(p[1])}` : `M${r1(p[0])},${r1(p[1])}`)).join(' ') : pts.map((p, i) => (i ? 'L' : 'M') + r1(p[0]) + ',' + r1(p[1])).join(' '));
  for (const ln of L.lines) s += `<path d="${pathOf(ln.pts)}" fill="none" stroke="#1a1a1a" stroke-width="1.6" stroke-linejoin="round"${DASH[ln.series] ? ` stroke-dasharray="${DASH[ln.series]}"` : ''}/>`;
  const pointFill = D.kind === 'scatter' && L.legend.length === 0 ? '#333333' : '#1a1a1a';
  for (const m of L.marks.filter((m) => m.type === 'point')) s += m.r ? `<circle cx="${r1(m.x)}" cy="${r1(m.y)}" r="${r1(m.r)}" fill="${['#1a1a1a', '#777777', '#ffffff', '#bbbbbb'][m.series]}" fill-opacity="${m.series === 2 ? 1 : 0.28}" stroke="#1a1a1a" stroke-width="0.9"/>` : marker(MARK[m.series], r1(m.x), r1(m.y), D.kind === 'line' ? 0 : m.series, pointFill);
  for (const c of L.callouts ?? []) s += `<line x1="${r1(c.x1)}" y1="${r1(c.y1)}" x2="${r1(c.x2)}" y2="${r1(c.y2)}" stroke="#1a1a1a" stroke-width="0.9"/><circle cx="${r1(c.x2)}" cy="${r1(c.y2)}" r="1.6" fill="#1a1a1a"/>`;
  for (const l of L.legend) {
    const y = l.y + T.subSize * 0.5;
    if (L.doc.kind === 'bar') s += `<rect x="${r1(l.x)}" y="${r1(y - 5)}" width="16" height="10" fill="${fill(l.k)}" stroke="#1a1a1a" stroke-width="${l.k === 0 ? 0 : 0.6}"/>`;
    else if (L.doc.kind === 'line') s += `<line x1="${r1(l.x)}" y1="${r1(y)}" x2="${r1(l.x + 18)}" y2="${r1(y)}" stroke="#1a1a1a" stroke-width="1.6"${DASH[l.k] ? ` stroke-dasharray="${DASH[l.k]}"` : ''}/>` + marker(MARK[l.k], r1(l.x + 9), r1(y), 0, '#1a1a1a');
    else s += marker(MARK[l.k], r1(l.x + 8), r1(y), l.k, '#1a1a1a');
  }
  // halo: 빗금·짙은 면 위 글자에 흰 테두리를 먼저 칠해 무늬가 글자를 끊지 않게
  for (const t of L.texts) s += `<text x="${r1(t.x)}" y="${r1(t.y)}" font-size="${t.size}" fill="${t.fill}"${t.weight !== 400 ? ` font-weight="${t.weight}"` : ''}${t.anchor !== 'start' ? ` text-anchor="${t.anchor}"` : ''}${t.halo ? ` stroke="${t.halo}" stroke-width="3" paint-order="stroke" stroke-linejoin="round"` : ''}>${esc(t.s)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(L.W)}" height="${Math.ceil(L.H)}" viewBox="0 0 ${Math.ceil(L.W)} ${Math.ceil(L.H)}" font-family="${esc(T.font)}">${s}</svg>`;
}

// ── 검사: 그림 좌표를 값으로 되돌려 원자료와 대조하고, 글자 충돌·잘림·축 방향을 센다
export function checkChart(L, H) {
  const { rectHit, textWidth } = H;
  let dataMismatch = 0, labelOverlap = 0, tickOverlap = 0, clipped = 0;
  const tol = (d) => Math.abs(d[1] - d[0]) * 0.005;
  for (const m of L.marks) {
    if (m.type === 'bar') {
      const S = m.valueAxis === 'y' ? L.yS : L.xS;
      const end = m.valueAxis === 'y' ? (m.value >= m.base ? m.rect.y : m.rect.y + m.rect.h) : (m.value >= m.base ? m.rect.x + m.rect.w : m.rect.x);
      const start = m.valueAxis === 'y' ? (m.value >= m.base ? m.rect.y + m.rect.h : m.rect.y) : (m.value >= m.base ? m.rect.x : m.rect.x + m.rect.w);
      if (Math.abs(S.inv(end) - m.value) > tol(S.domain) || Math.abs(S.inv(start) - m.base) > tol(S.domain)) dataMismatch++;
    } else {
      if (Math.abs(L.yS.inv(m.y) - m.value) > tol(L.yS.domain)) dataMismatch++;
      if (m.xValue != null && L.xS.inv && Math.abs(L.xS.inv(m.x) - m.xValue) > tol(L.xS.domain)) dataMismatch++;
    }
  }
  // 값 축 방향: 큰 값이 위(가로 막대는 오른쪽)
  const axisInverted = L.yS ? (L.yS(L.yT.hi) < L.yS(L.yT.lo) ? 0 : 1) : (L.xS(L.yT.hi) > L.xS(L.yT.lo) ? 0 : 1);
  const outOfDomain = L.marks.filter((m) => m.value < L.yT.lo - 1e-9 || m.value > L.yT.hi + 1e-9 || (m.xValue != null && L.xT && (m.xValue < L.xT.lo - 1e-9 || m.xValue > L.xT.hi + 1e-9))).length;
  const ts = L.texts;
  for (let i = 0; i < ts.length; i++) {
    const a = ts[i];
    if (a.box.x < -0.5 || a.box.y < -0.5 || a.box.x + a.box.w > L.W + 0.5 || a.box.y + a.box.h > L.H + 0.5) clipped++;
    if (a.slot && (a.box.x < a.slot[0] - 1 || a.box.x + a.box.w > a.slot[1] + 1)) tickOverlap++;
    for (let j = i + 1; j < ts.length; j++) if (rectHit(a.box, ts[j].box, -0.5)) { if (a.role === 'tick' && ts[j].role === 'tick') tickOverlap++; else labelOverlap++; }
  }
  // 값·이름 글자가 막대·점을 덮지 않는가
  // 거품: 반지름을 크기로 되돌려 대조(면적 비례 — 반지름은 제곱근). 최소 반지름 1.5px 로 올린 작은 거품은 뺀다
  for (const m of L.marks) if (m.r && m.r > 1.5 + 1e-9 && Math.abs((m.r / 16) ** 2 * L.maxSize - m.size) > L.maxSize * 0.01) dataMismatch++;
  for (const t of ts.filter((t) => ['value', 'name', 'legend', 'ref', 'callout'].includes(t.role))) for (const m of L.marks) {
    const rr = m.r ? m.r * 0.7 : 3.5;   // 거품은 반지름 안쪽 사각(원과 글자 상자 겹침의 보수 어림)
    const box = m.type === 'bar' ? m.rect : { x: m.x - rr, y: m.y - rr, w: 2 * rr, h: 2 * rr };
    if (rectHit(t.box, box, -0.5)) labelOverlap++;
  }
  return { marks: L.marks.length, series: L.legend.length || 1, missing: L.missing, dataMismatch, axisInverted, outOfDomain, tickOverlap, labelOverlap, clipped,
    yDomain: [L.yT.lo, L.yT.hi], zeroBaseline: L.yT.lo <= 0 && L.yT.hi >= 0,
    defects: dataMismatch + axisInverted + outOfDomain + tickOverlap + labelOverlap + clipped, _tw: textWidth && 0 };
}

export function geometryChart(L) {
  return { plot: L.plot, yDomain: [L.yT.lo, L.yT.hi], yTicks: L.yT.ticks, xDomain: L.xT ? [L.xT.lo, L.xT.hi] : null,
    marks: L.marks.map((m) => ({ ...m })), lines: L.lines, legend: L.legend.map(({ k, name, x, y }) => ({ k, name, x, y })),
    texts: L.texts.map(({ s, role, box }) => ({ text: s, role, ...box })) };
}
