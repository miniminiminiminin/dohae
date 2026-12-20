// Native SVG UML subset. OMG UML 2.5.1 notation; Mermaid-compatible declarations.
// This is deliberately not a complete Mermaid or UML implementation. Unknown syntax fails.
export const UML_KINDS = ['class', 'sequence'];
const ID = '[\\p{L}_][\\p{L}\\p{N}_]*';
const re = s => new RegExp(s, 'u');
const fail = message => { throw new Error(`UML: ${message}`); };
const safe = s => {
  if (/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(s)) fail(`HTML·제어문자·미지원 꺾쇠 표기는 쓰지 않는다: ${s}`);
  return s.trim().replace(/^"(.*)"$/, '$1');
};
function multiplicity(value) {
  const text = safe(value);
  if (!text) return '';
  if (!/^(?:\d+|\*)(?:\.\.(?:\d+|\*))?$/.test(text)) fail(`지원하지 않는 다중성: ${text} (정수·*·0..1·1..* 형태)`);
  if (text.includes('..')) {
    const [lo, hi] = text.split('..');
    if (lo === '*' || (hi !== '*' && Number(lo) > Number(hi))) fail(`다중성 범위가 잘못되었다: ${text}`);
  }
  return text;
}

export function parseUml(lines, kind) {
  if (!UML_KINDS.includes(kind)) fail(`지원하지 않는 종류: ${kind}`);
  const doc = { kind, pro: 'uml', theme: null, nodes: [], relations: [], messages: [], notes: [] };
  let current = null;
  const add = (id, label, actor = false) => {
    if (doc.nodes.some(n => n.id === id)) fail(`중복 선언: ${id}`);
    const node = { id, label: safe(label || id), actor, attributes: [], operations: [] };
    doc.nodes.push(node);
    return node;
  };
  const member = (node, text) => {
    const value = safe(text);
    if (!value || /[{};]/u.test(value)) fail(`지원하지 않는 멤버 표기: ${text}`);
    if (value.includes('(') !== value.includes(')')) fail(`연산 괄호가 맞지 않는다: ${text}`);
    node[value.includes('(') ? 'operations' : 'attributes'].push(value);
  };
  for (const [i, raw] of lines.entries()) {
    const s = raw.trim();
    if (!s || s.startsWith('%%')) continue;
    let m;
    if (current) {
      if (s === '}') { current = null; continue; }
      member(current, s); continue;
    }
    if ((m = /^테마\s+(책|발표)$/.exec(s))) { doc.theme = m[1]; continue; }
    if ((m = /^(출처|주)\s+(.+)$/.exec(s))) { doc.notes.push(`${m[1]}: ${safe(m[2])}`); continue; }
    if (kind === 'class') {
      if ((m = re(`^class\\s+(${ID})(?:\\["([^"\\]]+)"\\])?\\s*(\\{)?$`).exec(s))) {
        const node = add(m[1], m[2]); if (m[3]) current = node; continue;
      }
      if ((m = re(`^(${ID})\\s*:\\s*(.+)$`).exec(s))) {
        const node = doc.nodes.find(n => n.id === m[1]);
        if (!node) fail(`멤버의 클래스가 선언되지 않았다: ${m[1]}`);
        member(node, m[2]); continue;
      }
      if ((m = re(`^(${ID})(?:\\s+"([^"]+)")?\\s*(<\\|--|--\\|>|\\.\\.\\|>|<\\|\\.\\.|-->|--|\\.\\.>|o--|\\*--)\\s*(?:"([^"]+)"\\s+)?(${ID})(?:\\s*:\\s*(.+))?$`).exec(s))) {
        const [ , from, fromMultiplicity = '', symbol, toMultiplicity = '', to, label = '' ] = m;
        const headAt = ['<|--', '<|..', 'o--', '*--'].includes(symbol) ? 'from' : 'to';
        const head = symbol.includes('|') ? 'triangle' : symbol === 'o--' ? 'diamond' : symbol === '*--' ? 'filled-diamond' : symbol.endsWith('>') ? 'open' : 'none';
        const relation = symbol.includes('|') ? (symbol.includes('..') ? 'realization' : 'generalization') : symbol === 'o--' ? 'aggregation' : symbol === '*--' ? 'composition' : symbol === '..>' ? 'dependency' : 'association';
        doc.relations.push({ from, to, symbol, relation, headAt, head, dashed: symbol.includes('..'), fromMultiplicity: multiplicity(fromMultiplicity), toMultiplicity: multiplicity(toMultiplicity), label: safe(label) });
        continue;
      }
    } else {
      if ((m = re(`^(participant|actor)\\s+(${ID})(?:\\s+as\\s+(.+))?$`).exec(s))) { add(m[2], m[3], m[1] === 'actor'); continue; }
      if ((m = re(`^(${ID})\\s*(-->>|->>|-\\))\\s*(${ID})\\s*:\\s*(.+)$`).exec(s))) {
        doc.messages.push({ from: m[1], to: m[3], symbol: m[2], label: safe(m[4]), messageKind: m[2] === '->>' ? 'synchronous' : m[2] === '-->>' ? 'reply' : 'asynchronous', head: m[2] === '->>' ? 'filled-triangle' : 'open', dashed: m[2] === '-->>' });
        continue;
      }
    }
    fail(`${i + 1}행 지원하지 않는 ${kind} 구문: ${s} (activation·fragment·stereotype·generics는 미지원)`);
  }
  if (current) fail(`클래스 ${current.id}의 닫는 }가 없다`);
  if (!doc.nodes.length) fail('선언된 클래스 또는 참여자가 없다');
  if (kind === 'sequence' && !doc.messages.length) fail('시퀀스 메시지가 없다');
  for (const e of [...doc.relations, ...doc.messages]) {
    for (const id of [e.from, e.to]) if (!doc.nodes.some(n => n.id === id)) fail(`선언되지 않은 참조: ${id}`);
    if (kind === 'class' && e.from === e.to) fail('클래스 자기 관계의 배치는 지원하지 않는다');
  }
  return doc;
}

function overlap(a, b) { return a.x < b.x + b.w - 0.1 && a.x + a.w > b.x + 0.1 && a.y < b.y + b.h - 0.1 && a.y + a.h > b.y + 0.1; }
function inside(a, b) { return a.x >= b.x - 0.1 && a.y >= b.y - 0.1 && a.x + a.w <= b.x + b.w + 0.1 && a.y + a.h <= b.y + b.h + 0.1; }

export function layoutUml(doc, T, H) {
  const W = Math.round(T.maxWidth || 506), size = Math.max(10, Number(T.subSize) || 11), lh = size * 1.4;
  if (W < 240 || W > 2000 || !Number.isFinite(W)) fail(`지원 판면 폭 밖이다: ${W}`);
  const L = { doc, T, pro: 'uml', W, H: 0, boxes: new Map(), edges: [], clusters: [], X: [], Y: [], colW: [], rowH: [], texts: [], rules: [], lifelines: [] };
  const wrap = (s, w) => {
    const lines = H.wrap(s, size, w);
    if (!lines.length || lines.some(line => H.textWidth(line, size) > w + 0.1)) fail(`라벨이 판면 폭에 맞지 않는다: ${s}`);
    return lines;
  };
  const text = (s, x, y, options = {}) => {
    const w = H.textWidth(s, size), anchor = options.anchor || 'start';
    const item = { s, x, y, size, anchor, weight: options.weight || 400, role: options.role || 'text', owner: options.owner || null,
      box: { x: x - (anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0), y: y - size * 0.82, w, h: size * 1.05 } };
    L.texts.push(item); return item;
  };
  let bottom;
  if (doc.kind === 'class') {
    const laneW = doc.relations.length ? Math.max(130, 24 + doc.relations.length * 10) : 12;
    const x = laneW + 14, w = W - x - 14;
    if (w < 150 || doc.relations.length > 12) fail('관계 레인과 클래스가 판면 폭을 넘는다. 그림을 나눈다');
    let y = 14;
    for (const n of doc.nodes) {
      const groups = [[n.label], n.attributes, n.operations].map(g => g.flatMap(s => wrap(s, w - 20)));
      const heights = groups.map(g => Math.max(1, g.length) * lh + 14);
      const box = { id: n.id, x, y, w, h: heights.reduce((a, b) => a + b, 0), compartmentHeights: heights };
      L.boxes.set(n.id, box);
      let top = y;
      groups.forEach((g, section) => {
        g.forEach((s, k) => text(s, section ? x + 10 : x + w / 2, top + 7 + size * 0.82 + k * lh, { anchor: section ? 'start' : 'middle', owner: n.id, role: section ? (section === 1 ? 'attribute' : 'operation') : 'class-name', weight: section ? 400 : 700 }));
        top += heights[section];
        if (section < 2) L.rules.push({ x1: x, y1: top, x2: x + w, y2: top });
      });
      y += box.h + 60;
    }
    const multiplicities = [];
    doc.relations.forEach((e, k) => {
      const a = L.boxes.get(e.from), b = L.boxes.get(e.to), lane = 18 + k * 9;
      const y1 = a.y + 15 + (k % 3) * 9, y2 = b.y + 15 + (k % 3) * 9;
      const points = [[a.x, y1], [lane, y1], [lane, y2], [b.x, y2]];
      L.edges.push({ ...e, points, index: k });
      if (e.label) {
        const labels = wrap(e.label, laneW - 24);
        const middle = (y1 + y2) / 2;
        labels.forEach((s, j) => text(s, x - 14, middle + j * lh, { anchor: 'end', role: 'relation-label' }));
      }
      if (e.fromMultiplicity) multiplicities.push({ value: e.fromMultiplicity, y: y1, edge: k, end: 'from' });
      if (e.toMultiplicity) multiplicities.push({ value: e.toMultiplicity, y: y2, edge: k, end: 'to' });
    });
    // Incoming and outgoing edges can share a class. Place their cardinalities
    // only after every relationship label and endpoint is known. A fixed y-7
    // position puts two labels nine pixels apart when the font is eleven pixels.
    const lineBoxes = L.edges.flatMap(e => e.points.slice(1).map((q, i) => {
      const p = e.points[i];
      return { x: Math.min(p[0], q[0]) - 1, y: Math.min(p[1], q[1]) - 1,
        w: Math.abs(p[0] - q[0]) + 2, h: Math.abs(p[1] - q[1]) + 2 };
    }));
    for (const item of multiplicities) {
      const width = H.textWidth(item.value, size);
      const obstacles = [...L.boxes.values(), ...L.texts.map(t => t.box), ...lineBoxes];
      let placed = false;
      const candidates = [-7, size + 7, -7 - lh, size + 7 + lh];
      for (const dx of [13, 29, 45]) {
        for (const dy of candidates) {
          const tx = x - dx, ty = item.y + dy;
          const box = { x: tx - width - 2, y: ty - size * 0.82 - 2, w: width + 4, h: size * 1.05 + 4 };
          if (box.x < 2 || box.y < 2 || obstacles.some(o => overlap(box, o))) continue;
          const label = text(item.value, tx, ty, { anchor: 'end', role: 'multiplicity' });
          label.edge = item.edge; label.end = item.end;
          placed = true; break;
        }
        if (placed) break;
      }
      if (!placed) fail(`관계 ${item.edge + 1} ${item.end} 끝의 다중성 「${item.value}」을 겹침 없이 놓을 자리가 없다. 그림을 나눈다`);
    }
    bottom = y - 46;
  } else {
    const count = doc.nodes.length, slot = (W - 28) / count;
    if (slot < 94) fail('참여자 수가 판면 폭을 넘는다. 시퀀스를 나눈다');
    const headings = doc.nodes.map(n => wrap(n.label, slot - 20));
    const headerH = Math.max(...headings.map((g, i) => g.length * lh + (doc.nodes[i].actor ? 52 : 20)));
    doc.nodes.forEach((n, i) => {
      const cx = 14 + slot * (i + 0.5), w = slot - 18;
      const box = { id: n.id, x: cx - w / 2, y: 12, w, h: headerH, actor: n.actor, cx };
      L.boxes.set(n.id, box);
      const top = 12 + (n.actor ? 48 : 10);
      headings[i].forEach((s, j) => text(s, cx, top + size * 0.82 + j * lh, { anchor: 'middle', owner: n.id, role: 'participant', weight: 700 }));
    });
    let y = 12 + headerH + 24;
    for (const [i, m] of doc.messages.entries()) {
      const a = L.boxes.get(m.from), b = L.boxes.get(m.to), self = a === b;
      const x1 = a.cx, x2 = b.cx, loopX = x1 + slot * 0.34;
      const labelW = self ? slot * 0.7 : Math.abs(x2 - x1) - 16;
      const labels = wrap(m.label, labelW), cy = y + labels.length * lh + 6;
      const tx = self ? x1 + slot * 0.17 : (x1 + x2) / 2;
      labels.forEach((s, j) => text(s, tx, y + size * 0.82 + j * lh, { anchor: 'middle', role: 'message-label' }));
      const points = self ? [[x1, cy], [loopX, cy], [loopX, cy + 24], [x1, cy + 24]] : [[x1, cy], [x2, cy]];
      L.edges.push({ ...m, points, index: i, headAt: 'to', self, y: cy });
      y = cy + (self ? 24 : 0) + 22;
    }
    bottom = y + 12;
    for (const b of L.boxes.values()) L.lifelines.push({ id: b.id, x1: b.cx, y1: b.y + b.h, x2: b.cx, y2: bottom });
  }
  for (const note of doc.notes) {
    const ls = wrap(note, W - 28); bottom += 8;
    ls.forEach((s, i) => text(s, 14, bottom + size * 0.82 + i * lh, { role: 'note' }));
    bottom += ls.length * lh;
  }
  L.H = Math.ceil(bottom + 14);
  if (L.H > (T.maxHeight || 900)) fail(`그림 높이 ${L.H}px가 판면 ${T.maxHeight || 900}px를 넘는다. 그림을 나눈다`);
  return L;
}

function arrowShape(edge) {
  if (edge.head === 'none') return null;
  const points = edge.points, atStart = edge.headAt === 'from';
  const tip = atStart ? points[0] : points.at(-1), tail = atStart ? points[1] : points.at(-2);
  const len = Math.hypot(tip[0] - tail[0], tip[1] - tail[1]);
  if (!len) return null;
  const ux = (tip[0] - tail[0]) / len, uy = (tip[1] - tail[1]) / len;
  const p = (back, side) => [tip[0] - ux * back - uy * side, tip[1] - uy * back + ux * side];
  const diamond = edge.head.includes('diamond');
  return { type: edge.head, tip: [...tip], points: diamond ? [p(0, 0), p(6, 4), p(12, 0), p(6, -4)] : [p(9, 4), p(0, 0), p(9, -4)],
    closed: edge.head !== 'open', filled: edge.head === 'filled-triangle' || edge.head === 'filled-diamond' };
}

export function renderUml(L, H) {
  const esc = H.esc, n = H.r1 || (v => Math.round(v * 10) / 10), ink = '#202020';
  const line = (r, dashed = false) => `<line x1="${n(r.x1)}" y1="${n(r.y1)}" x2="${n(r.x2)}" y2="${n(r.y2)}" stroke="${ink}"${dashed ? ' stroke-dasharray="5 4"' : ''}/>`;
  let svg = '';
  for (const b of L.boxes.values()) {
    if (b.actor) {
      const x = b.cx, y = b.y + 12;
      svg += `<path d="M${n(x - 5)},${n(y)} a5,5 0 1,0 10,0 a5,5 0 1,0 -10,0 M${n(x)},${n(y + 5)} v15 M${n(x - 11)},${n(y + 11)} h22 M${n(x)},${n(y + 20)} l-9,12 M${n(x)},${n(y + 20)} l9,12" fill="none" stroke="${ink}"/>`;
    } else svg += `<rect x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" fill="white" stroke="${ink}"/>`;
  }
  for (const r of L.rules) svg += line(r);
  for (const r of L.lifelines) svg += line(r, true);
  for (const e of L.edges) {
    svg += `<path data-uml="${esc(e.relation || e.messageKind)}" d="${e.points.map((p, i) => `${i ? 'L' : 'M'}${n(p[0])},${n(p[1])}`).join(' ')}" fill="none" stroke="${ink}" stroke-width="1.2"${e.dashed ? ' stroke-dasharray="5 4"' : ''}/>`;
    const head = arrowShape(e);
    if (head) svg += `<${head.closed ? 'polygon' : 'polyline'} data-head="${head.type}" points="${head.points.map(p => p.map(n).join(',')).join(' ')}" fill="${head.closed ? (head.filled ? ink : 'white') : 'none'}" stroke="${ink}" stroke-width="1.2"/>`;
  }
  for (const t of L.texts) {
    // A relation label can cross another outside lane. Knock out the thin line,
    // rather than drawing it through the letters; keep the measured text intact.
    if (t.role === 'relation-label') svg += `<rect x="${n(t.box.x - 2)}" y="${n(t.box.y - 1)}" width="${n(t.box.w + 4)}" height="${n(t.box.h + 2)}" fill="white"/>`;
    svg += `<text x="${n(t.x)}" y="${n(t.y)}" font-size="${t.size}" font-weight="${t.weight}" text-anchor="${t.anchor}" fill="${ink}">${esc(t.s)}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L.W}" height="${L.H}" viewBox="0 0 ${L.W} ${L.H}" font-family="${esc(L.T.font || 'sans-serif')}">${svg}</svg>`;
}

export function checkUml(L, H) {
  const hit = H?.rectHit || overlap, boxes = [...L.boxes.values()], issues = [];
  let nodeOverlap = 0, labelOverlap = 0, clipped = 0, nodeTextOverflow = 0, arrowMismatch = 0, endpointMismatch = 0, edgeNodeOverlap = 0, timeOrder = 0, smallText = 0;
  const bounds = { x: 0, y: 0, w: L.W, h: L.H };
  for (let i = 0; i < boxes.length; i++) {
    if (!inside(boxes[i], bounds)) { clipped++; issues.push(`노드 잘림: ${boxes[i].id}`); }
    for (let j = i + 1; j < boxes.length; j++) if (hit(boxes[i], boxes[j], -0.1)) { nodeOverlap++; issues.push(`노드 겹침: ${boxes[i].id}/${boxes[j].id}`); }
  }
  for (let i = 0; i < L.texts.length; i++) {
    const t = L.texts[i];
    if (t.size < 10) { smallText++; issues.push(`7.5pt 미만 글자: ${t.s}`); }
    if (!inside(t.box, bounds)) { clipped++; issues.push(`글자 잘림: ${t.s}`); }
    if (t.owner && !inside(t.box, L.boxes.get(t.owner))) { nodeTextOverflow++; issues.push(`노드 밖 글자: ${t.s}`); }
    for (let j = i + 1; j < L.texts.length; j++) if (hit(t.box, L.texts[j].box, -0.1)) { labelOverlap++; issues.push(`글자 겹침: ${t.s}/${L.texts[j].s}`); }
    if (!t.owner) for (const b of boxes) if (hit(t.box, b, -0.1)) { labelOverlap++; issues.push(`라벨이 노드를 덮음: ${t.s}/${b.id}`); }
  }
  for (const [i, e] of L.edges.entries()) {
    const source = L.doc.kind === 'class' ? L.doc.relations[i] : L.doc.messages[i];
    if (!source || e.head !== source.head || e.dashed !== source.dashed || e.from !== source.from || e.to !== source.to || (L.doc.kind === 'class' && e.headAt !== source.headAt)) { arrowMismatch++; issues.push(`관계 표기 불일치: ${i}`); }
    const a = L.boxes.get(e.from), b = L.boxes.get(e.to), first = e.points[0], last = e.points.at(-1);
    const atNode = (p, node) => L.doc.kind === 'sequence' ? Math.abs(p[0] - node.cx) < 0.1 : Math.abs(p[0] - node.x) < 0.1 && p[1] >= node.y && p[1] <= node.y + node.h;
    if (!a || !b || !atNode(first, a) || !atNode(last, b)) { endpointMismatch++; issues.push(`관계 끝점 불일치: ${i}`); }
    for (let k = 1; k < e.points.length; k++) {
      const p = e.points[k - 1], q = e.points[k];
      const segment = { x: Math.min(p[0], q[0]) - 0.2, y: Math.min(p[1], q[1]) - 0.2, w: Math.abs(p[0] - q[0]) + 0.4, h: Math.abs(p[1] - q[1]) + 0.4 };
      for (const box of boxes.filter(n => n.id !== e.from && n.id !== e.to)) if (overlap(segment, box)) { edgeNodeOverlap++; issues.push(`관계선이 다른 노드를 관통: ${i}/${box.id}`); }
    }
    const shape = arrowShape(e);
    if (shape && shape.points.some(([x, y]) => x < 0 || y < 0 || x > L.W || y > L.H)) { clipped++; issues.push(`화살표 잘림: ${i}`); }
    if (e.points.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > L.W || y > L.H)) { clipped++; issues.push(`관계선 잘림: ${i}`); }
    if (L.doc.kind === 'sequence' && i && e.y <= L.edges[i - 1].points.at(-1)[1]) { timeOrder++; issues.push(`메시지 시간순 위반: ${i}`); }
  }
  return { nodes: boxes.length, messages: L.doc.messages.length, relations: L.doc.relations.length, nodeOverlap, labelOverlap, clipped, nodeTextOverflow, arrowMismatch, endpointMismatch, edgeNodeOverlap, timeOrder, smallText,
    issues, defects: nodeOverlap + labelOverlap + clipped + nodeTextOverflow + arrowMismatch + endpointMismatch + edgeNodeOverlap + timeOrder + smallText };
}

export function geometryUml(L) {
  return { kind: L.doc.kind, width: L.W, height: L.H, nodes: [...L.boxes.values()].map(b => ({ ...b })),
    relations: L.edges.map(e => ({ ...e, arrow: arrowShape(e) })), lifelines: L.lifelines.map(l => ({ ...l })),
    texts: L.texts.map(t => ({ text: t.s, role: t.role, owner: t.owner, size: t.size, ...t.box })),
    model: JSON.parse(JSON.stringify(L.doc)) };
}
