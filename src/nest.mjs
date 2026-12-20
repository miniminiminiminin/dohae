// 포함 구조도 — 들여쓰기로 적은 나무를 「상자 안의 상자」로 그린다. 화살표가 없다: 안에 든다는 것만 말한다.
// 흐름도로 그린 구성(등기기록 → 표제부 → 갑구)은 「흐른다」로 읽혔다(2026-11-01 원고 점검). 구성·소속·포섭은 이 형태다.
//
//   도해 포함
//   집합건물 등기기록
//     1동 건물 표제부 | 대지권의 목적인 토지
//     전유부분
//       표제부 | 대지권의 종류·비율
//       갑구 | 소유권 !
//   토지 등기기록
//     대지권이라는 뜻
//
// 들여쓰기 한 단 = 한 겹. 「본문 | 보조」, 끝의 ` !` 는 강조. 형제는 판면 폭 안에서 가로로 놓고, 넘치면 다음 줄로 내린다.
// 한 줄에 놓인 형제는 줄 폭을 나눠 가져 오른쪽 끝이 맞는다. 면 농도는 겹마다 번갈아(회색·흰색) 바뀐다 — 수량이 아니다.

const PAD = 9, GAP = 10, MAX_DEPTH = 4;
const FILLS = ['#f2f2f2', '#ffffff'];

export function addNestLine(doc, raw) {
  const fail = (m) => { throw new Error(`도해 nest: ${m}`); };
  const indent = raw.match(/^[ \t]*/)[0].replace(/\t/g, '  ').length;
  let text = raw.trim();
  const em = /\s!$/.test(text);
  if (em) text = text.replace(/\s*!$/, '');
  const bar = text.indexOf('|');
  const body = (bar < 0 ? text : text.slice(0, bar)).trim(), basis = bar < 0 ? '' : text.slice(bar + 1).trim();
  if (!body) fail(`빈 항목: ${raw.trim()}`);
  const stack = doc.nestStack;
  while (stack.length && stack.at(-1).indent >= indent) stack.pop();
  if (stack.length >= MAX_DEPTH) fail(`${MAX_DEPTH}겹 넘는 포함은 지원하지 않습니다 — 그림을 나눕니다`);
  const node = { id: `n${doc.nestCount++}`, text: body, basis, em, children: [], depth: stack.length };
  (stack.length ? stack.at(-1).node.children : doc.roots).push(node);
  stack.push({ indent, node });
}

export function finishNest(doc) {
  const all = []; const walk = (n) => { all.push(n); n.children.forEach(walk); }; doc.roots.forEach(walk);
  if (all.length < 2) throw new Error('도해 nest: 항목이 둘 이상 필요합니다');
  if (!all.some((n) => n.children.length)) throw new Error('도해 nest: 안에 든 항목이 없습니다 — 들여 써서 포함을 적습니다(나열이면 목록이 낫다)');
  return { kind: 'nest', pro: 'nest', theme: doc.theme, roots: doc.roots, count: all.length };
}

// ── 배치: 아래에서 위로 자연 크기를 재고, 위에서 아래로 줄 폭을 나눠 준다
export function layoutNest(doc, T, H) {
  const { textWidth, wrap } = H;
  const maxW = Math.round(T.maxWidth || 640) - 2;   // 캔버스 양옆 1px 여유
  const lh = (n) => n * T.lineH;
  const textOf = (n, w) => ({ textLines: n.text.split('\n').flatMap((l) => wrap(l.trim(), T.size, w)), basisLines: n.basis ? wrap(n.basis, T.subSize, w) : [] });
  const linesW = (t) => Math.max(...t.textLines.map((s) => textWidth(s, T.size)), ...t.basisLines.map((s) => textWidth(s, T.subSize)), 2 * T.size);
  const linesH = (t) => t.textLines.length * lh(T.size) + t.basisLines.length * lh(T.subSize) + (t.basisLines.length ? 3 : 0);

  function measure(n, avail) {
    if (!n.children.length) {
      const t = textOf(n, Math.min(T.maxTextEm * T.size, avail - 2 * T.padX));
      return { n, leaf: true, ...t, w: Math.min(avail, linesW(t) + 2 * T.padX), h: linesH(t) + 2 * T.padY };
    }
    const inner = avail - 2 * PAD;
    const head = textOf(n, inner);
    const kids = n.children.map((c) => measure(c, inner));
    const rows = []; let cur = [], cw = 0;
    for (const k of kids) { if (cur.length && cw + GAP + k.w > inner) { rows.push(cur); cur = []; cw = 0; } cur.push(k); cw += (cur.length > 1 ? GAP : 0) + k.w; }
    rows.push(cur);
    const rowW = Math.max(...rows.map((r) => r.reduce((s, k) => s + k.w, 0) + GAP * (r.length - 1)));
    const headH = linesH(head) + 7;
    const rowsH = rows.reduce((s, r) => s + Math.max(...r.map((k) => k.h)), 0) + GAP * (rows.length - 1);
    return { n, leaf: false, ...head, headH, rows, w: Math.min(avail, Math.max(rowW, linesW(head)) + 2 * PAD), h: PAD * 0.8 + headH + rowsH + PAD };
  }
  const boxes = [];
  // 줄 폭을 자연 폭 비율로 나눠 오른쪽 끝을 맞춘다. 늘어난 안쪽 상자는 제 줄을 다시 나눈다(높이는 자연 높이 그대로 — 넓어지면 줄이 줄 뿐이다)
  function place(m, x, y, w, h, parent) {
    const box = { id: m.n.id, node: m.n, x, y, w, h, depth: m.n.depth, parent, leaf: m.leaf, textLines: m.textLines, basisLines: m.basisLines };
    boxes.push(box);
    if (m.leaf) {
      const t = textOf(m.n, Math.min(T.maxTextEm * T.size, w - 2 * T.padX));
      if (linesH(t) + 2 * T.padY <= h + 0.1) Object.assign(box, t);
      return;
    }
    let yy = y + PAD * 0.8 + m.headH;
    const inner = w - 2 * PAD;
    for (const row of m.rows) {
      const nat = row.reduce((s, k) => s + k.w, 0), extra = Math.max(0, inner - nat - GAP * (row.length - 1));
      const rh = Math.max(...row.map((k) => k.h));
      let xx = x + PAD;
      for (const k of row) { const kw = k.w + extra * (k.w / nat); place(k, xx, yy, kw, rh, m.n.id); xx += kw + GAP; }
      yy += rh + GAP;
    }
  }
  const top = { n: { id: '__top', children: doc.roots, depth: -1 }, leaf: false };
  const roots = doc.roots.map((r) => measure(r, maxW));
  const rows = []; let cur = [], cw = 0;
  for (const k of roots) { if (cur.length && cw + GAP + k.w > maxW) { rows.push(cur); cur = []; cw = 0; } cur.push(k); cw += (cur.length > 1 ? GAP : 0) + k.w; }
  rows.push(cur);
  const W = Math.max(...rows.map((r) => r.reduce((s, k) => s + k.w, 0) + GAP * (r.length - 1)));
  let y = 1;
  for (const row of rows) {
    const nat = row.reduce((s, k) => s + k.w, 0), extra = Math.max(0, W - nat - GAP * (row.length - 1)), rh = Math.max(...row.map((k) => k.h));
    let x = 1;
    for (const k of row) { const kw = k.w + extra * (k.w / nat); place(k, x, y, kw, rh, null); x += kw + GAP; }
    y += rh + GAP;
  }
  void top;
  return { doc, T, pro: 'nest', W: Math.ceil(W + 2), H: Math.ceil(y - GAP + 2), nest: boxes, boxes: new Map(), edges: [], clusters: [], X: [], Y: [], colW: [], rowH: [] };
}

function textBlock(T, b, H) {
  const { esc, r1 } = H;
  const lines = [...b.textLines.map((l) => [l, T.size, b.leaf ? (b.node.em ? T.em.text : T.step.text) : T.ink, b.leaf ? (b.node.em ? 700 : 400) : 700]),
    ...b.basisLines.map((l) => [l, T.subSize, T.sub, 400])];
  const total = b.textLines.length * T.size * T.lineH + b.basisLines.length * T.subSize * T.lineH + (b.basisLines.length ? 3 : 0);
  let y = b.leaf ? b.y + (b.h - total) / 2 : b.y + PAD * 0.8, out = '';
  const x = b.leaf ? b.x + b.w / 2 : b.x + PAD, anchor = b.leaf ? 'middle' : 'start';
  lines.forEach(([l, sz, col, wt], i) => {
    if (i === b.textLines.length && b.basisLines.length) y += 3;
    y += sz * T.lineH;
    out += `<text x="${r1(x)}" y="${r1(y - sz * (T.lineH - 1) / 2 - sz * 0.18)}" font-size="${sz}" fill="${col}"${wt !== 400 ? ` font-weight="${wt}"` : ''}${anchor === 'middle' ? ' text-anchor="middle"' : ''}>${esc(l)}</text>`;
  });
  return out;
}

const fillOf = (T, b) => (b.leaf ? (b.node.em ? T.em.fill : T.step.fill) : FILLS[b.depth % 2]);

export function renderNest(L, H) {
  const { esc, r1 } = H, T = L.T;
  let s = '';
  for (const b of L.nest) {
    const sw = b.leaf ? (b.node.em ? T.em.sw ?? T.strokeW : T.strokeW) : T.strokeW;
    s += `<g data-id="${esc(b.id)}"><rect x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(b.h)}" rx="${T.radius}" fill="${fillOf(T, b)}" stroke="${T.step.stroke}" stroke-width="${sw}"/>${textBlock(T, b, H)}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L.W}" height="${L.H}" viewBox="0 0 ${L.W} ${L.H}" font-family="${esc(T.font)}">${s}</svg>`;
}

export function drawioNest(L, H) {
  const { esc, r1 } = H, T = L.T;
  let cells = '<mxCell id="0"/><mxCell id="1" parent="0"/>';
  for (const b of L.nest) {
    const val = esc(b.node.text) + (b.node.basis ? `<br><font style="font-size:${T.subSize}px" color="${T.sub}">${esc(b.node.basis)}</font>` : '');
    const style = b.leaf ? `rounded=1;arcSize=4;whiteSpace=wrap;html=1;${b.node.em ? 'fontStyle=1;' : ''}` : `rounded=1;arcSize=2;whiteSpace=wrap;html=1;verticalAlign=top;align=left;spacingLeft=${PAD - 2};spacingTop=2;fontStyle=1;container=1;`;
    cells += `<mxCell id="n_${esc(b.id)}" value="${esc(val)}" style="${style}fillColor=${fillOf(T, b)};strokeColor=${T.step.stroke};fontColor=${T.ink};fontFamily=NanumGothic;fontSize=${T.size};" vertex="1" parent="1"><mxGeometry x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(b.h)}" as="geometry"/></mxCell>`;
  }
  return `<mxfile host="dohae"><diagram name="도해"><mxGraphModel dx="0" dy="0" grid="1" gridSize="8" page="0"><root>${cells}</root></mxGraphModel></diagram></mxfile>`;
}

// ── 검사: 글자가 상자를 넘는가 · 안쪽 상자가 바깥 상자를 벗어나는가 · 형제가 겹치는가
export function checkNest(L, H) {
  const { textWidth, rectHit } = H, T = L.T;
  let textOverflow = 0, nestEscape = 0, nodeOverlap = 0, clipped = 0;
  const byId = new Map(L.nest.map((b) => [b.id, b]));
  for (const b of L.nest) {
    const room = b.leaf ? b.w - 2 * T.padX + 0.5 : b.w - 2 * PAD + 0.5;
    if (b.textLines.some((s) => textWidth(s, T.size) > room) || b.basisLines.some((s) => textWidth(s, T.subSize) > room)) textOverflow++;
    if (b.leaf && b.textLines.length * T.size * T.lineH + b.basisLines.length * T.subSize * T.lineH + (b.basisLines.length ? 3 : 0) + 2 * T.padY > b.h + 0.5) textOverflow++;
    const p = b.parent && byId.get(b.parent);
    if (p && (b.x < p.x + 1 || b.y < p.y + 1 || b.x + b.w > p.x + p.w - 1 || b.y + b.h > p.y + p.h - 1)) nestEscape++;
    if (b.x < 0 || b.y < 0 || b.x + b.w > L.W + 0.5 || b.y + b.h > L.H + 0.5) clipped++;
  }
  for (let i = 0; i < L.nest.length; i++) for (let j = i + 1; j < L.nest.length; j++) {
    const a = L.nest[i], b = L.nest[j];
    if (a.parent === b.parent && rectHit(a, b, -0.5)) nodeOverlap++;
  }
  return { nodes: L.nest.length, textOverflow, nestEscape, nodeOverlap, clipped, defects: textOverflow + nestEscape + nodeOverlap + clipped };
}

export function geometryNest(L) {
  return { drawioMode: 'native', nodes: L.nest.map(({ id, x, y, w, h, depth, parent, leaf, node }) => ({ id, text: node.text, x, y, w, h, depth, parent, leaf, row: depth, col: 0 })) };
}
