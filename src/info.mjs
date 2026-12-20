// 인포그래픽 부품 — 책 판면의 무채색 인포그래픽. 흐름도로 억지로 그리던 「단계」, 표로 늘어놓던 「핵심 숫자」·「구성비」,
// 문장으로만 쓰던 「열 명 중 셋」·「어디쯤인가」·「무엇이 바뀌었나」를 제 모양으로 그린다. 부품을 한 판에 묶는 것이 「도해 인포」다.
//
//   도해 단계      단계 진단 | 무엇이 문제인지 적는다 !        배치 가로|세로
//   도해 숫자      숫자 4만 9,364명 | 설문 응답자
//   도해 비율      항목 매일 쓴다 38 · 단위 % · 전체 100 · 나머지 무응답
//   도해 단위      전체 10 · 칸 쓴다 3 · 단위 명 · 문장 열 명 중 세 명이 매일 쓴다
//   도해 척도      축 사람이 다 한다 | AI가 다 한다 · 점 자동완성 @15 | 보조 · 구간 40 70 사람 승인
//   도해 대조      열 개정 전 | 개정 후 · 줄 수사 개시 | 검사 | 사법경찰관 ~   (~ 바뀜 · + 신설 · - 삭제)
//   도해 전후      열 2024 | 2025 · 단위 건 · 줄 서울 | 120 | 180
//   도해 인포      제목 … · 부제 … · --- 숫자 · (부품 문법) · --- 비율 | 소제목 · … · 출처 …
//   도해 폭포      시작 9월 3200 · 증감 신규 +1100 · 증감 할인 -380 · 끝 10월 · 단위 만원
//   도해 전환      단계 방문 10000 · 단계 구매 760 · 단위 명                 (값에 비례하는 깔때기 · 전 단계 대비 %)
//   도해 트리맵    묶음 러닝화 · 칸 쿠셔닝 런 22 ! · 칸 레이스 14 · 묶음 의류 …
//   도해 파레토    항목 키워드 A 34 · …                                      (큰 순서로 · 누적 % · 80% 선)
//   도해 순위      열 2023 | 2024 | 2025 · 줄 갑 | 1 | 2 | 1 !               (범프 차트)
//   도해 추세표    단위 건 · 줄 브랜드 | 120 135 140 147                       (스파크라인 표)
//   도해 레이더    축 속도 | 비용 | 정확도 · 최대 10 · 대상 A안 | 8 5 7 !
//   도해 불릿      줄 매출 | 82 | 90 | 60 80                                  (이름 | 실적 | 목표 | 구간 경계)
//   도해 히트맵    열 월 | 화 | 수 · 줄 오전 | 12 18 - · 값 표시                (다섯 농도 · 빈 칸 -)
//   도해 양방향    열 남 | 여 · 줄 20대 | 41 | 38                              (인구 피라미드형)
//   도해 상자      줄 A팀 | 12 15 18 21 40 …                                   (사분위·중앙값·벗어난 값)
//   도해 생키      흐름 예산 > 인건비 420 · 흐름 인건비 > 정규직 300             (거쳐 가는 마디의 양은 보존)
//   도해 일정      일정 설계 | 2026. 1. 5. | 2026. 2. 20. · 표지 2026. 3. 1. | 출시
//   도해 타일지도  지역 서울 120 · 지역 부산 64                                (17개 시도 같은 칸)
//   도해 격자      칸 서울 | 3 4 6 9 · 열 2021 | 2025 · 모양 꺾은선|막대        (스몰 멀티플 — 모든 칸 같은 척도)
//   (모든 부품)    요지 그래서 무엇을 읽어야 하나 한두 문장                       (그림 아래 요지 카드)
//
// 원칙: 색이 아니라 농도·굵기·여백으로 위계를 만든다. 면적·길이가 수량을 뜻하는 부품(비율·단위·전후·폭포·전환·트리맵·파레토·
// 레이더·불릿·히트맵·양방향·상자·생키·일정·타일지도·격자)은 값에 비례하고 검사가 그림 좌표·농도를 값으로 되돌려 대조한다.
// 단계·숫자·척도·대조의 크기는 수량이 아니다.
// 강조는 하나: 항목 끝의 ` !` 하나만 짙게, 나머지는 옅은 회색(참조: isaac.perform 시각화 카드의 「한 계열만 색」, 2026-11-01).

export const INFO_KINDS = ['steps', 'stats', 'share', 'units', 'scale', 'compare', 'dumbbell', 'waterfall', 'conversion', 'treemap', 'pareto', 'bump', 'sparkline',
  'radar', 'bullet', 'heatmap', 'diverging', 'box', 'sankey', 'gantt', 'tilemap', 'grid', 'info'];
// 타일 지도: 17개 시도를 같은 크기 칸으로(면적 왜곡 없이). 자리는 이웃 관계만 대략 따른다 — 실제 위치·면적이 아니다
const KR_TILES = { 서울: [1, 0], 강원: [2, 0], 인천: [0, 1], 경기: [1, 1], 충북: [2, 1], 경북: [3, 1], 충남: [0, 2], 세종: [1, 2], 대전: [2, 2], 대구: [3, 2],
  전북: [1, 3], 경남: [2, 3], 울산: [3, 3], 광주: [0, 4], 전남: [1, 4], 부산: [3, 4], 제주: [0, 5] };
const BINS = ['#f0f0f0', '#d2d2d2', '#a8a8a8', '#717171', '#333333'];   // 히트맵·타일 지도의 다섯 농도(같은 간격 구간)
const TONES = ['#2b2b2b', '#6f6f6f', '#a6a6a6', '#d4d4d4'];   // 구성비·단위의 면 — 흑백 인쇄에서 갈리는 네 농도(넘으면 빗금)
const QUIET = ['#b9b9b9', '#d2d2d2', '#e2e2e2', '#c6c6c6', '#dadada'];   // 강조(!)가 있을 때 나머지 — 짙은 하나가 먼저 읽히게
const toneOf = (items, k) => { const hot = items.some((i) => i.em); if (!hot) return TONES[k % TONES.length]; return items[k].em ? TONES[0] : QUIET[k % QUIET.length]; };
// 면 위 글자색은 면의 밝기로 정한다(짙은 면 = 흰 글자). 목록으로 정하면 테마의 짙은 색(#1a1a1a)에서 검은 글자가 검은 면에 앉았다
const lum = (hex) => { const m = /^#([0-9a-f]{6})$/i.exec(hex ?? ''); if (!m) return 1; const n = parseInt(m[1], 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
const inkOn = (fill) => (lum(fill) < 0.5 ? '#ffffff' : null);
const EMPTY = '#ececec';
const MARK = /^\s*[✓✔○●◎OX×✗✘△▲]\s*$/;   // 대조표의 기호 칸
const binOf = (v, lo, hi) => (hi === lo ? 2 : Math.min(4, Math.floor(((v - lo) / (hi - lo)) * 5)));
const f2 = (v) => v.toFixed(2);
// 아이소타입 모양: 칸(s×s) 안에 든다. 면 하나로 그려 흑백 농도가 칸과 같게 읽힌다
const GLYPH = {
  사람: (x, y, s) => { const cx = x + s / 2, cy = y + s * 0.24, r = s * 0.2; return `M${f2(cx - r)},${f2(cy)} a${f2(r)},${f2(r)} 0 1 0 ${f2(2 * r)},0 a${f2(r)},${f2(r)} 0 1 0 ${f2(-2 * r)},0 Z M${f2(x + s * 0.16)},${f2(y + s)} L${f2(x + s * 0.16)},${f2(y + s * 0.72)} Q${f2(x + s * 0.16)},${f2(y + s * 0.48)} ${f2(cx)},${f2(y + s * 0.48)} Q${f2(x + s * 0.84)},${f2(y + s * 0.48)} ${f2(x + s * 0.84)},${f2(y + s * 0.72)} L${f2(x + s * 0.84)},${f2(y + s)} Z`; },
  문서: (x, y, s) => `M${f2(x + s * 0.16)},${f2(y)} L${f2(x + s * 0.6)},${f2(y)} L${f2(x + s * 0.84)},${f2(y + s * 0.24)} L${f2(x + s * 0.84)},${f2(y + s)} L${f2(x + s * 0.16)},${f2(y + s)} Z`,
  동전: (x, y, s) => { const cx = x + s / 2, cy = y + s / 2, c = (r) => `M${f2(cx - r)},${f2(cy)} a${f2(r)},${f2(r)} 0 1 0 ${f2(2 * r)},0 a${f2(r)},${f2(r)} 0 1 0 ${f2(-2 * r)},0 Z`; return `${c(s * 0.48)} ${c(s * 0.32)} ${c(s * 0.18)}`; },
};
const NUM = /^[-+]?\d[\d,]*(?:\.\d+)?$/;

// ── 파서 ─────────────────────────────────────────────
export function parseInfo(lines, kind) {
  const fail = (m) => { throw new Error(`도해 ${kind}: ${m}`); };
  const doc = { kind, pro: 'info', theme: null, notes: [], items: [] };
  if (kind === 'info') return parseBoard(lines, doc, fail);
  for (const raw of lines) {
    const t = raw.replace(/\s*%%.*$/, '').trim();
    if (!t) continue;
    let m;
    if ((m = /^테마\s+(책|발표)$/.exec(t))) { doc.theme = m[1]; continue; }
    if ((m = /^(출처|주)\s+(.+)$/.exec(t))) { doc.notes.push(`${m[1]}: ${m[2].trim()}`); continue; }
    if ((m = /^요지\s+(.+)$/.exec(t))) { doc.takeaway = m[1].trim(); continue; }
    if (!blockLine(doc, t, kind, fail)) fail(`지원하지 않는 구문: ${t}`);
  }
  finishBlock(doc, kind, fail);
  return doc;
}

// 일정의 날: 「2026. 1. 5.」(날짜) 또는 「+30일」(기산점부터). 한 그림에 섞지 않는다(finishBlock 이 본다)
const when = (s, fail) => {
  let m;
  if ((m = /^(\d{4})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})\.?$/.exec(s.trim()))) {
    const [y, mo, d] = m.slice(1).map(Number), t = Date.UTC(y, mo - 1, d), b = new Date(t);
    if (b.getUTCFullYear() !== y || b.getUTCMonth() !== mo - 1 || b.getUTCDate() !== d) fail(`없는 날짜: ${s}`);
    return { t: t / 864e5, kind: 'date', y, mo, d };
  }
  if ((m = /^\+\s*(\d+(?:\.\d+)?)\s*(일|주|개월)$/.exec(s.trim()))) return { t: Number(m[1]) * { 일: 1, 주: 7, 개월: 30.4375 }[m[2]], kind: 'offset' };
  fail(`날은 「2026. 1. 5.」 또는 「+30일」: ${s}`);
};
const num = (s, fail, where) => { if (!NUM.test(s.trim())) fail(`${where}: 숫자가 아니다 — ${s}`); return Number(s.trim().replace(/,/g, '')); };
const bar = (s) => { const i = s.indexOf('|'); return i < 0 ? [s.trim(), ''] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]; };

function blockLine(doc, t, kind, fail) {
  let m;
  const em = /\s!$/.test(t); const body = em ? t.replace(/\s*!$/, '') : t;
  if (kind === 'steps') {
    if ((m = /^단계\s+(.+)$/.exec(body))) { const [title, desc] = bar(m[1]); doc.items.push({ title, desc, em }); return true; }
    if ((m = /^배치\s+(가로|세로)$/.exec(t))) { doc.layout = m[1]; return true; }
  }
  if (kind === 'stats' && (m = /^숫자\s+(.+)$/.exec(body))) { const [value, label] = bar(m[1]); doc.items.push({ value, label, em }); return true; }
  if (kind === 'share') {
    if ((m = /^항목\s+(.+?)\s+(\S+)$/.exec(body))) { doc.items.push({ name: m[1], v: num(m[2], fail, `항목 ${m[1]}`), em }); return true; }
    if ((m = /^모양\s+(막대|도넛)$/.exec(t))) { doc.shape = m[1]; return true; }
    if ((m = /^가운데\s+(.+)$/.exec(t))) { doc.center = bar(m[1]); return true; }
    if ((m = /^단위\s+(.+)$/.exec(t))) { doc.unit = m[1].trim(); return true; }
    if ((m = /^전체\s+(\S+)$/.exec(t))) { doc.total = num(m[1], fail, '전체'); return true; }
    if ((m = /^나머지\s+(.+)$/.exec(t))) { doc.rest = m[1].trim(); return true; }
  }
  if (kind === 'units') {
    if ((m = /^전체\s+(\S+)$/.exec(t))) { doc.total = num(m[1], fail, '전체'); return true; }
    if ((m = /^칸\s+(.+?)\s+(\S+)$/.exec(t))) { doc.items.push({ name: m[1], n: num(m[2], fail, `「칸」 ${m[1]}`) }); return true; }
    if ((m = /^단위\s+(.+)$/.exec(t))) { doc.unit = m[1].trim(); return true; }
    if ((m = /^문장\s+(.+)$/.exec(t))) { doc.statement = m[1].trim(); return true; }
  }
  if (kind === 'scale') {
    if ((m = /^축\s+(.+)$/.exec(t))) { const [lo, hi] = bar(m[1]); if (!lo || !hi) fail('축은 「낮은 끝 | 높은 끝」'); doc.ends = [lo, hi]; return true; }
    if ((m = /^점\s+(.+?)\s+@(\S+)(?:\s*\|\s*(.+))?$/.exec(body))) { doc.items.push({ name: m[1], at: num(m[2], fail, `점 ${m[1]}`), sub: (m[3] || '').trim(), em }); return true; }
    if ((m = /^구간\s+(\S+)\s+(\S+)\s+(.+)$/.exec(t))) { (doc.spans ??= []).push({ a: num(m[1], fail, '구간'), b: num(m[2], fail, '구간'), name: m[3].trim() }); return true; }
  }
  if (kind === 'compare') {
    if ((m = /^열\s+(.+)$/.exec(t))) { doc.cols = m[1].split('|').map((s) => s.trim()); return true; }
    if ((m = /^줄\s+(.+)$/.exec(t))) {
      const cells = m[1].split('|').map((s) => s.trim()); let mark = null;
      const mm = /\s+([~+-])$/.exec(cells.at(-1)) ?? (/^([~+-])$/.test(cells.at(-1)) ? [null, cells.at(-1)] : null);
      if (mm) { mark = mm[1]; cells[cells.length - 1] = cells.at(-1).replace(/\s*[~+-]$/, '').trim(); }
      doc.items.push({ key: cells[0], vals: cells.slice(1), mark }); return true;
    }
  }
  if (kind === 'dumbbell') {
    if ((m = /^열\s+(.+)$/.exec(t))) { doc.cols = m[1].split('|').map((s) => s.trim()); return true; }
    if ((m = /^단위\s+(.+)$/.exec(t))) { doc.unit = m[1].trim(); return true; }
    if ((m = /^모양\s+(덤벨|기울기)$/.exec(t))) { doc.shape = m[1]; return true; }
    if ((m = /^줄\s+(.+)$/.exec(body))) {
      const c = m[1].split('|').map((s) => s.trim());
      if (c.length !== 3) fail(`줄은 「이름 | 전 | 후」: ${t}`);
      doc.items.push({ name: c[0], a: num(c[1], fail, c[0]), b: num(c[2], fail, c[0]), em }); return true;
    }
  }
  if (kind === 'waterfall') {
    // 「끝 10월」은 값을 셈하고, 「끝 10월 4100」은 셈과 대조한다. 이름에 띄어쓰기가 있어도 마지막 낱말이 숫자일 때만 값이다
    const nv = (s) => { const w = s.trim().split(/\s+/), last = w.at(-1); return w.length > 1 && NUM.test(last.replace(/^[+−]/, (c) => (c === '−' ? '-' : c))) ? [w.slice(0, -1).join(' '), num(last.replace('−', '-'), fail, s)] : [s.trim(), null]; };
    if ((m = /^시작\s+(.+)$/.exec(t))) { const [name, v] = nv(m[1]); if (v == null) fail('시작에는 값이 있어야 한다'); doc.start = { name, v }; return true; }
    if ((m = /^증감\s+(.+)$/.exec(t))) { const [name, v] = nv(m[1]); if (v == null) fail(`증감 값이 없다: ${t}`); doc.items.push({ name, v }); return true; }
    if ((m = /^끝\s+(.+)$/.exec(t))) { const [name, v] = nv(m[1]); doc.end = { name, v }; return true; }
    if ((m = /^단위\s+(.+)$/.exec(t))) { doc.unit = m[1].trim(); return true; }
  }
  if (kind === 'conversion') {
    if ((m = /^단계\s+(.+?)\s+(\S+)$/.exec(body))) { doc.items.push({ name: m[1], v: num(m[2], fail, m[1]), em }); return true; }
    if ((m = /^단위\s+(.+)$/.exec(t))) { doc.unit = m[1].trim(); return true; }
  }
  if (kind === 'treemap') {
    if ((m = /^묶음\s+(.+)$/.exec(t))) { (doc.groups ??= []).push({ name: m[1].trim(), items: [] }); return true; }
    if ((m = /^칸\s+(.+?)\s+(\S+)$/.exec(body))) {
      const it = { name: m[1], v: num(m[2], fail, m[1]), em };
      if (it.v <= 0) fail(`트리맵 값은 양수다: ${m[1]}`);
      (doc.groups?.at(-1)?.items ?? doc.items).push(it); return true;
    }
    if ((m = /^단위\s+(.+)$/.exec(t))) { doc.unit = m[1].trim(); return true; }
  }
  if (kind === 'pareto') {
    if ((m = /^항목\s+(.+?)\s+(\S+)$/.exec(t))) { doc.items.push({ name: m[1], v: num(m[2], fail, m[1]) }); return true; }
    if ((m = /^기준\s+(\S+)$/.exec(t))) { doc.cut = num(m[1], fail, '기준'); return true; }
  }
  if (kind === 'bump') {
    if ((m = /^열\s+(.+)$/.exec(t))) { doc.cols = m[1].split('|').map((s) => s.trim()); return true; }
    if ((m = /^줄\s+(.+)$/.exec(body))) { const c = m[1].split('|').map((s) => s.trim()); doc.items.push({ name: c[0], ranks: c.slice(1).map((r) => num(r, fail, c[0])), em }); return true; }
  }
  if (['radar', 'bullet', 'heatmap', 'diverging', 'box', 'sankey', 'gantt', 'tilemap'].includes(kind) && (m = /^단위\s+(.+)$/.exec(t))) { doc.unit = m[1].trim(); return true; }
  if (kind === 'radar') {
    if ((m = /^축\s+(.+)$/.exec(t))) { doc.axes = m[1].split('|').map((s) => s.trim()); return true; }
    if ((m = /^최대\s+(\S+)$/.exec(t))) { doc.max = num(m[1], fail, '최대'); return true; }
    if ((m = /^대상\s+(.+)$/.exec(body))) { const [name, vs] = bar(m[1]); doc.items.push({ name, vals: vs.split(/\s+/).filter(Boolean).map((v) => num(v, fail, name)), em }); return true; }
  }
  if (kind === 'bullet' && (m = /^줄\s+(.+)$/.exec(body))) {
    const c = m[1].split('|').map((s) => s.trim());
    if (c.length !== 4) fail(`줄은 「이름 | 실적 | 목표 | 구간 경계…」: ${t}`);
    doc.items.push({ name: c[0], v: num(c[1], fail, c[0]), target: num(c[2], fail, c[0]), bands: c[3].split(/\s+/).map((v) => num(v, fail, c[0])), em }); return true;
  }
  if (kind === 'heatmap') {
    if ((m = /^열\s+(.+)$/.exec(t))) { doc.cols = m[1].split('|').map((s) => s.trim()); return true; }
    if ((m = /^줄\s+(.+)$/.exec(t))) { const [name, vs] = bar(m[1]); doc.items.push({ name, vals: vs.split(/\s+/).filter(Boolean).map((v) => (/^[-–]$/.test(v) ? null : num(v, fail, name))) }); return true; }
    if (t === '값 표시') { doc.values = true; return true; }
  }
  if (kind === 'diverging') {
    if ((m = /^열\s+(.+)$/.exec(t))) { doc.cols = m[1].split('|').map((s) => s.trim()); return true; }
    if ((m = /^줄\s+(.+)$/.exec(t))) { const c = m[1].split('|').map((s) => s.trim()); if (c.length !== 3) fail(`줄은 「이름 | 왼쪽 값 | 오른쪽 값」: ${t}`); doc.items.push({ name: c[0], a: num(c[1], fail, c[0]), b: num(c[2], fail, c[0]) }); return true; }
  }
  if (kind === 'box' && (m = /^줄\s+(.+)$/.exec(t))) { const [name, vs] = bar(m[1]); doc.items.push({ name, vals: vs.split(/\s+/).filter(Boolean).map((v) => num(v, fail, name)) }); return true; }
  if (kind === 'sankey' && (m = /^흐름\s+(.+?)\s*>\s*(.+?)\s+(\S+)$/.exec(t))) { doc.items.push({ from: m[1].trim(), to: m[2].trim(), v: num(m[3], fail, `${m[1]} > ${m[2]}`) }); return true; }
  if (kind === 'gantt') {
    if ((m = /^일정\s+(.+)$/.exec(body))) { const c = m[1].split('|').map((s) => s.trim()); if (c.length !== 3) fail(`일정은 「이름 | 시작 | 끝」: ${t}`); doc.items.push({ name: c[0], a: when(c[1], fail), b: when(c[2], fail), em }); return true; }
    if ((m = /^표지\s+(.+)$/.exec(t))) { const [at, name] = bar(m[1]); (doc.marks ??= []).push({ at: when(at, fail), name }); return true; }
  }
  if (kind === 'tilemap' && (m = /^지역\s+(\S+)\s+(\S+)$/.exec(t))) { if (!KR_TILES[m[1]]) fail(`알 수 없는 지역: ${m[1]} — 17개 시도 약칭(서울·경기·…·제주)`); doc.items.push({ name: m[1], v: num(m[2], fail, m[1]) }); return true; }
  if (kind === 'units' && (m = /^모양\s+(네모|사람|문서|동전)$/.exec(t))) { doc.glyph = m[1]; return true; }
  if (kind === 'compare' && (m = /^강조열\s+(.+)$/.exec(t))) { doc.hotCol = m[1].trim(); return true; }
  if (kind === 'grid') {
    if ((m = /^단위\s+(.+)$/.exec(t))) { doc.unit = m[1].trim(); return true; }
    if ((m = /^열\s+(.+)$/.exec(t))) { doc.span = bar(m[1]); return true; }
    if ((m = /^모양\s+(꺾은선|막대)$/.exec(t))) { doc.shape = m[1]; return true; }
    if ((m = /^칸\s+(.+)$/.exec(body))) { const [name, vs] = bar(m[1]); doc.items.push({ name, vals: vs.split(/\s+/).filter(Boolean).map((v) => num(v, fail, name)), em }); return true; }
  }
  if (kind === 'sparkline') {
    if ((m = /^단위\s+(.+)$/.exec(t))) { doc.unit = m[1].trim(); return true; }
    if ((m = /^열\s+(.+)$/.exec(t))) { doc.span = m[1].trim(); return true; }
    if ((m = /^줄\s+(.+)$/.exec(body))) { const [name, vs] = bar(m[1]); doc.items.push({ name, vals: vs.split(/\s+/).filter(Boolean).map((v) => num(v, fail, name)), em }); return true; }
  }
  return false;
}

function finishBlock(doc, kind, fail) {
  const n = doc.items.length, between = (lo, hi, what) => { if (n < lo || n > hi) fail(`${what} ${lo}~${hi}개가 필요하다`); };
  if (kind === 'steps') { between(2, 8, '단계'); if (doc.items.some((i) => !i.title)) fail('빈 단계 이름'); }
  if (kind === 'stats') { between(1, 6, '숫자'); if (doc.items.some((i) => !i.value || !i.label)) fail('숫자는 「값 | 무엇의 값인지」 둘 다 적는다 — 설명 없는 숫자는 뜻이 전달되지 않는다'); }
  if (kind === 'share') {
    between(1, 6, '항목');   // 하나도 된다 — 「전체 807 중 724」처럼 나머지 몫과 견줄 때(아래에서 나머지를 요구한다)
    if (n === 1 && (doc.total == null || doc.items[0].v >= doc.total)) fail('항목 2~6개가 필요하다 — 하나면 「전체」와 「나머지」로 남은 비율을 밝힌다');
    if (doc.items.some((i) => i.v < 0)) fail('구성비에는 음수가 없다');
    const sum = doc.items.reduce((s, i) => s + i.v, 0);
    if (doc.total == null) {
      if (doc.unit === '%' && Math.abs(sum - 100) > 0.5) fail(`백분율의 합이 ${+sum.toFixed(2)}다 — 100이 아니면 「전체」와 「나머지」를 적는다`);
      doc.total = sum;
    }
    if (sum > doc.total * (1 + 1e-9)) fail(`항목 합(${sum})이 전체(${doc.total})보다 크다`);
    if (sum < doc.total - 1e-9 && !doc.rest) fail(`항목 합(${sum})이 전체(${doc.total})보다 작다 — 「나머지 이름」으로 빈 부분을 밝힌다`);
  }
  if (kind === 'units') {
    between(1, 4, '「칸」 줄');
    if (!(doc.total >= 2 && doc.total <= 200 && Number.isInteger(doc.total))) fail('전체는 2~200 사이 정수다 — 더 크면 비율 막대를 쓴다');
    if (doc.items.some((i) => !Number.isInteger(i.n) || i.n < 0)) fail('「칸」의 수는 0 이상 정수다');
    if (doc.items.reduce((s, i) => s + i.n, 0) > doc.total) fail('「칸」 수의 합이 전체보다 크다');
  }
  if (kind === 'scale') {
    if (!doc.ends) fail('「축 낮은 끝 | 높은 끝」이 필요하다');
    between(1, 8, '점');
    for (const p of doc.items) if (p.at < 0 || p.at > 100) fail(`점 자리는 0~100 사이다: ${p.name} @${p.at}`);
    for (const s of doc.spans ?? []) if (!(s.a >= 0 && s.b <= 100 && s.a < s.b)) fail(`구간은 0~100 사이 작은 수 큰 수: ${s.name}`);
  }
  if (kind === 'compare') {
    if (!doc.cols || doc.cols.length < 2 || doc.cols.length > 4) fail('「열 A | B」 2~4개가 필요하다');
    between(1, 14, '줄');
    for (const r of doc.items) if (r.vals.length !== doc.cols.length) fail(`「${r.key}」 줄의 값 수가 열(${doc.cols.length})과 다르다`);
  }
  if (kind === 'dumbbell') {
    if (!doc.cols || doc.cols.length !== 2) fail('「열 전 이름 | 후 이름」이 필요하다');
    between(1, 12, '줄');
  }
  if (kind === 'share' && doc.shape === '도넛' && n > 5) fail('도넛은 항목 5개까지 — 더 많으면 막대로 그린다');
  if (kind === 'waterfall') {
    if (!doc.start) fail('「시작 이름 값」이 필요하다');
    between(1, 8, '증감');
    const sum = doc.start.v + doc.items.reduce((s, i) => s + i.v, 0);
    doc.end ??= { name: '끝', v: null };
    if (doc.end.v != null && Math.abs(doc.end.v - sum) > 1e-6 * Math.max(1, Math.abs(sum))) fail(`끝 값(${doc.end.v})이 시작+증감(${sum})과 다르다`);
    doc.end.v = sum;
  }
  if (kind === 'conversion') {
    between(2, 7, '단계');
    if (doc.items.some((i) => i.v <= 0)) fail('단계 값은 양수다');
    for (let i = 1; i < n; i++) if (doc.items[i].v > doc.items[i - 1].v) fail(`「${doc.items[i].name}」이 앞 단계보다 크다 — 전환 깔때기는 줄어드는 단계만 그린다`);
  }
  if (kind === 'treemap') {
    const groups = doc.groups ?? [{ name: '', items: doc.items }];
    if (doc.groups && doc.items.length) fail('묶음을 쓰면 모든 「칸」을 묶음 아래에 둔다');
    if (groups.some((g) => !g.items.length)) fail('빈 묶음이 있다');
    const leaves = groups.flatMap((g) => g.items);
    if (leaves.length < 2 || leaves.length > 16) fail('「칸」 2~16개가 필요하다');
    if (groups.length > 5) fail('묶음은 5개까지');
    doc.groups = groups;
  }
  if (kind === 'pareto') {
    between(3, 12, '항목');
    if (doc.items.some((i) => i.v < 0)) fail('파레토 값은 0 이상이다');
    doc.items.sort((a, b) => b.v - a.v);
    doc.cut ??= 80;
  }
  if (kind === 'bump') {
    if (!doc.cols || doc.cols.length < 2 || doc.cols.length > 8) fail('「열 시점 | 시점」 2~8개가 필요하다');
    between(2, 10, '줄');
    for (const r of doc.items) if (r.ranks.length !== doc.cols.length || r.ranks.some((x) => !Number.isInteger(x) || x < 1)) fail(`「${r.name}」 순위는 열마다 1 이상 정수 하나씩`);
    doc.cols.forEach((_, j) => { const rs = doc.items.map((r) => r.ranks[j]); if (new Set(rs).size !== rs.length) fail(`${doc.cols[j]} 열에 같은 순위가 둘 있다`); });
  }
  if (kind === 'sparkline') {
    between(1, 12, '줄');
    for (const r of doc.items) if (r.vals.length < 2) fail(`「${r.name}」 값이 둘 이상 필요하다`);
  }
  if (kind === 'radar') {
    if (!doc.axes || doc.axes.length < 3 || doc.axes.length > 8) fail('「축 A | B | C」 3~8개가 필요하다');
    between(1, 3, '대상');
    for (const r of doc.items) {
      if (r.vals.length !== doc.axes.length) fail(`「${r.name}」 값 수(${r.vals.length})가 축(${doc.axes.length})과 다르다`);
      if (r.vals.some((v) => v < 0)) fail(`「${r.name}」 레이더 값은 0 이상이다`);
    }
    const top = Math.max(...doc.items.flatMap((r) => r.vals));
    if (doc.max == null) { const st = niceStep(top / 4 || 1); doc.max = Math.ceil(top / st) * st || 1; }
    else if (top > doc.max) fail(`값(${top})이 최대(${doc.max})보다 크다`);
  }
  if (kind === 'bullet') {
    between(1, 8, '줄');
    for (const r of doc.items) {
      if (r.v < 0 || r.target < 0) fail(`「${r.name}」 실적·목표는 0 이상이다`);
      if (r.bands.length > 3 || r.bands.some((b, i) => b <= 0 || (i && b <= r.bands[i - 1]))) fail(`「${r.name}」 구간 경계는 1~3개, 커지는 순서의 양수다`);
    }
  }
  if (kind === 'heatmap') {
    if (!doc.cols || doc.cols.length < 2 || doc.cols.length > 12) fail('「열 A | B」 2~12개가 필요하다');
    between(2, 14, '줄');
    for (const r of doc.items) if (r.vals.length !== doc.cols.length) fail(`「${r.name}」 값 수(${r.vals.length})가 열(${doc.cols.length})과 다르다 — 빈 값은 「-」`);
    if (!doc.items.some((r) => r.vals.some((v) => v != null))) fail('값이 하나도 없다');
  }
  if (kind === 'diverging') {
    if (!doc.cols || doc.cols.length !== 2) fail('「열 왼쪽 이름 | 오른쪽 이름」이 필요하다');
    between(2, 14, '줄');
    if (doc.items.some((r) => r.a < 0 || r.b < 0)) fail('양방향 막대 값은 0 이상이다 — 증감은 폭포나 막대로 그린다');
  }
  if (kind === 'box') {
    between(1, 8, '줄');
    for (const r of doc.items) if (r.vals.length < 5) fail(`「${r.name}」 값이 ${r.vals.length}개 — 다섯 개 미만이면 사분위가 뜻이 없다(점으로 찍는다)`);
  }
  if (kind === 'sankey') {
    between(2, 16, '흐름');
    if (doc.items.some((f) => f.v <= 0)) fail('흐름 값은 양수다');
    if (doc.items.some((f) => f.from === f.to)) fail('제자리로 도는 흐름은 그리지 않는다');
    const names = [...new Set(doc.items.flatMap((f) => [f.from, f.to]))];
    if (names.length > 14) fail('마디는 14개까지');
    const inn = (x) => doc.items.filter((f) => f.to === x).reduce((s, f) => s + f.v, 0), out = (x) => doc.items.filter((f) => f.from === x).reduce((s, f) => s + f.v, 0);
    // 단계: 들어오는 흐름이 없는 마디가 0단, 나머지는 앞 마디 +1(가장 긴 길). 끝 마디는 맨 오른쪽 단에 모은다
    const lvl = new Map(names.map((x) => [x, 0]));
    for (let pass = 0; ; pass++) {
      let moved = false;
      for (const f of doc.items) if (lvl.get(f.to) < lvl.get(f.from) + 1) { lvl.set(f.to, lvl.get(f.from) + 1); moved = true; }
      if (!moved) break;
      if (pass >= names.length) fail('흐름이 되돌아 도는 고리가 있다 — 생키는 한 방향 흐름만 그린다');
    }
    const last = Math.max(...lvl.values());
    // 양의 보존: 거쳐 가는 마디는 들어온 양과 나간 양이 같아야 한다(굵기가 양이므로 새거나 불어나면 그림이 거짓이 된다)
    for (const x of names) {
      const a = inn(x), b = out(x);
      if (a && b && Math.abs(a - b) > 1e-6 * Math.max(a, b)) fail(`「${x}」에 들어온 ${fmtN(a)}과 나간 ${fmtN(b)}이 다르다 — 빠지거나 더해지는 양을 「흐름 … > … 값」으로 밝힌다`);
    }
    doc.nodes = names.map((name) => ({ name, level: out(name) ? lvl.get(name) : last, v: Math.max(inn(name), out(name)) }));
  }
  if (kind === 'gantt') {
    between(1, 12, '일정');
    const all = [...doc.items.flatMap((i) => [i.a, i.b]), ...(doc.marks ?? []).map((m) => m.at)];
    if (new Set(all.map((w) => w.kind)).size > 1) fail('날짜와 「+30일」을 한 그림에 섞지 않는다');
    for (const i of doc.items) if (i.b.t < i.a.t) fail(`「${i.name}」 끝이 시작보다 앞이다`);
    doc.clock = all[0].kind;
  }
  if (kind === 'tilemap') {
    between(2, 17, '지역');
    const seen = new Set(); for (const i of doc.items) { if (seen.has(i.name)) fail(`「${i.name}」을 두 번 적었다`); seen.add(i.name); }
  }
  if (kind === 'grid') {
    between(2, 12, '「칸」');
    const m = doc.items[0].vals.length;
    if (m < 2) fail('「칸」마다 값이 둘 이상 필요하다');
    for (const r of doc.items) if (r.vals.length !== m) fail(`「${r.name}」 값 수(${r.vals.length})가 첫 「칸」(${m})과 다르다 — 격자는 모든 그림이 같은 가로축이다`);
  }
  if (kind === 'compare' && doc.hotCol && !doc.cols.includes(doc.hotCol)) fail(`강조열 「${doc.hotCol}」이 열에 없다`);
}

function parseBoard(lines, doc, fail) {
  doc.blocks = []; let cur = null;
  for (const raw of lines) {
    const t = raw.replace(/\s*%%.*$/, '').trim();
    if (!t) continue;
    let m;
    if ((m = /^---\s*(\S+)(?:\s*\|\s*(.+))?$/.exec(t))) { cur = { form: m[1], caption: (m[2] || '').trim(), lines: [] }; doc.blocks.push(cur); continue; }
    if ((m = /^(출처|주)\s+(.+)$/.exec(t))) { doc.notes.push(`${m[1]}: ${m[2].trim()}`); continue; }
    if ((m = /^요지\s+(.+)$/.exec(t))) { doc.takeaway = m[1].trim(); continue; }   // 판 어디에 적어도 맨 아래 요지 카드 하나
    if (!cur) {
      if ((m = /^제목\s+(.+)$/.exec(t))) { doc.title = m[1].trim(); continue; }
      if ((m = /^부제\s+(.+)$/.exec(t))) { doc.subtitle = m[1].trim(); continue; }
      if ((m = /^테마\s+(책|발표)$/.exec(t))) { doc.theme = m[1]; continue; }
      fail(`첫 「--- 부품」 앞에는 제목·부제·출처만 쓴다: ${t}`);
    }
    cur.lines.push(raw);
  }
  if (!doc.blocks.length) fail('「--- 숫자」처럼 부품을 하나 이상 넣는다');
  if (doc.blocks.length > 6) fail('부품은 6개까지 — 한 판이 한 가지를 말하도록 나눈다');
  return doc;
}

// ── 배치 ─────────────────────────────────────────────
// 모든 부품은 같은 그리기 단위(op)로 배치한다: rect · line · circle · text(글자 상자 box 포함). 그림·draw.io·검사가 이것 하나를 읽는다.
function ops(H) {
  const list = [];
  const text = (s, x, y, size, o = {}) => {
    const w = H.textWidth(s, size), anchor = o.anchor ?? 'start';
    const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    list.push({ t: 'text', s, x, y, size, weight: o.weight ?? 400, fill: o.fill, anchor, role: o.role ?? 'text', room: o.room, box: { x: x0, y: y - size * 0.82, w, h: size * 1.05 } });
  };
  return {
    list, text,
    rect: (x, y, w, h, o = {}) => list.push({ t: 'rect', x, y, w, h, ...o }),
    path: (d, o = {}) => list.push({ t: 'path', d, ...o }),   // 도넛 조각처럼 사각·원으로 못 그리는 면(d 는 부품 안 좌표 — shift 가 transform 으로 옮긴다)
    line: (x1, y1, x2, y2, o = {}) => list.push({ t: 'line', x1, y1, x2, y2, ...o }),
    circle: (cx, cy, r, o = {}) => list.push({ t: 'circle', cx, cy, r, ...o }),
    lines: (arr, x, y, size, lh, o = {}) => { arr.forEach((s, i) => text(s, x, y + i * lh, size, o)); return arr.length * lh; },
  };
}
const shift = (list, dx, dy) => list.map((o) => {
  const c = { ...o };
  if ('x' in c) c.x += dx; if ('y' in c) c.y += dy;
  if ('x1' in c) { c.x1 += dx; c.x2 += dx; c.y1 += dy; c.y2 += dy; }
  if ('cx' in c) { c.cx += dx; c.cy += dy; }
  if (c.t === 'path') { c.tx = (c.tx ?? 0) + dx; c.ty = (c.ty ?? 0) + dy; }
  if (c.box) c.box = { ...c.box, x: c.box.x + dx, y: c.box.y + dy };
  if (c.room) c.room = { ...c.room, x: c.room.x + dx, y: c.room.y + dy };
  if (c.value) c.value = { ...c.value, dx: (c.value.dx ?? 0) + dx, dy: (c.value.dy ?? 0) + dy };   // 값 대조는 부품 안 좌표로 되돌려 한다
  return c;
});

const LAYOUT = {
  steps(doc, T, H, W) {
    const o = ops(H), n = doc.items.length, R = 12, fs = T.size, ss = T.subSize, lh = fs * 1.35, sh = ss * 1.4;
    const horizontal = doc.layout !== '세로' && n <= 5 && W / n >= 96;
    if (horizontal) {
      const cw = W / n, cy = R + 1;
      o.line(cw / 2, cy, W - cw / 2, cy, { stroke: T.line, sw: T.lineW, role: 'connector' });
      let h = 0;
      doc.items.forEach((it, i) => {
        const cx = cw * i + cw / 2, room = cw - 14;
        o.circle(cx, cy, R, { fill: it.em ? T.strong : '#ffffff', stroke: T.strong, sw: 1.2 });
        o.text(String(i + 1), cx, cy + fs * 0.36, fs, { anchor: 'middle', weight: 700, fill: it.em ? '#ffffff' : T.ink, role: 'num' });
        const tl = H.wrap(it.title, fs, room), dl = it.desc ? H.wrap(it.desc, ss, room) : [];
        let y = cy + R + 8 + fs;
        const zone = { x: cx - room / 2, w: room };
        tl.forEach((s) => { o.text(s, cx, y, fs, { anchor: 'middle', weight: 700, fill: T.ink, room: zone }); y += lh; });
        y += 2;
        dl.forEach((s) => { o.text(s, cx, y - fs + ss, ss, { anchor: 'middle', fill: T.sub, room: zone }); y += sh; });
        h = Math.max(h, y - fs + 4);
      });
      return { w: W, h, ops: o.list };
    }
    let y = 0; const tx = R * 2 + 12, room = W - tx - 4, centers = [];
    doc.items.forEach((it, i) => {
      const tl = H.wrap(it.title, fs, room), dl = it.desc ? H.wrap(it.desc, ss, room) : [];
      const rowH = Math.max(R * 2 + 2, tl.length * lh + dl.length * sh + 4);
      const cy = y + R + 1; centers.push(cy);
      o.circle(R + 1, cy, R, { fill: it.em ? T.strong : '#ffffff', stroke: T.strong, sw: 1.2 });
      o.text(String(i + 1), R + 1, cy + fs * 0.36, fs, { anchor: 'middle', weight: 700, fill: it.em ? '#ffffff' : T.ink, role: 'num' });
      let ty = y + fs + 2; const zone = { x: tx, w: room };
      tl.forEach((s) => { o.text(s, tx, ty, fs, { weight: 700, fill: T.ink, room: zone }); ty += lh; });
      dl.forEach((s) => { o.text(s, tx, ty - fs + ss + 1, ss, { fill: T.sub, room: zone }); ty += sh; });
      y += rowH + 12;
    });
    o.list.unshift({ t: 'line', x1: R + 1, y1: centers[0], x2: R + 1, y2: centers.at(-1), stroke: T.line, sw: T.lineW, role: 'connector' });
    return { w: W, h: y - 12, ops: o.list };
  },

  stats(doc, T, H, W) {
    const o = ops(H), n = doc.items.length, per = Math.min(n, W >= 480 ? 3 : 2), cw = W / per, big = 24, ss = T.subSize;
    let y = 0, rowH = 0;
    doc.items.forEach((it, i) => {
      const col = i % per; if (col === 0 && i) { y += rowH + 16; rowH = 0; }
      const x = col * cw + (col ? 14 : 0), room = cw - (col ? 14 : 0) - 10;
      if (col) o.line(col * cw, y, col * cw, y + 58, { stroke: T.lineWeak, sw: 0.6, role: 'grid' });   // 칸 사이 가는 세로 괘선(상자를 두르지 않는다)
      o.rect(x, y, 26, 3, { fill: T.strong });
      const size = H.textWidth(it.value, big) <= room ? big : 19;
      o.text(it.value, x, y + 10 + size * 0.86, size, { weight: 700, fill: T.ink, role: 'value', room: { x, w: room } });
      const ll = H.wrap(it.label, ss, room);
      const h = o.lines(ll, x, y + 10 + size + 8 + ss * 0.86, ss, ss * 1.4, { fill: T.sub, room: { x, w: room } });
      rowH = Math.max(rowH, 10 + size + 8 + h);
    });
    return { w: W, h: y + rowH, ops: o.list };
  },

  share(doc, T, H, W) {
    if (doc.shape === '도넛') return LAYOUT.donut(doc, T, H, W);
    const o = ops(H), ss = T.subSize, BH = 28, unit = doc.unit ?? '';
    const segs = doc.items.map((it, k) => ({ ...it, k }));
    const sum = segs.reduce((s, i) => s + i.v, 0);
    if (doc.total - sum > 1e-9) segs.push({ name: doc.rest, v: doc.total - sum, k: -1 });
    let x = 0;
    const fmt = (v) => `${+v.toFixed(2)}${unit}`;
    const placed = [];
    for (const s of segs) {
      const w = (s.v / doc.total) * W, fill = s.k < 0 ? EMPTY : toneOf(doc.items, s.k);
      o.rect(x, 0, w, BH, { fill, stroke: '#ffffff', sw: w > 2 ? 1 : 0, value: { k: 'w', v: s.v, total: doc.total, W }, role: 'seg' });
      const inside = H.textWidth(fmt(s.v), ss) + 10 <= w;
      if (inside) o.text(fmt(s.v), x + w / 2, BH / 2 + ss * 0.36, ss, { anchor: 'middle', weight: 700, fill: inkOn(fill) ?? T.ink, role: 'inside' });
      // 이름은 막대 아래, 제 몫의 왼쪽 끝에 맞춰 — 자리가 겹치면 한 줄 아래로 내리고 짧은 금으로 몫에 잇는다
      const label = inside ? s.name : `${s.name} ${fmt(s.v)}`, lw = H.textWidth(label, ss) + 8;
      const lx = Math.min(Math.max(0, x), W - lw);
      let row = 0; while (placed.some((p) => p.row === row && lx < p.x2 && lx + lw > p.x1)) row++;
      placed.push({ row, x1: lx, x2: lx + lw });
      const ly = BH + 8 + ss + row * (ss * 1.5);
      o.line(x + 0.5, BH, x + 0.5, ly - ss * 0.9, { stroke: T.lineWeak, sw: 0.6, role: 'leader' });
      o.text(label, lx + 3, ly, ss, { fill: T.ink, weight: s.k < 0 ? 400 : 700, role: 'label' });
      x += w;
    }
    const rows = Math.max(1, ...placed.map((p) => p.row + 1));
    return { w: W, h: BH + 8 + rows * ss * 1.5 + 2, ops: o.list };
  },

  units(doc, T, H, W) {
    const o = ops(H), ss = T.subSize, N = doc.total, cols = N <= 10 ? N : N <= 100 ? 10 : 20;
    let y = 0;
    if (doc.statement) { const sl = H.wrap(doc.statement, 16, W); y += o.lines(sl, 0, 16 * 0.86, 16, 16 * 1.35, { weight: 700, fill: T.ink, role: 'statement' }) + 8; }
    const rows = Math.ceil(N / cols), cell = Math.min(18, Math.floor((W * 0.6) / cols) - 3), gap = 3;
    const gridW = cols * (cell + gap) - gap;
    const fills = []; doc.items.forEach((it, k) => { for (let i = 0; i < it.n; i++) fills.push(k); });
    const glyph = GLYPH[doc.glyph];   // 아이소타입: 칸 대신 사람·문서·동전 — 한 그림은 한 모양(모양이 뜻을 바꾸지 않게)
    for (let i = 0; i < N; i++) {
      const r = Math.floor(i / cols), c = i % cols, k = fills[i], fill = k == null ? EMPTY : TONES[k % TONES.length], cx = c * (cell + gap), cy = y + r * (cell + gap);
      if (glyph) o.path(glyph(cx, cy, cell), { fill, role: 'unit', group: k ?? -1 });
      else o.rect(cx, cy, cell, cell, { fill, rx: cell > 10 ? 2 : 1, role: 'unit', group: k ?? -1 });
    }
    // 범례: 격자 오른쪽(좁으면 아래) — 첫 묶음의 몫을 큰 숫자로, 아래에 묶음마다 칸 수와 전체(와플 카드의 「38% 신규 고객」)
    const unit = doc.unit ?? '', side = W - gridW >= 150, lx = side ? gridW + 20 : 0;
    let ly = side ? y + ss : y + rows * (cell + gap) + 10 + ss;
    if (!doc.statement) {
      const big = 30, pct = `${Math.round((doc.items[0].n / N) * 100)}%`;
      o.text(pct, lx, ly - ss + big * 0.86, big, { weight: 700, fill: T.ink, role: 'big' });
      ly += big + 2;
    }
    const rest = N - doc.items.reduce((s, i) => s + i.n, 0);
    for (const [k, it] of [...doc.items.map((it, k) => [k, it]), ...(rest ? [[-1, { name: '나머지', n: rest }]] : [])]) {
      o.rect(lx, ly - ss * 0.8, 11, 11, { fill: k < 0 ? EMPTY : TONES[k % TONES.length] });
      o.text(`${it.name} ${it.n}${unit}`, lx + 17, ly, ss, { fill: T.ink, weight: k < 0 ? 400 : 700 });
      o.text(`/ ${N}${unit}`, lx + 17 + H.textWidth(`${it.name} ${it.n}${unit} `, ss), ly, ss, { fill: T.sub });
      ly += ss * 1.6;
    }
    const h = Math.max(y + rows * (cell + gap) - gap, ly - ss * 0.9);
    return { w: W, h, ops: o.list };
  },

  scale(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, pad = 8, x0 = pad, x1 = W - pad, len = x1 - x0, BH = 10;
    const X = (v) => x0 + (v / 100) * len;
    // 이름 자리: 띠 위 0줄 → 띠 아래 0줄 → 위 1줄 … (시간선과 같은 규칙). 지시선은 바깥 줄로 나간 이름만.
    const lab = doc.items.map((p) => { const t = H.wrap(p.name, fs, 120), s = p.sub ? H.wrap(p.sub, ss, 120) : []; return { p, t, s, w: Math.max(...t.map((x) => H.textWidth(x, fs)), ...s.map((x) => H.textWidth(x, ss))) + 10, h: t.length * fs * 1.3 + s.length * ss * 1.3 }; });
    const rowH = Math.max(...lab.map((l) => l.h)) + 8, placed = [];
    for (const l of [...lab].sort((a, b) => a.p.at - b.p.at)) {
      const px = X(l.p.at), a = Math.max(0, Math.min(W - l.w, px - l.w / 2)), b = a + l.w;
      let spot = null;
      for (let level = 0; level < 4 && !spot; level++) for (const side of ['up', 'down']) {
        if (placed.some((q) => q.side === side && ((q.level === level && a < q.b && b > q.a) || (q.level < level && px >= q.a - 2 && px <= q.b + 2) || (q.level > level && q.px >= a - 2 && q.px <= b + 2)))) continue;
        spot = { side, level }; break;
      }
      spot ??= { side: 'up', level: 4 };
      Object.assign(l, spot, { a, cx: (a + b) / 2, px }); placed.push({ ...spot, a, b, px });
    }
    const ups = lab.filter((l) => l.side === 'up'), downs = lab.filter((l) => l.side === 'down');
    const top = (ups.length ? Math.max(...ups.map((l) => l.level * rowH + l.h)) : 0) + 14;
    // 띠: 옅은 끝에서 진한 끝으로 다섯 칸(연속 그라디언트는 인쇄에서 띠가 진다)
    for (let i = 0; i < 5; i++) o.rect(x0 + (len / 5) * i, top, len / 5 + 0.3, BH, { fill: ['#efefef', '#d9d9d9', '#bdbdbd', '#9a9a9a', '#767676'][i] });
    let below = top + BH + 10;
    for (const l of lab) {
      o.circle(l.px, top + BH / 2, l.p.em ? 6 : 5, { fill: l.p.em ? T.strong : '#ffffff', stroke: T.strong, sw: 1.4 });
      if (l.side === 'up') {
        let y = top - 8 - l.level * rowH;
        if (l.level) o.line(l.px, top - 2, l.px, y + 2, { stroke: T.lineWeak, sw: 0.6, role: 'leader' });
        [...l.s].reverse().forEach((s) => { o.text(s, l.cx, y, ss, { anchor: 'middle', fill: T.sub, role: 'label' }); y -= ss * 1.3; });
        [...l.t].reverse().forEach((s) => { o.text(s, l.cx, y, fs, { anchor: 'middle', weight: l.p.em ? 700 : 400, fill: T.ink, role: 'label' }); y -= fs * 1.3; });
      } else {
        let y = top + BH + 8 + l.level * rowH;
        if (l.level) o.line(l.px, top + BH + 2, l.px, y, { stroke: T.lineWeak, sw: 0.6, role: 'leader' });
        l.t.forEach((s) => { y += fs * 1.3; o.text(s, l.cx, y - fs * 0.3, fs, { anchor: 'middle', weight: l.p.em ? 700 : 400, fill: T.ink, role: 'label' }); });
        l.s.forEach((s) => { y += ss * 1.3; o.text(s, l.cx, y - ss * 0.3, ss, { anchor: 'middle', fill: T.sub, role: 'label' }); });
        below = Math.max(below, y + 6);
      }
    }
    let y = below + ss;
    o.text(doc.ends[0], x0, y, ss, { fill: T.sub, weight: 700, role: 'end' });
    o.text(doc.ends[1], x1, y, ss, { anchor: 'end', fill: T.sub, weight: 700, role: 'end' });
    y += 10;
    for (const s of doc.spans ?? []) {
      y += 12; const a = X(s.a), b = X(s.b);
      o.line(a, y - 6, a, y, { stroke: T.line, sw: 1 }); o.line(a, y, b, y, { stroke: T.line, sw: 1 }); o.line(b, y - 6, b, y, { stroke: T.line, sw: 1 });
      o.text(s.name, (a + b) / 2, y + ss + 3, ss, { anchor: 'middle', weight: 700, fill: T.ink, role: 'span' });
      y += ss + 8;
    }
    return { w: W, h: y + 2, ops: o.list };
  },

  compare(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, pad = 8, lh = fs * 1.35;
    const keyW = Math.min(W * 0.3, Math.max(...doc.items.map((r) => H.textWidth(r.key, fs))) + 2 * pad + 2);
    const cw = (W - keyW) / doc.cols.length;
    const headH = fs * 1.35 + 2 * 7, hj = doc.hotCol ? doc.cols.indexOf(doc.hotCol) : -1;
    o.rect(0, 0, W, headH, { fill: T.head.fill });
    // 강조열: 머리 칸을 가장 짙게, 아래 칸은 옅은 면 — 「우리가 권하는 안」 한 열만 먼저 읽히게
    if (hj >= 0) o.rect(keyW + cw * hj, 0, cw, headH, { fill: '#111111' });
    doc.cols.forEach((c, j) => o.text(c, keyW + cw * j + cw / 2, headH / 2 + fs * 0.36, fs, { anchor: 'middle', weight: 700, fill: T.head.text, role: 'head', room: { x: keyW + cw * j + 4, w: cw - 8 } }));
    let y = headH; const used = new Set();
    for (const r of doc.items) {
      const kl = H.wrap(r.key, fs, keyW - 2 * pad), cells = r.vals.map((v) => (MARK.test(v) ? [v] : H.wrap(v || '—', fs, cw - 2 * pad - 6)));
      const h = Math.max(kl.length, ...cells.map((c) => c.length)) * lh + 2 * pad;
      const last = r.vals.length - 1;
      if (hj >= 0) o.rect(keyW + cw * hj, y, cw, h, { fill: '#f2f2f2' });
      if (r.mark) { used.add(r.mark); o.rect(keyW + cw * last, y, cw, h, { fill: '#ececec' }); }
      o.lines(kl, pad, y + pad + fs * 0.9, fs, lh, { weight: 700, fill: T.ink, room: { x: pad, w: keyW - 2 * pad } });
      cells.forEach((cl, j) => {
        const marked = r.mark && j === last, struck = r.mark === '-' && j === 0, x = keyW + cw * j + pad + (marked ? 6 : 0);
        if (marked) o.rect(keyW + cw * j, y, 3, h, { fill: T.strong });   // 바뀐 칸: 왼쪽 굵은 금 + 옅은 면 + 굵은 글자
        // ✓·✗·△ 한 글자 칸은 칸 가운데에 크게 — 긍정은 짙게 굵게, 부정은 회색(색 없이 흑백에서 갈린다)
        if (MARK.test(r.vals[j])) { const v = r.vals[j].trim(), pos = /[✓✔○●◎O]/.test(v), neg = /[X×✗✘]/.test(v); o.text(v, keyW + cw * j + cw / 2, y + h / 2 + fs * 0.4, fs * 1.15, { anchor: 'middle', weight: pos ? 700 : 400, fill: neg ? T.sub : T.ink, role: 'mark' }); return; }
        cl.forEach((s, i) => {
          const by = y + pad + fs * 0.9 + i * lh;
          o.text(s, x, by, fs, { weight: marked ? 700 : 400, fill: marked || !r.mark ? T.ink : T.sub, room: { x, w: cw - 2 * pad - 6 } });
          if (struck) o.line(x, by - fs * 0.32, x + H.textWidth(s, fs), by - fs * 0.32, { stroke: T.ink, sw: 0.9, role: 'strike' });
        });
      });
      y += h;
      o.line(0, y, W, y, { stroke: T.lineWeak, sw: 0.6, role: 'grid' });
    }
    o.line(0, y, W, y, { stroke: T.strong, sw: 1.2, role: 'grid' });
    o.line(keyW, headH, keyW, y, { stroke: T.lineWeak, sw: 0.6, role: 'grid' });
    if (used.size) {   // 범례: 쓴 표시만
      let x = 0; y += 10 + ss;
      for (const [mk, name] of [['~', '바뀐 곳'], ['+', '새로 생긴 것'], ['-', '없어진 것(앞 열에 취소선)']]) if (used.has(mk)) {
        o.rect(x, y - ss * 0.8, 3, 11, { fill: T.strong }); o.rect(x + 3, y - ss * 0.8, 9, 11, { fill: '#ececec' });
        o.text(`${mk === '~' ? '' : mk === '+' ? '신설 · ' : '삭제 · '}${name}`, x + 17, y, ss, { fill: T.sub });
        x += 17 + H.textWidth(`${mk === '~' ? '' : mk === '+' ? '신설 · ' : '삭제 · '}${name}`, ss) + 18;
      }
      y += 4;
    }
    return { w: W, h: y, ops: o.list };
  },

  dumbbell(doc, T, H, W) {
    if (doc.shape === '기울기') return LAYOUT.slope(doc, T, H, W);
    const o = ops(H), fs = T.size, ss = T.subSize, unit = doc.unit ?? '';
    const vals = doc.items.flatMap((r) => [r.a, r.b]), lo = Math.min(0, ...vals), hiRaw = Math.max(...vals);
    const step = niceStep((hiRaw - lo) / 5), hi = Math.ceil(hiRaw / step) * step;
    const keyW = Math.min(W * 0.28, Math.max(...doc.items.map((r) => H.textWidth(r.name, fs))) + 12);
    const vw = Math.max(...vals.map((v) => H.textWidth(fmtN(v) + unit, ss))) + 8;
    const x0 = keyW + vw, x1 = W - vw, X = (v) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
    // 범례(위): ○ 전 · ● 후
    o.circle(keyW + 5, 6, 4.5, { fill: '#ffffff', stroke: T.strong, sw: 1.4 }); o.text(doc.cols[0], keyW + 14, 6 + ss * 0.36, ss, { fill: T.ink });
    const bx = keyW + 14 + H.textWidth(doc.cols[0], ss) + 16;
    o.circle(bx, 6, 4.5, { fill: T.strong, stroke: T.strong, sw: 1.4 }); o.text(doc.cols[1], bx + 9, 6 + ss * 0.36, ss, { fill: T.ink });
    let y = 26; const rowH = 26;
    for (let v = lo; v <= hi + 1e-9; v += step) o.line(X(v), y - 4, X(v), y + rowH * doc.items.length - 6, { stroke: v === 0 ? T.line : '#e4e4e4', sw: v === 0 ? 0.9 : 0.6, role: 'grid' });
    for (const r of doc.items) {
      const cy = y + rowH / 2 - 4, xa = X(r.a), xb = X(r.b), up = r.b >= r.a;
      const ink = !doc.items.some((i) => i.em) || r.em ? T.strong : '#a9a9a9';   // 강조 줄이 있으면 나머지는 물러난다
      o.text(r.name, keyW - 10, cy + fs * 0.36, fs, { anchor: 'end', fill: T.ink, weight: r.em ? 700 : 400, role: 'key' });
      o.line(xa, cy, xb, cy, { stroke: ink, sw: 2.2 });
      o.circle(xa, cy, 4.5, { fill: '#ffffff', stroke: ink, sw: 1.4, value: { k: 'x', v: r.a, lo, hi, x0, x1 } });
      o.circle(xb, cy, 4.5, { fill: ink, stroke: ink, sw: 1.4, value: { k: 'x', v: r.b, lo, hi, x0, x1 } });
      o.text(fmtN(r.a) + unit, up ? xa - 8 : xa + 8, cy + ss * 0.36, ss, { anchor: up ? 'end' : 'start', fill: T.sub, role: 'value' });
      o.text(fmtN(r.b) + unit, up ? xb + 8 : xb - 8, cy + ss * 0.36, ss, { anchor: up ? 'start' : 'end', fill: T.ink, weight: 700, role: 'value' });
      y += rowH;
    }
    for (let v = lo; v <= hi + 1e-9; v += step) o.text(fmtN(v), X(v), y + ss, ss, { anchor: 'middle', fill: T.sub, role: 'tick' });
    return { w: W, h: y + ss + 4, ops: o.list };
  },

  // 도넛: 항목 2~5개. 가운데에 합계(또는 「가운데 값 | 설명」), 오른쪽에 이름·비율 목록. 조각 각도는 값에 비례(check 대조)
  donut(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, R = 66, r = 40, cx = R + 2, cy = R + 2, unit = doc.unit ?? '';
    const segs = doc.items.map((it, k) => ({ ...it, k, fill: toneOf(doc.items, k) }));
    const sum = segs.reduce((s, i) => s + i.v, 0);
    if (doc.total - sum > 1e-9) segs.push({ name: doc.rest, v: doc.total - sum, k: -1, fill: EMPTY });
    let a = -Math.PI / 2;
    const pt = (rad, t) => `${(cx + rad * Math.cos(t)).toFixed(2)},${(cy + rad * Math.sin(t)).toFixed(2)}`;
    for (const s of segs) {
      const span = (s.v / doc.total) * Math.PI * 2, b = a + span, big = span > Math.PI ? 1 : 0;
      const d = span >= Math.PI * 2 - 1e-6 ? `M${pt(R, a)} A${R},${R} 0 1 1 ${pt(R, a + Math.PI)} A${R},${R} 0 1 1 ${pt(R, a)} Z M${pt(r, a)} A${r},${r} 0 1 0 ${pt(r, a + Math.PI)} A${r},${r} 0 1 0 ${pt(r, a)} Z`
        : `M${pt(R, a)} A${R},${R} 0 ${big} 1 ${pt(R, b)} L${pt(r, b)} A${r},${r} 0 ${big} 0 ${pt(r, a)} Z`;
      o.path(d, { fill: s.fill, stroke: '#ffffff', sw: 1.5, value: { k: 'angle', v: s.v, total: doc.total, span }, role: 'seg' });
      a = b;
    }
    const [cv, cl] = doc.center ?? [`${fmtN(sum)}${unit}`, '합계'];
    o.text(cv, cx, cy + 4, 18, { anchor: 'middle', weight: 700, fill: T.ink, role: 'center', room: { x: cx - r + 4, w: 2 * r - 8 } });
    if (cl) o.text(cl, cx, cy + 4 + ss * 1.4, ss, { anchor: 'middle', fill: T.sub, room: { x: cx - r + 4, w: 2 * r - 8 } });
    const lx = 2 * R + 28, rowH = ss * 2, top = cy - (segs.length * rowH) / 2 + ss;
    const pw = Math.max(...segs.map((s) => H.textWidth(`${Math.round((s.v / doc.total) * 100)}%`, fs)));
    segs.forEach((s, i) => {
      const y = top + i * rowH, hot = s.em || (!segs.some((x) => x.em) && i === 0);
      o.rect(lx, y - ss * 0.85, 11, 11, { fill: s.fill });
      o.text(s.name, lx + 18, y, fs, { fill: T.ink, weight: hot ? 700 : 400, room: { x: lx + 18, w: W - lx - 18 - pw - 16 } });
      o.text(`${Math.round((s.v / doc.total) * 100)}%`, W - 2, y, fs, { anchor: 'end', weight: hot ? 700 : 400, fill: hot ? T.ink : T.sub });
    });
    return { w: W, h: 2 * R + 4, ops: o.list };
  },

  // 기울기: 두 시점을 양 끝 세로축에, 이름·값을 바깥에. 붙은 이름은 위아래로 민다(선은 제자리)
  slope(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, unit = doc.unit ?? '', hot = doc.items.some((i) => i.em);
    const vals = doc.items.flatMap((r) => [r.a, r.b]), lo = Math.min(...vals), hi = Math.max(...vals), Hh = Math.max(140, doc.items.length * 30);
    const lab = (r, v) => `${r.name} ${fmtN(v)}${unit}`;
    const lw = Math.max(...doc.items.map((r) => H.textWidth(lab(r, r.a), fs))) + 12, rw = Math.max(...doc.items.map((r) => H.textWidth(lab(r, r.b), fs))) + 12;
    const xa = lw, xb = W - rw, top = 26, Y = (v) => top + (hi === lo ? Hh / 2 : ((hi - v) / (hi - lo)) * Hh);
    o.text(doc.cols[0], xa, 12, ss, { anchor: 'middle', weight: 700, fill: T.sub }); o.text(doc.cols[1], xb, 12, ss, { anchor: 'middle', weight: 700, fill: T.sub });
    o.line(xa, top - 6, xa, top + Hh + 6, { stroke: T.lineWeak, sw: 0.6, role: 'grid' }); o.line(xb, top - 6, xb, top + Hh + 6, { stroke: T.lineWeak, sw: 0.6, role: 'grid' });
    const spread = (ys) => { const idx = ys.map((y, i) => [y, i]).sort((p, q) => p[0] - q[0]), out = [...ys]; let last = -1e9; for (const [y, i] of idx) { out[i] = Math.max(y, last + fs * 1.25); last = out[i]; } return out; };
    const la = spread(doc.items.map((r) => Y(r.a))), lb = spread(doc.items.map((r) => Y(r.b)));
    doc.items.forEach((r, i) => {
      const ink = !hot || r.em ? T.strong : '#b0b0b0', ya = Y(r.a), yb = Y(r.b);
      o.line(xa, ya, xb, yb, { stroke: ink, sw: r.em ? 2.4 : 1.6 });
      o.circle(xa, ya, 3.5, { fill: ink, stroke: ink, sw: 1, value: { k: 'y', v: r.a, lo, hi, y0: top, h: Hh } });
      o.circle(xb, yb, 3.5, { fill: ink, stroke: ink, sw: 1, value: { k: 'y', v: r.b, lo, hi, y0: top, h: Hh } });
      o.text(lab(r, r.a), xa - 8, la[i] + fs * 0.36, fs, { anchor: 'end', fill: !hot || r.em ? T.ink : T.sub, weight: r.em ? 700 : 400 });
      o.text(lab(r, r.b), xb + 8, lb[i] + fs * 0.36, fs, { fill: !hot || r.em ? T.ink : T.sub, weight: r.em ? 700 : 400 });
    });
    return { w: W, h: Math.max(top + Hh + 8, ...la.map((y) => y + fs), ...lb.map((y) => y + fs)), ops: o.list };
  },

  // 폭포: 시작 → 증감 → 끝. 시작·끝은 짙은 막대, 증가는 중간 회색, 감소는 옅은 회색. 막대 사이 점선이 이어진 값을 잇는다
  waterfall(doc, T, H, W) {
    const o = ops(H), ss = T.subSize, unit = doc.unit ?? '';
    const cats = [{ name: doc.start.name, a: 0, b: doc.start.v, kind: 'total' }];
    let run = doc.start.v;
    for (const it of doc.items) { cats.push({ name: it.name, a: run, b: run + it.v, kind: it.v >= 0 ? 'up' : 'down', d: it.v }); run += it.v; }
    cats.push({ name: doc.end.name, a: 0, b: doc.end.v, kind: 'total' });
    const vals = cats.flatMap((c) => [c.a, c.b]), lo = Math.min(0, ...vals), step = niceStep((Math.max(...vals) - lo) / 4), hi = Math.ceil(Math.max(...vals) / step) * step;
    const tickW = Math.max(...[lo, hi].map((v) => H.textWidth(fmtN(v), ss))) + 8, top = 22 + ss, PH = 150, x0 = tickW, pw = W - x0;
    const Y = (v) => top + ((hi - v) / (hi - lo)) * PH, slot = pw / cats.length, bw = Math.min(46, slot * 0.62);
    o.rect(W - 120, 4, 9, 9, { fill: '#6f6f6f' }); o.text('증가', W - 107, 4 + ss * 0.8, ss, { fill: T.sub });
    o.rect(W - 64, 4, 9, 9, { fill: '#cfcfcf' }); o.text('감소', W - 51, 4 + ss * 0.8, ss, { fill: T.sub });
    for (let v = lo; v <= hi + 1e-9; v += step) { o.line(x0, Y(v), W, Y(v), { stroke: v === 0 ? T.line : '#e6e6e6', sw: v === 0 ? 0.9 : 0.6, role: 'grid' }); o.text(fmtN(v), x0 - 6, Y(v) + ss * 0.36, ss, { anchor: 'end', fill: T.sub, role: 'tick' }); }
    cats.forEach((c, i) => {
      const x = x0 + slot * i + (slot - bw) / 2, yt = Y(Math.max(c.a, c.b)), yb = Y(Math.min(c.a, c.b));
      o.rect(x, yt, bw, Math.max(1, yb - yt), { fill: c.kind === 'total' ? T.strong : c.kind === 'up' ? '#6f6f6f' : '#cfcfcf', value: { k: 'yr', a: Math.min(c.a, c.b), b: Math.max(c.a, c.b), lo, hi, y0: top, h: PH }, role: 'bar' });
      if (i < cats.length - 1) o.line(x + bw, Y(c.b), x + slot, Y(c.b), { stroke: T.lineWeak, sw: 0.7, dash: '2 2', role: 'connector' });
      const label = c.kind === 'total' ? fmtN(c.b) : `${c.d >= 0 ? '+' : '−'}${fmtN(Math.abs(c.d))}`;
      o.text(label, x + bw / 2, yt - 5, ss, { anchor: 'middle', weight: c.kind === 'total' ? 700 : 400, fill: c.kind === 'total' ? T.ink : T.sub, role: 'value' });
      H.wrap(c.name, ss, slot - 4).forEach((s, j) => o.text(s, x + bw / 2, top + PH + 6 + ss + j * ss * 1.3, ss, { anchor: 'middle', weight: c.kind === 'total' ? 700 : 400, fill: T.ink, role: 'tick', room: { x: x0 + slot * i + 1, w: slot - 2 } }));
    });
    if (unit) o.text(`단위: ${unit}`, 0, 4 + ss * 0.8, ss, { fill: T.sub });
    const maxLines = Math.max(...cats.map((c) => H.wrap(c.name, ss, slot - 4).length));
    return { w: W, h: top + PH + 8 + maxLines * ss * 1.3, ops: o.list };
  },

  // 전환 깔때기: 단계마다 값에 비례하는 가운데 막대, 왼쪽에 이름·값, 오른쪽에 전 단계 대비 %. 가장 크게 빠지는 단계(또는 !)를 짙게
  conversion(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, unit = doc.unit ?? '', items = doc.items, max = items[0].v;
    const LW = Math.max(...items.map((i) => Math.max(H.textWidth(i.name, fs), H.textWidth(fmtN(i.v) + unit, ss)))) + 14, RW = 72, BW = W - LW - RW, mid = LW + BW / 2;
    const rates = items.map((it, i) => (i ? it.v / items[i - 1].v : null));
    const worst = items.some((i) => i.em) ? items.findIndex((i) => i.em) : rates.reduce((w, r, i) => (r != null && (w < 0 || r < rates[w]) ? i : w), -1);
    o.text('전 단계 대비', W - 2, ss, ss, { anchor: 'end', fill: T.sub });
    const rowH = 40, top = ss + 10;
    items.forEach((it, i) => {
      const y = top + i * rowH, bw = Math.max(3, (it.v / max) * BW), hot = i === worst;
      o.rect(mid - bw / 2, y, bw, 24, { fill: hot ? T.strong : '#d4d4d4', rx: 3, value: { k: 'w', v: it.v, total: max, W: BW }, role: 'bar' });
      if (i < items.length - 1) {
        const nb = Math.max(3, (items[i + 1].v / max) * BW);
        o.line(mid - bw / 2, y + 24, mid - nb / 2, y + rowH, { stroke: '#cfcfcf', sw: 0.8, role: 'connector' }); o.line(mid + bw / 2, y + 24, mid + nb / 2, y + rowH, { stroke: '#cfcfcf', sw: 0.8, role: 'connector' });
      }
      o.text(it.name, LW - 10, y + 10, fs, { anchor: 'end', weight: hot ? 700 : 400, fill: T.ink });
      o.text(fmtN(it.v) + unit, LW - 10, y + 10 + ss * 1.25, ss, { anchor: 'end', fill: T.sub });
      if (i) o.text(`${Math.round(rates[i] * 100)}%`, W - 2, y + 12 + fs * 0.36, fs, { anchor: 'end', weight: hot ? 700 : 400, fill: hot ? T.ink : T.sub });
    });
    return { w: W, h: top + (items.length - 1) * rowH + 26, ops: o.list };
  },

  // 트리맵: 묶음을 먼저 면적으로 나누고, 묶음 안 칸을 다시 나눈다(긴 변을 따라 둘로 — 합이 반에 가깝게). 칸 면적은 값에 비례(check 대조).
  // 묶음 이름은 묶음의 왼쪽 위에 얹는다(띠를 따로 두면 면적이 값과 어긋난다). 이름을 못 싣는 작은 칸은 결함 — 「기타」로 합친다
  treemap(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, Ht = Math.round(Math.min(280, W * 0.52)), unit = doc.unit ?? '';
    const total = doc.groups.reduce((s, g) => s + g.items.reduce((t, i) => t + i.v, 0), 0), area = W * Ht;
    const split = (list, x, y, w, h, out) => {
      if (list.length === 1) { out.push({ ...list[0], x, y, w, h }); return; }
      const sorted = [...list].sort((p, q) => q.v - p.v), sum = sorted.reduce((s, i) => s + i.v, 0);
      let acc = 0, k = 0; while (k < sorted.length - 1 && acc + sorted[k].v <= sum / 2) acc += sorted[k++].v;
      if (k === 0) acc = sorted[k++].v;
      const A = sorted.slice(0, k), B = sorted.slice(k), f = acc / sum;
      if (w >= h) { split(A, x, y, w * f, h, out); split(B, x + w * f, y, w * (1 - f), h, out); }
      else { split(A, x, y, w, h * f, out); split(B, x, y + h * f, w, h * (1 - f), out); }
    };
    const gr = []; split(doc.groups.map((g, gi) => ({ g, gi, v: g.items.reduce((t, i) => t + i.v, 0) })), 0, 0, W, Ht, gr);
    const hot = doc.groups.some((g) => g.items.some((i) => i.em)), GT = ['#5a5a5a', '#8a8a8a', '#ababab', '#c6c6c6', '#dcdcdc'];
    let hidden = 0;
    for (const G of gr) {
      const leaves = []; split(G.g.items, G.x, G.y, G.w, G.h, leaves);
      const named = doc.groups.length > 1 && G.g.name;
      for (const L of leaves) {
        const fill = hot ? (L.em ? T.strong : G.gi % 2 ? '#d0d0d0' : '#dddddd') : GT[G.gi % GT.length];
        o.rect(L.x, L.y, L.w, L.h, { fill, stroke: '#ffffff', sw: 2, value: { k: 'area', v: L.v, total, area }, role: 'cell' });
        const top = named && Math.abs(L.y - G.y) < 0.5 && Math.abs(L.x - G.x) < 0.5 ? ss * 1.5 : 0, ink = inkOn(fill) ?? T.ink;
        const pct = `${Math.round((L.v / total) * 100)}%`, room = L.w - 12;
        const nl = H.wrap(L.name, ss, room);
        if (L.h - top >= nl.length * ss * 1.3 + ss * 1.3 + 8 && nl.every((s) => H.textWidth(s, ss) <= room)) {
          nl.forEach((s, j) => o.text(s, L.x + 6, L.y + top + 4 + ss + j * ss * 1.3, ss, { weight: 700, fill: ink, room: { x: L.x + 4, w: L.w - 8 } }));
          o.text(pct, L.x + 6, L.y + top + 4 + ss + nl.length * ss * 1.3, ss, { fill: ink, room: { x: L.x + 4, w: L.w - 8 } });
        } else hidden++;
      }
      // 묶음 이름은 묶음 왼쪽 위 칸 위에 앉는다 — 그 칸의 면 밝기로 글자색을 정한다
      const corner = leaves.find((L) => Math.abs(L.y - G.y) < 0.5 && Math.abs(L.x - G.x) < 0.5), cf = hot ? (corner?.em ? T.strong : G.gi % 2 ? '#d0d0d0' : '#dddddd') : GT[G.gi % GT.length];
      if (named) o.text(`${G.g.name} ${Math.round((G.v / total) * 100)}%`, G.x + 6, G.y + ss + 3, ss, { weight: 700, fill: inkOn(cf) ?? T.ink, role: 'group', room: { x: G.x + 2, w: G.w - 4 } });
    }
    if (unit) o.text(`단위: ${unit}`, W, Ht + ss + 4, ss, { anchor: 'end', fill: T.sub });
    return { w: W, h: Ht + (unit ? ss + 6 : 0), ops: o.list, hidden };
  },

  // 파레토: 큰 순서 막대(전체 대비 %) + 누적 % 선 + 기준선(80%). 기준을 처음 넘는 데까지 짙게 — 「상위 몇 개가 몇 %」
  pareto(doc, T, H, W) {
    const o = ops(H), ss = T.subSize, items = doc.items, total = items.reduce((s, i) => s + i.v, 0);
    const x0 = H.textWidth('100%', ss) + 8, top = 14, PH = 150, pw = W - x0 - 34, slot = pw / items.length, bw = Math.min(34, slot * 0.6);
    const Y = (p) => top + ((100 - p) / 100) * PH;
    for (const p of [0, 50, 100]) { o.line(x0, Y(p), x0 + pw, Y(p), { stroke: p ? '#e6e6e6' : T.line, sw: p ? 0.6 : 0.9, role: 'grid' }); o.text(`${p}%`, x0 - 6, Y(p) + ss * 0.36, ss, { anchor: 'end', fill: T.sub, role: 'tick' }); }
    o.line(x0, Y(doc.cut), x0 + pw, Y(doc.cut), { stroke: T.line, sw: 0.8, dash: '4 3' }); o.text(`${doc.cut}%`, x0 + pw + 4, Y(doc.cut) + ss * 0.36, ss, { fill: T.sub });
    let cum = 0, cross = -1; const pts = [];
    items.forEach((it, i) => {
      const share = (it.v / total) * 100; cum += share;
      if (cross < 0 && cum >= doc.cut - 1e-9) cross = i;
      const x = x0 + slot * i + (slot - bw) / 2;
      o.rect(x, Y(share), bw, Y(0) - Y(share), { fill: cross < 0 || cross === i ? T.strong : '#d4d4d4', value: { k: 'yr', a: 0, b: share, lo: 0, hi: 100, y0: top, h: PH }, role: 'bar' });
      pts.push([x + bw / 2, Y(cum)]);
    });
    pts.slice(1).forEach((p, i) => o.line(pts[i][0], pts[i][1], p[0], p[1], { stroke: T.strong, sw: 1.4 }));
    pts.forEach((p, i) => o.circle(p[0], p[1], i === cross ? 4 : 2.5, { fill: T.strong, stroke: T.strong, sw: 1 }));
    let c2 = 0; const cumAt = items.map((it) => (c2 += (it.v / total) * 100));
    // 「상위 n개 m%」는 기준 점선 아래, 누적선이 지나가지 않는 오른쪽 아래에
    o.text(`상위 ${cross + 1}개 ${Math.round(cumAt[cross])}%`, pts[cross][0] + 8, Math.max(pts[cross][1], Y(doc.cut)) + ss + 6, ss, { weight: 700, fill: T.ink, role: 'note' });
    const fit = items.every((it) => H.textWidth(it.name, ss) <= slot - 2);
    items.forEach((it, i) => o.text(fit ? it.name : `${i + 1}`, x0 + slot * i + slot / 2, Y(0) + 6 + ss, ss, { anchor: 'middle', fill: T.ink, role: 'tick', room: { x: x0 + slot * i, w: slot } }));
    let y = Y(0) + 8 + ss * 1.4;
    if (!fit) { const legend = items.map((it, i) => `${i + 1} ${it.name}`).join(' · '); y += 4 + H.wrap(legend, ss, W).reduce((h, s, j) => { o.text(s, 0, y + ss + j * ss * 1.35, ss, { fill: T.sub }); return h + ss * 1.35; }, 0); }
    return { w: W, h: y + 2, ops: o.list };
  },

  // 순위(범프): 시점마다 순위 자리에 점, 같은 대상을 선으로. 왼쪽·오른쪽 끝에 이름. 강조(!) 하나만 짙게
  bump(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, n = doc.items.length, m = doc.cols.length, hot = doc.items.some((i) => i.em);
    const nameW = Math.max(...doc.items.map((r) => H.textWidth(r.name, fs))) + 14, gap = 28, top = ss + 14;
    const x0 = nameW, x1 = W - nameW, X = (j) => x0 + (m === 1 ? 0 : ((x1 - x0) * j) / (m - 1)), maxRank = Math.max(...doc.items.flatMap((r) => r.ranks));
    const Y = (rank) => top + (rank - 1) * gap;
    doc.cols.forEach((c, j) => o.text(c, X(j), ss, ss, { anchor: 'middle', weight: 700, fill: T.sub }));
    for (let k = 1; k <= maxRank; k++) o.line(x0, Y(k), x1, Y(k), { stroke: '#efefef', sw: 0.6, role: 'grid' });
    const order = [...doc.items].sort((a, b) => (a.em ? 1 : 0) - (b.em ? 1 : 0));   // 강조 줄을 맨 위에 그린다
    for (const r of order) {
      const ink = !hot || r.em ? T.strong : '#b5b5b5';
      for (let j = 1; j < m; j++) o.line(X(j - 1), Y(r.ranks[j - 1]), X(j), Y(r.ranks[j]), { stroke: ink, sw: r.em ? 2.6 : 1.6 });
      r.ranks.forEach((rk, j) => o.circle(X(j), Y(rk), 4, { fill: ink, stroke: '#ffffff', sw: 1 }));
    }
    for (const r of doc.items) {
      const f = !hot || r.em ? T.ink : T.sub, w = r.em ? 700 : 400;
      o.text(r.name, x0 - 10, Y(r.ranks[0]) + fs * 0.36, fs, { anchor: 'end', fill: f, weight: w });
      o.text(r.name, x1 + 10, Y(r.ranks.at(-1)) + fs * 0.36, fs, { fill: f, weight: w });
    }
    return { w: W, h: Y(Math.max(maxRank, n)) + 10, ops: o.list };
  },

  // 추세표(스파크라인): 이름 · 작은 추세선 · 최근 값 · 처음 대비. 줄마다 제 높이 척도(모양만 견준다 — 표가 값을 말한다)
  sparkline(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, unit = doc.unit ?? '', hot = doc.items.some((i) => i.em);
    const nameW = Math.min(W * 0.32, Math.max(...doc.items.map((r) => H.textWidth(r.name, fs))) + 16), lastW = 74, chW = 78, SW = W - nameW - lastW - chW - 12;
    const rowH = 28, top = ss + 10;
    o.text(doc.span ? `추이(${doc.span})` : '추이', nameW + SW / 2, ss, ss, { anchor: 'middle', fill: T.sub });
    o.text('최근', nameW + SW + 12 + lastW - 4, ss, ss, { anchor: 'end', fill: T.sub }); o.text('처음 대비', W - 2, ss, ss, { anchor: 'end', fill: T.sub });
    o.line(0, top - 2, W, top - 2, { stroke: T.strong, sw: 1.2, role: 'grid' });
    doc.items.forEach((r, i) => {
      const y = top + i * rowH, lo = Math.min(...r.vals), hi = Math.max(...r.vals), ink = !hot || r.em ? T.strong : '#9a9a9a';
      const px = (k) => nameW + 4 + (k / (r.vals.length - 1)) * (SW - 12), py = (v) => y + rowH - 8 - (hi === lo ? 0.5 : (v - lo) / (hi - lo)) * (rowH - 14);
      o.text(r.name, 4, y + rowH / 2 + fs * 0.36, fs, { fill: T.ink, weight: r.em ? 700 : 400, room: { x: 0, w: nameW - 6 } });
      r.vals.slice(1).forEach((v, k) => o.line(px(k), py(r.vals[k]), px(k + 1), py(v), { stroke: ink, sw: r.em ? 1.8 : 1.3 }));
      o.circle(px(r.vals.length - 1), py(r.vals.at(-1)), 2.6, { fill: ink, stroke: ink, sw: 1 });
      o.text(`${fmtN(r.vals.at(-1))}${unit}`, nameW + SW + 12 + lastW - 4, y + rowH / 2 + fs * 0.36, fs, { anchor: 'end', weight: 700, fill: T.ink });
      const ch = r.vals[0] ? ((r.vals.at(-1) - r.vals[0]) / Math.abs(r.vals[0])) * 100 : 0;
      o.text(`${ch >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(ch))}%`, W - 2, y + rowH / 2 + ss * 0.36, ss, { anchor: 'end', weight: r.em ? 700 : 400, fill: ch >= 0 ? T.ink : T.sub });
      o.line(0, y + rowH, W, y + rowH, { stroke: '#e2e2e2', sw: 0.6, role: 'grid' });
    });
    return { w: W, h: top + doc.items.length * rowH + 2, ops: o.list };
  },

  // 레이더: 축 3~8개의 다각형. 고리 넷은 최대의 1/4씩. 대상 하나면 축 이름 옆에 값을 적는다(지면에는 마우스가 없다).
  // 대상이 둘셋이면 실선·긴 점선·짧은 점선으로 가른다(색 없이). 꼭짓점 거리는 값에 비례(check 대조)
  radar(doc, T, H, W) {
    const o = ops(H), ss = T.subSize, n = doc.axes.length, hot = doc.items.some((i) => i.em), multi = doc.items.length > 1, unit = doc.unit ?? '';
    const labels = doc.axes.map((a, k) => (multi ? a : `${a} ${fmtN(doc.items[0].vals[k])}${unit}`));
    const labW = Math.max(...labels.map((s) => H.textWidth(s, ss))) + 10, legendH = multi ? ss * 2 : 0;
    const R = Math.max(56, Math.min(108, (W - 2 * labW) / 2 - 4)), cx = W / 2, cy = legendH + ss * 2 + 4 + R;
    const ang = (k) => -Math.PI / 2 + (k * 2 * Math.PI) / n, P = (k, r) => [cx + r * Math.cos(ang(k)), cy + r * Math.sin(ang(k))];
    const poly = (pts) => pts.map((p, j) => `${j ? 'L' : 'M'}${f2(p[0])},${f2(p[1])}`).join(' ') + ' Z';
    for (let q = 1; q <= 4; q++) o.path(poly(doc.axes.map((_, k) => P(k, (R * q) / 4))), { fill: 'none', stroke: q === 4 ? '#b5b5b5' : '#e0e0e0', sw: q === 4 ? 0.9 : 0.6 });
    doc.axes.forEach((_, k) => { const [x, y] = P(k, R); o.line(cx, cy, x, y, { stroke: '#e0e0e0', sw: 0.6, role: 'grid' }); });
    const STROKE = ['#1e1e1e', '#6a6a6a', '#9a9a9a'], DASH = [null, '5 3', '1.5 2.5'];
    const style = (r, i) => (hot ? { ink: r.em ? T.strong : '#b0b0b0', dash: null, sw: r.em ? 2.2 : 1.4 } : { ink: STROKE[i], dash: DASH[i], sw: i ? 1.6 : 2.2 });
    const order = doc.items.map((r, i) => ({ r, i })).sort((a, b) => (a.r.em ? 1 : 0) - (b.r.em ? 1 : 0) || b.i - a.i);
    for (const { r, i } of order) {
      const s = style(r, i), pts = r.vals.map((v, k) => P(k, (v / doc.max) * R));
      o.path(poly(pts), { fill: (hot ? r.em : i === 0) ? 'rgba(30,30,30,0.10)' : 'none', stroke: s.ink, sw: s.sw, dash: s.dash });
      pts.forEach((p, k) => o.circle(p[0], p[1], 2.8, { fill: s.ink, stroke: '#ffffff', sw: 0.8, value: { k: 'r', v: r.vals[k], max: doc.max, R, cx, cy } }));
    }
    labels.forEach((s, k) => {
      const t = ang(k), c = Math.cos(t), sn = Math.sin(t), [x, y] = P(k, R + 8), anchor = Math.abs(c) < 0.2 ? 'middle' : c > 0 ? 'start' : 'end';
      o.text(s, x, y + ss * 0.36 + (sn > 0.5 ? ss * 0.55 : sn < -0.5 ? -ss * 0.25 : 0), ss, { anchor, weight: 700, fill: T.ink, role: 'axis' });
    });
    if (multi) {
      let x = 0;
      doc.items.forEach((r, i) => {
        const s = style(r, i);
        o.line(x, ss * 0.55, x + 20, ss * 0.55, { stroke: s.ink, sw: s.sw, dash: s.dash, role: 'grid' });
        o.text(r.name, x + 26, ss * 0.55 + ss * 0.36, ss, { fill: T.ink, weight: r.em ? 700 : 400 });
        x += 26 + H.textWidth(r.name, ss) + 18;
      });
    }
    // 눈금은 꼭짓점 곁에 두면 값 점과 엉킨다 — 아래 한 줄로 척도를 말한다
    const note = `고리 간격 ${fmtN(doc.max / 4)}${unit} · 가장 큰 고리 ${fmtN(doc.max)}${unit}`;
    o.text(note, W / 2, cy + R + ss * 2.6, ss * 0.92, { anchor: 'middle', fill: T.sub, role: 'note' });
    return { w: W, h: cy + R + ss * 3, ops: o.list };
  },

  // 불릿: 줄마다 질적 구간(짙은 = 낮음) 위에 실적 막대(가는 짙은 띠)와 목표 눈금. 모든 줄이 한 척도(0부터) — 길이가 값에 비례
  bullet(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, unit = doc.unit ?? '';
    const max0 = Math.max(...doc.items.flatMap((r) => [r.v, r.target, ...r.bands])), step = niceStep(max0 / 4 || 1), max = Math.ceil(max0 / step) * step;
    const keyW = Math.min(W * 0.28, Math.max(...doc.items.map((r) => H.textWidth(r.name, fs))) + 14);
    const vw = Math.max(...doc.items.flatMap((r) => [H.textWidth(`${fmtN(r.v)}${unit}`, fs), H.textWidth(`목표 ${fmtN(r.target)}`, ss)])) + 12;
    const x0 = keyW, BW = W - keyW - vw, X = (v) => x0 + (v / max) * BW, rowH = 34, BH = 16, BANDS = ['#c4c4c4', '#d6d6d6', '#e6e6e6', '#f1f1f1'];
    o.rect(x0, 3, 16, 5, { fill: T.strong }); o.text('실적', x0 + 21, ss * 0.8, ss, { fill: T.sub });
    const lx = x0 + 21 + H.textWidth('실적', ss) + 16;
    o.rect(lx, 0, 2, 11, { fill: T.strong }); o.text('목표', lx + 7, ss * 0.8, ss, { fill: T.sub });
    const gx = lx + 7 + H.textWidth('목표', ss) + 16;
    BANDS.slice(0, 3).forEach((b, k) => o.rect(gx + k * 9, 1, 9, 9, { fill: b }));
    o.text('구간(짙을수록 낮음)', gx + 31, ss * 0.8, ss, { fill: T.sub });
    let y = ss + 12;
    doc.items.forEach((r) => {
      const top = y + (rowH - BH) / 2;
      let a = 0; [...r.bands, max].forEach((b, k) => { if (b > a) { o.rect(X(a), top, X(Math.min(b, max)) - X(a), BH, { fill: BANDS[k] }); a = b; } });
      o.rect(x0, top + BH / 2 - 3, (r.v / max) * BW, 6, { fill: T.strong, value: { k: 'w', v: r.v, total: max, W: BW }, role: 'bar' });
      o.rect(X(r.target) - 1, top - 3, 2, BH + 6, { fill: T.strong, value: { k: 'xc', v: r.target, lo: 0, hi: max, x0, x1: x0 + BW }, role: 'target' });
      o.text(r.name, keyW - 10, top + BH / 2 + fs * 0.36, fs, { anchor: 'end', weight: r.em ? 700 : 400, fill: T.ink, room: { x: 0, w: keyW - 8 } });
      o.text(`${fmtN(r.v)}${unit}`, W - 2, top + BH / 2 - 1, fs, { anchor: 'end', weight: 700, fill: T.ink, role: 'value' });
      o.text(`목표 ${fmtN(r.target)}`, W - 2, top + BH / 2 + ss * 1.1, ss, { anchor: 'end', fill: T.sub, role: 'value' });
      y += rowH;
    });
    for (let v = 0; v <= max + 1e-9; v += step) o.text(fmtN(v), X(v), y + ss, ss, { anchor: 'middle', fill: T.sub, role: 'tick' });
    return { w: W, h: y + ss + 4, ops: o.list };
  },

  // 히트맵: 줄×열 칸을 다섯 농도로(같은 간격 구간 — 범례에 경계값). 빈 칸은 흰 칸에 「–」. `값 표시`면 칸에 수를 적는다
  heatmap(doc, T, H, W) {
    const o = ops(H), ss = T.subSize, unit = doc.unit ?? '';
    const all = doc.items.flatMap((r) => r.vals).filter((v) => v != null), lo = Math.min(...all), hi = Math.max(...all);
    const keyW = Math.min(W * 0.3, Math.max(...doc.items.map((r) => H.textWidth(r.name, ss))) + 12), cw = (W - keyW) / doc.cols.length, ch = 24, top = ss + 8;
    doc.cols.forEach((c, j) => o.text(c, keyW + cw * j + cw / 2, ss, ss, { anchor: 'middle', weight: 700, fill: T.sub, role: 'head', room: { x: keyW + cw * j, w: cw } }));
    doc.items.forEach((r, i) => {
      const y = top + i * (ch + 2);
      o.text(r.name, keyW - 8, y + ch / 2 + ss * 0.36, ss, { anchor: 'end', fill: T.ink, room: { x: 0, w: keyW - 4 } });
      r.vals.forEach((v, j) => {
        const x = keyW + cw * j + 1, cx = x + (cw - 2) / 2, cy = y + ch / 2 + ss * 0.36;
        if (v == null) { o.rect(x, y, cw - 2, ch, { fill: '#ffffff', stroke: '#dddddd', sw: 0.6 }); o.text('–', cx, cy, ss, { anchor: 'middle', fill: T.sub }); return; }
        const fill = BINS[binOf(v, lo, hi)];
        o.rect(x, y, cw - 2, ch, { fill, value: { k: 'bin', v, lo, hi }, role: 'cell' });
        if (doc.values) o.text(fmtN(v), cx, cy, ss, { anchor: 'middle', fill: inkOn(fill) ?? T.ink, room: { x, w: cw - 2 } });
      });
    });
    let y = top + doc.items.length * (ch + 2) + 10 + ss;
    binLegend(o, H, T, lo, hi, unit, 0, y, W, 'row');
    return { w: W, h: Math.max(...o.list.filter((q) => q.t === 'text').map((q) => q.y)) + 4, ops: o.list };
  },

  // 양방향 막대(인구 피라미드형): 가운데 이름 줄을 축으로 왼쪽 열은 왼쪽으로, 오른쪽 열은 오른쪽으로. 두 쪽이 한 척도 — 길이가 값에 비례
  diverging(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, unit = doc.unit ?? '';
    const vals = doc.items.flatMap((r) => [r.a, r.b]), max = Math.max(...vals) || 1;
    const gw = Math.max(...doc.items.map((r) => H.textWidth(r.name, ss))) + 20, vw = Math.max(...vals.map((v) => H.textWidth(fmtN(v) + unit, ss))) + 8;
    const half = (W - gw) / 2, BW = half - vw, gL = half, gR = half + gw, rowH = 22, bh = 15, top = fs + 10, A = '#5e5e5e', B = '#ababab';
    o.rect(gL - 12, fs * 0.15, 10, 10, { fill: A }); o.text(doc.cols[0], gL - 17, fs * 0.9, fs, { anchor: 'end', weight: 700, fill: T.ink });
    o.rect(gR + 2, fs * 0.15, 10, 10, { fill: B }); o.text(doc.cols[1], gR + 17, fs * 0.9, fs, { weight: 700, fill: T.ink });
    doc.items.forEach((r, i) => {
      const y = top + i * rowH, wa = (r.a / max) * BW, wb = (r.b / max) * BW, cy = y + bh / 2 + ss * 0.36;
      o.rect(gL - wa, y, wa, bh, { fill: A, value: { k: 'w', v: r.a, total: max, W: BW }, role: 'bar' });
      o.rect(gR, y, wb, bh, { fill: B, value: { k: 'w', v: r.b, total: max, W: BW }, role: 'bar' });
      o.text(r.name, W / 2, cy, ss, { anchor: 'middle', fill: T.ink, room: { x: gL, w: gw } });
      o.text(fmtN(r.a) + unit, gL - wa - 5, cy, ss, { anchor: 'end', fill: T.sub, role: 'value' });
      o.text(fmtN(r.b) + unit, gR + wb + 5, cy, ss, { fill: T.sub, role: 'value' });
    });
    const bottom = top + (doc.items.length - 1) * rowH + bh;
    o.line(gL, top - 3, gL, bottom + 3, { stroke: T.line, sw: 0.8, role: 'grid' }); o.line(gR, top - 3, gR, bottom + 3, { stroke: T.line, sw: 0.8, role: 'grid' });
    return { w: W, h: bottom + 5, ops: o.list };
  },

  // 상자: 줄마다 사분위 상자(가운데 절반)·중앙값 굵은 금·수염(1.5 IQR 안 최솟값~최댓값)·벗어난 값 ○. 평균 하나로는 안 보이는 퍼짐을 보인다
  box(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, unit = doc.unit ?? '';
    const qtl = (s, p) => { const i = (s.length - 1) * p, a = Math.floor(i); return s[a] + (s[Math.min(a + 1, s.length - 1)] - s[a]) * (i - a); };
    const st = doc.items.map((r) => {
      const s = [...r.vals].sort((a, b) => a - b), q1 = qtl(s, 0.25), md = qtl(s, 0.5), q3 = qtl(s, 0.75), lf = q1 - 1.5 * (q3 - q1), uf = q3 + 1.5 * (q3 - q1), inside = s.filter((v) => v >= lf && v <= uf);
      return { r, q1, md, q3, lo: inside[0], hi: inside.at(-1), out: s.filter((v) => v < lf || v > uf) };
    });
    const all = doc.items.flatMap((r) => r.vals), step = niceStep((Math.max(...all) - Math.min(...all)) / 5 || 1);
    const lo = Math.floor(Math.min(...all) / step) * step, hi = Math.max(lo + step, Math.ceil(Math.max(...all) / step) * step);
    const keyW = Math.min(W * 0.28, Math.max(...doc.items.map((r) => H.textWidth(r.name, fs))) + 14);
    const mw = Math.max(H.textWidth('중앙값', ss), ...st.map((b) => H.textWidth(fmtN(+b.md.toFixed(2)) + unit, fs))) + 12;
    const x0 = keyW + 6, x1 = W - mw - 24, X = (v) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0), rowH = 30, top = ss + 10;
    o.text('중앙값', W - 2, ss, ss, { anchor: 'end', fill: T.sub });
    const bottom = top + doc.items.length * rowH;
    for (let v = lo; v <= hi + 1e-9; v += step) { o.line(X(v), top - 4, X(v), bottom - 4, { stroke: '#ececec', sw: 0.6, role: 'grid' }); o.text(fmtN(+v.toFixed(6)), X(v), bottom + ss, ss, { anchor: 'middle', fill: T.sub, role: 'tick' }); }
    const val = (v) => ({ k: 'x', v, lo, hi, x0, x1 });
    st.forEach((b, i) => {
      const cy = top + i * rowH + rowH / 2 - 4;
      o.text(b.r.name, keyW - 4, cy + fs * 0.36, fs, { anchor: 'end', fill: T.ink, room: { x: 0, w: keyW - 2 } });
      o.line(X(b.lo), cy, X(b.q1), cy, { stroke: T.strong, sw: 1, role: 'whisker' }); o.line(X(b.q3), cy, X(b.hi), cy, { stroke: T.strong, sw: 1, role: 'whisker' });
      o.line(X(b.lo), cy - 5, X(b.lo), cy + 5, { stroke: T.strong, sw: 1, role: 'whisker' }); o.line(X(b.hi), cy - 5, X(b.hi), cy + 5, { stroke: T.strong, sw: 1, role: 'whisker' });
      o.rect(X(b.q1), cy - 8, X(b.q3) - X(b.q1), 16, { fill: '#d9d9d9', stroke: T.strong, sw: 1, value: { k: 'xr', a: b.q1, b: b.q3, lo, hi, x0, x1 }, role: 'box' });
      o.rect(X(b.md) - 1.2, cy - 8, 2.4, 16, { fill: T.strong, value: { k: 'xc', ...val(b.md) }, role: 'median' });
      for (const v of b.out) o.circle(X(v), cy, 2.8, { fill: '#ffffff', stroke: T.strong, sw: 1, value: val(v) });
      o.text(fmtN(+b.md.toFixed(2)) + unit, W - 2, cy + fs * 0.36, fs, { anchor: 'end', weight: 700, fill: T.ink, role: 'value' });
    });
    let y = bottom + ss + 6;
    y += o.lines(H.wrap('상자: 가운데 절반(1~3사분위) · 굵은 금: 중앙값 · 수염: 1.5 IQR 안의 끝값 · ○: 벗어난 값', ss * 0.92, W), 0, y + ss, ss * 0.92, ss * 1.3, { fill: T.sub, role: 'note' });
    return { w: W, h: y + 2, ops: o.list };
  },

  // 생키: 마디(짙은 세로 막대)의 높이와 띠의 굵기가 양에 비례. 거쳐 가는 마디는 들고 나는 양이 같다(parse 가 거절).
  // 첫 단 이름은 왼쪽, 끝 단 이름은 오른쪽, 가운데 단 이름은 마디 위에
  sankey(doc, T, H, W) {
    const o = ops(H), ss = T.subSize, unit = doc.unit ?? '';
    const L = Math.max(...doc.nodes.map((n) => n.level)) + 1, lab = (n) => `${n.name} ${fmtN(n.v)}${unit}`;
    const side = (l) => Math.max(...doc.nodes.filter((n) => n.level === l).map((n) => H.textWidth(lab(n), ss))) + 8;
    const NW = 10, x0 = side(0), x1 = W - side(L - 1) - NW, colX = (l) => x0 + (L === 1 ? 0 : ((x1 - x0) * l) / (L - 1));
    const cols = Array.from({ length: L }, (_, l) => doc.nodes.filter((n) => n.level === l)), gap = ss + 10, top = L > 2 ? ss + 6 : 2;
    const Ht = Math.min(320, Math.max(150, Math.max(...cols.map((c) => c.length)) * 44));
    const per = Math.min(...cols.map((c) => (Ht - gap * (c.length - 1)) / c.reduce((s, n) => s + n.v, 0)));
    const by = new Map(doc.nodes.map((n) => [n.name, n]));
    // 단마다 왼쪽에서 오른쪽으로: 마디 순서는 들어오는 띠가 보내는 마디의 어디서 나가는지(선언 순서로 쌓은 자리)의 가중 평균 — 띠가 앞 단 마디를 가로지르지 않게
    const attach = (f) => { const s = by.get(f.from); let off = 0; for (const g of doc.items) { if (g === f) break; if (g.from === f.from) off += g.v * per; } return s.y + off + (f.v * per) / 2; };
    cols.forEach((c, l) => {
      if (l) {
        const key = (n) => { const fs = doc.items.filter((f) => f.to === n.name); return fs.reduce((s, f) => s + attach(f) * f.v, 0) / fs.reduce((s, f) => s + f.v, 0); };
        const k = new Map(c.map((n) => [n, key(n)])); c.sort((a, b) => k.get(a) - k.get(b));
      }
      let y = top + (Ht - (c.reduce((s, n) => s + n.v, 0) * per + gap * (c.length - 1))) / 2;
      for (const n of c) { n.y = y; n.h = n.v * per; n.outY = y; n.inY = y; y += n.h + gap; }
    });
    // 띠의 자리: 나가는 띠는 받는 마디 높이 순, 들어오는 띠는 보내는 마디 높이 순으로 쌓아 꼬임을 줄인다
    const flows = doc.items.map((f) => ({ ...f, s: by.get(f.from), t: by.get(f.to) }));
    for (const f of [...flows].sort((a, b) => a.s.y - b.s.y || a.t.y - b.t.y)) { f.sy = f.s.outY; f.s.outY += f.v * per; }
    for (const f of [...flows].sort((a, b) => a.t.y - b.t.y || a.s.y - b.s.y)) { f.ty = f.t.inY; f.t.inY += f.v * per; }
    for (const f of flows) {
      const xa = colX(f.s.level) + NW, xb = colX(f.t.level), mx = (xa + xb) / 2, h = f.v * per;
      o.path(`M${f2(xa)},${f2(f.sy)} C${f2(mx)},${f2(f.sy)} ${f2(mx)},${f2(f.ty)} ${f2(xb)},${f2(f.ty)} L${f2(xb)},${f2(f.ty + h)} C${f2(mx)},${f2(f.ty + h)} ${f2(mx)},${f2(f.sy + h)} ${f2(xa)},${f2(f.sy + h)} Z`, { fill: 'rgba(0,0,0,0.15)', role: 'flow' });
    }
    for (const n of doc.nodes) {
      const x = colX(n.level);
      o.rect(x, n.y, NW, Math.max(1, n.h), { fill: T.strong, value: { k: 'h', v: n.v, per }, role: 'node' });
      if (n.level === 0) o.text(lab(n), x - 6, n.y + n.h / 2 + ss * 0.36, ss, { anchor: 'end', fill: T.ink, weight: 700 });
      else if (n.level === L - 1) o.text(lab(n), x + NW + 6, n.y + n.h / 2 + ss * 0.36, ss, { fill: T.ink, weight: 700 });
      else o.text(lab(n), x + NW / 2, n.y - 5, ss, { anchor: 'middle', fill: T.ink, weight: 700 });
    }
    return { w: W, h: top + Ht + 4, ops: o.list };
  },

  // 일정(간트): 줄마다 시작~끝 막대, 위에 날짜 눈금(달·주) 또는 기산점부터 일수. 표지는 세로 점선과 아래 이름. 막대 양 끝이 날에 비례
  gantt(doc, T, H, W) {
    const o = ops(H), fs = T.size, ss = T.subSize, hot = doc.items.some((i) => i.em), dated = doc.clock === 'date';
    const all = [...doc.items.flatMap((i) => [i.a.t, i.b.t]), ...(doc.marks ?? []).map((m) => m.at.t)];
    const t0 = Math.min(...all), t1 = Math.max(Math.max(...all), t0 + 1), D = t1 - t0;
    const keyW = Math.min(W * 0.3, Math.max(...doc.items.map((i) => H.textWidth(i.name, fs))) + 14);
    const x0 = keyW, x1 = W - 10, X = (t) => x0 + ((t - t0) / (t1 - t0)) * (x1 - x0), ymd = (t) => { const d = new Date(t * 864e5); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };
    let ticks = [];
    if (dated && D > 50) {
      let [y, mo, d] = ymd(t0); if (d !== 1) { mo++; if (mo > 12) { mo = 1; y++; } }
      for (let t; (t = Date.UTC(y, mo - 1, 1) / 864e5) <= t1; mo = mo === 12 ? 1 : mo + 1, y += mo === 1 ? 1 : 0) ticks.push({ t, y, mo });
      const room = (x1 - x0) / Math.max(1, ticks.length), stepM = [1, 2, 3, 6, 12].find((s) => room * s >= 46) ?? 12;
      ticks = ticks.filter((k) => (k.mo - 1) % stepM === 0).map((k, i) => ({ t: k.t, s: i === 0 || k.mo === 1 ? `${k.y}. ${k.mo}.` : `${k.mo}월` }));
    } else if (dated) {
      const step = D <= 8 ? 1 : D <= 16 ? 2 : 7;
      for (let t = t0; t <= t1 + 1e-9; t += step) { const [, mo, d] = ymd(t); ticks.push({ t, s: `${mo}. ${d}.` }); }
    } else {
      const step = niceStep(D / 5);
      for (let t = 0; t <= t1 + 1e-9; t += step) if (t >= t0 - 1e-9) ticks.push({ t, s: t === 0 ? '기산' : `+${fmtN(t)}일` });
    }
    const rowH = 24, bh = 12, top = ss + 10, bottom = top + doc.items.length * rowH;
    for (const k of ticks) { o.line(X(k.t), top - 4, X(k.t), bottom, { stroke: '#e6e6e6', sw: 0.6, role: 'grid' }); o.text(k.s, X(k.t), ss, ss, { anchor: X(k.t) - H.textWidth(k.s, ss) / 2 < 0 ? 'start' : X(k.t) + H.textWidth(k.s, ss) / 2 > W ? 'end' : 'middle', fill: T.sub, role: 'tick' }); }
    o.line(x0, top - 4, x1, top - 4, { stroke: T.line, sw: 0.9, role: 'grid' });
    doc.items.forEach((it, i) => {
      const y = top + i * rowH, cy = y + rowH / 2;
      o.text(it.name, keyW - 10, cy + fs * 0.36, fs, { anchor: 'end', weight: it.em ? 700 : 400, fill: T.ink, room: { x: 0, w: keyW - 8 } });
      const fill = it.em || !hot ? (it.em ? T.strong : '#6f6f6f') : '#c4c4c4';
      if (it.b.t === it.a.t) o.path(`M${f2(X(it.a.t))},${f2(cy - 6)} l6,6 l-6,6 l-6,-6 Z`, { fill, role: 'milestone' });
      else o.rect(X(it.a.t), cy - bh / 2, X(it.b.t) - X(it.a.t), bh, { fill, rx: 2, value: { k: 'xr', a: it.a.t, b: it.b.t, lo: t0, hi: t1, x0, x1 }, role: 'bar' });
      o.line(0, y + rowH, W, y + rowH, { stroke: '#f0f0f0', sw: 0.6, role: 'grid' });
    });
    let h = bottom; const placed = [];
    for (const m of doc.marks ?? []) {
      const x = X(m.at.t), w = H.textWidth(m.name, ss) + 8, a = Math.max(0, Math.min(W - w, x - w / 2));
      let row = 0; while (placed.some((p) => p.row === row && a < p.b && a + w > p.a)) row++;
      placed.push({ row, a, b: a + w });
      const ly = bottom + 6 + ss + row * ss * 1.4;
      o.line(x, top - 4, x, ly - ss, { stroke: T.strong, sw: 0.9, dash: '3 2', role: 'grid' });
      o.text(m.name, a + 4, ly, ss, { weight: 700, fill: T.ink, role: 'mark' });
      h = Math.max(h, ly + 4);
    }
    return { w: W, h: h + 2, ops: o.list };
  },

  // 타일 지도: 17개 시도를 같은 크기 칸에(면적 왜곡 없이 서울·세종도 보인다). 칸 농도는 다섯 구간, 칸에 이름과 값. 적지 않은 시도는 흰 칸
  tilemap(doc, T, H, W) {
    const o = ops(H), ss = T.subSize, unit = doc.unit ?? '', vals = doc.items.map((i) => i.v), lo = Math.min(...vals), hi = Math.max(...vals);
    const cell = Math.max(40, Math.min(58, Math.floor((Math.min(W - 150, 300) - 12) / 4))), gap = 4, mapW = 4 * cell + 3 * gap, by = new Map(doc.items.map((i) => [i.name, i]));
    for (const [name, [c, r]] of Object.entries(KR_TILES)) {
      const x = c * (cell + gap), y = r * (cell + gap), it = by.get(name), cx = x + cell / 2;
      if (!it) { o.rect(x, y, cell, cell, { fill: '#ffffff', stroke: '#d6d6d6', sw: 0.8, rx: 2 }); o.text(name, cx, y + cell / 2 + ss * 0.36, ss, { anchor: 'middle', fill: '#808080' }); continue; }
      const fill = BINS[binOf(it.v, lo, hi)], ink = inkOn(fill) ?? T.ink;
      o.rect(x, y, cell, cell, { fill, rx: 2, ...(fill === BINS[0] ? { stroke: '#d6d6d6', sw: 0.8 } : {}), value: { k: 'bin', v: it.v, lo, hi }, role: 'cell' });
      o.text(name, cx, y + cell / 2 - 2, ss, { anchor: 'middle', weight: 700, fill: ink, room: { x, w: cell } });
      o.text(fmtN(it.v), cx, y + cell / 2 + ss + 1, ss, { anchor: 'middle', fill: ink, room: { x, w: cell } });
    }
    const sideways = W - mapW >= 140, mapH = 6 * (cell + gap) - gap;
    binLegend(o, H, T, lo, hi, unit, sideways ? mapW + 20 : 0, sideways ? ss : mapH + 10 + ss, W, sideways ? 'col' : 'row');
    const lastY = Math.max(...o.list.filter((q) => q.t === 'text').map((q) => q.y));
    return { w: W, h: Math.max(mapH, lastY + 4), ops: o.list };
  },

  // 격자(스몰 멀티플): 대상마다 작은 그림 하나, 모든 칸이 같은 가로·세로 척도. 꺾은선이면 다른 대상의 선을 옅게 깔아 제 자리를 보인다
  grid(doc, T, H, W) {
    const o = ops(H), ss = T.subSize, unit = doc.unit ?? '', n = doc.items.length, bars = doc.shape === '막대', hot = doc.items.some((i) => i.em), m = doc.items[0].vals.length;
    const per = Math.min(W < 420 ? 3 : 4, n <= 4 ? n : n <= 6 || n === 9 ? 3 : 4);
    const all = doc.items.flatMap((r) => r.vals);
    let lo = bars ? Math.min(0, ...all) : Math.min(...all), hi = Math.max(...all);
    const st = niceStep((hi - lo) / 3 || 1); lo = Math.floor(lo / st) * st; hi = Math.max(lo + st, Math.ceil(hi / st) * st);
    const gx = 16, cw = (W - gx * (per - 1)) / per, ph = 54, cellH = ss * 1.6 + ph + (doc.span ? ss * 1.5 : 4);
    doc.items.forEach((r, i) => {
      const x = (i % per) * (cw + gx), y = Math.floor(i / per) * (cellH + 14), py = y + ss * 1.6;
      const Y = (v) => py + ((hi - v) / (hi - lo)) * ph, px = (k) => x + 3 + (bars ? ((k + 0.5) * (cw - 6)) / m : (k / (m - 1)) * (cw - 6));
      const ink = !hot || r.em ? T.strong : '#9a9a9a', last = `${fmtN(r.vals.at(-1))}${unit}`, lw = H.textWidth(last, ss);
      o.text(r.name, x, y + ss * 0.86, ss, { weight: 700, fill: !hot || r.em ? T.ink : T.sub, room: { x, w: cw - lw - 6 } });
      o.text(last, x + cw, y + ss * 0.86, ss, { anchor: 'end', weight: r.em ? 700 : 400, fill: T.ink, role: 'value' });
      o.line(x, Y(hi), x + cw, Y(hi), { stroke: '#ededed', sw: 0.6, role: 'grid' });
      o.line(x, Y(Math.max(lo, Math.min(0, hi))), x + cw, Y(Math.max(lo, Math.min(0, hi))), { stroke: T.line, sw: 0.8, role: 'grid' });
      if (bars) {
        const bw = ((cw - 6) / m) * 0.66, base = Math.max(lo, Math.min(0, hi));
        r.vals.forEach((v, k) => o.rect(px(k) - bw / 2, Y(Math.max(v, base)), bw, Math.abs(Y(v) - Y(base)), { fill: k === m - 1 ? ink : '#c8c8c8', value: { k: 'yr', a: Math.min(v, base), b: Math.max(v, base), lo, hi, y0: py, h: ph }, role: 'bar' }));
      } else {
        for (const q of doc.items) if (q !== r) q.vals.slice(1).forEach((v, k) => o.line(px(k), Y(q.vals[k]), px(k + 1), Y(v), { stroke: '#e6e6e6', sw: 1, role: 'context' }));
        r.vals.slice(1).forEach((v, k) => o.line(px(k), Y(r.vals[k]), px(k + 1), Y(v), { stroke: ink, sw: r.em ? 2 : 1.5, role: 'series' }));
        r.vals.forEach((v, k) => o.circle(px(k), Y(v), k === m - 1 ? 2.6 : 1.3, { fill: ink, stroke: ink, sw: 0.6, value: { k: 'y', v, lo, hi, y0: py, h: ph } }));
      }
      if (doc.span) { o.text(doc.span[0], x, py + ph + ss * 1.25, ss * 0.88, { fill: T.sub, role: 'tick' }); if (doc.span[1]) o.text(doc.span[1], x + cw, py + ph + ss * 1.25, ss * 0.88, { anchor: 'end', fill: T.sub, role: 'tick' }); }
    });
    const rows = Math.ceil(n / per), y = rows * (cellH + 14) - 14 + 6 + ss;
    o.text(`모든 그림이 같은 세로 척도 ${fmtN(lo)}~${fmtN(hi)}${unit}`, 0, y, ss * 0.92, { fill: T.sub, role: 'note' });
    return { w: W, h: y + 4, ops: o.list };
  },
};
// 다섯 농도 범례: 같은 간격 구간의 경계값. row = 가로로 흘려 넘치면 다음 줄, col = 세로 목록
function binLegend(o, H, T, lo, hi, unit, x0, y0, W, dir) {
  const ss = T.subSize, fmtE = (v) => fmtN(hi - lo >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
  const items = hi === lo ? [[BINS[2], fmtE(lo)]] : BINS.map((b, k) => [b, `${fmtE(lo + ((hi - lo) * k) / 5)}~${fmtE(lo + ((hi - lo) * (k + 1)) / 5)}`]);
  let x = x0, y = y0;
  if (unit) { o.text(`단위 ${unit}`, x, y, ss, { fill: T.sub }); if (dir === 'row') x += H.textWidth(`단위 ${unit}`, ss) + 14; else y += ss * 1.6; }
  for (const [b, s] of items) {
    const w = 18 + H.textWidth(s, ss) + 14;
    if (dir === 'row' && x + w > x0 + W && x > x0) { x = x0; y += ss * 1.6; }
    o.rect(x, y - ss * 0.8, 13, 10, { fill: b, ...(b === BINS[0] ? { stroke: '#d0d0d0', sw: 0.6 } : {}) });
    o.text(s, x + 18, y, ss, { fill: T.sub });
    if (dir === 'row') x += w; else y += ss * 1.6;
  }
}
function niceStep(raw) { const p = 10 ** Math.floor(Math.log10(raw || 1)), m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }
const fmtN = (v) => (Math.abs(v) >= 1000 ? v.toLocaleString('en-US') : String(+v.toFixed(2)));

export function layoutInfo(doc, T, H) {
  const W = Math.round(T.maxWidth || 640) - 2, ss = T.subSize;
  let list = [], y = 1, sub = [], hidden = 0;
  if (doc.kind !== 'info') {
    const b = LAYOUT[doc.kind](doc, T, H, W);
    list = shift(b.ops, 1, 1); y = 1 + b.h; hidden = b.hidden ?? 0;
  } else {
    // 판: 제목(굵게) · 부제(회색) · 굵은 금 · 부품마다 소제목과 가는 금 · 출처
    const o = ops(H);
    if (doc.title) { y += o.lines(H.wrap(doc.title, 17, W), 1, y + 17 * 0.86, 17, 17 * 1.35, { weight: 700, fill: T.ink, role: 'title' }); }
    if (doc.subtitle) { y += 2 + o.lines(H.wrap(doc.subtitle, T.size, W), 1, y + 2 + T.size * 0.86, T.size, T.size * 1.4, { fill: T.sub, role: 'subtitle' }); }
    if (doc.title || doc.subtitle) { y += 8; o.line(1, y, W + 1, y, { stroke: T.strong, sw: 1.6, role: 'grid' }); y += 14; }
    list = [...o.list];
    doc.blocks.forEach((blk, i) => {
      const g = ops(H);
      if (i) { g.line(1, y, W + 1, y, { stroke: T.lineWeak, sw: 0.6, role: 'grid' }); y += 14; }
      if (blk.caption) { g.text(blk.caption, 1, y + ss * 0.86, ss, { weight: 700, fill: T.ink, role: 'caption' }); y += ss * 1.5 + 4; }
      list.push(...g.list);
      const kind = INFO_FORM_OF(blk.form);
      if (kind) {
        const d = parseInfo(blk.lines, kind), b = LAYOUT[kind](d, T, H, W);
        list.push(...shift(b.ops, 1, y)); y += b.h + 14; hidden += b.hidden ?? 0;
      } else {
        // 공방의 다른 도해(막대·꺾은선·흐름 …)는 같은 엔진으로 그려 그대로 끼운다
        const src = `도해 ${blk.form}\n${blk.lines.join('\n')}`, opt = { maxWidth: W, maxHeight: T.maxHeight, theme: doc.theme ?? undefined };
        const svg = H.sub.renderSVG(src, opt), c = H.sub.check(src, opt);
        const m = /width="([\d.]+)" height="([\d.]+)"/.exec(svg), sw = Number(m[1]), sh = Number(m[2]), k = Math.min(1, W / sw);
        sub.push({ svg, x: 1, y, w: sw * k, h: sh * k, check: c, form: blk.form });
        y += sh * k + 14;
      }
    });
    y -= 14;
  }
  if (doc.takeaway) {   // 요지 카드: 「그래서 무엇을 읽어야 하나」 한두 문장. 왼쪽 굵은 금 + 옅은 면, 그림 아래·출처 위
    const o = ops(H), lh = T.size * 1.45, tl = H.wrap(doc.takeaway, T.size, W - 30), h = tl.length * lh + 16;
    y += 12;
    o.rect(1, y, W, h, { fill: '#f3f3f3' }); o.rect(1, y, 4, h, { fill: T.strong });
    o.lines(tl, 17, y + 8 + T.size * 0.92, T.size, lh, { weight: 700, fill: T.ink, role: 'takeaway', room: { x: 15, w: W - 20 } });
    list.push(...o.list); y += h;
  }
  if (doc.notes.length) {
    const o = ops(H); y += 10;
    for (const n of doc.notes) y += o.lines(H.wrap(n, ss, W), 1, y + ss * 0.86, ss, ss * 1.35, { fill: T.sub, role: 'note' });
    list.push(...o.list);
  }
  return { doc, T, pro: 'info', W: W + 2, H: Math.ceil(y + 2), ops: list, sub, hidden, boxes: new Map(), edges: [], clusters: [], X: [], Y: [], colW: [], rowH: [] };
}
function INFO_FORM_OF(name) {
  const map = { 단계: 'steps', 단계도: 'steps', 절차표: 'steps', 숫자: 'stats', 핵심숫자: 'stats', 비율: 'share', 구성비: 'share', 단위: 'units', 단위도표: 'units', 척도: 'scale', 스펙트럼: 'scale', 대조: 'compare', 신구대조: 'compare', 대조표: 'compare', 전후: 'dumbbell', 덤벨: 'dumbbell', 폭포: 'waterfall', 전환: 'conversion', 전환깔때기: 'conversion', 트리맵: 'treemap', 파레토: 'pareto', 순위: 'bump', 범프: 'bump', 추세표: 'sparkline', 스파크라인: 'sparkline',
    레이더: 'radar', 방사형: 'radar', 불릿: 'bullet', 목표대비: 'bullet', 히트맵: 'heatmap', 열지도: 'heatmap', 양방향: 'diverging', 인구피라미드: 'diverging',
    상자: 'box', 상자수염: 'box', 생키: 'sankey', 흐름량: 'sankey', 일정: 'gantt', 간트: 'gantt', 타일지도: 'tilemap', 격자: 'grid', 스몰멀티플: 'grid' };
  return map[name] ?? (INFO_KINDS.includes(name) && name !== 'info' ? name : null);
}

// ── 그림 ─────────────────────────────────────────────
export function renderInfo(L, H) {
  const { esc, r1 } = H, T = L.T;
  let s = '';
  for (const o of L.ops) {
    if (o.t === 'rect') s += `<rect x="${r1(o.x)}" y="${r1(o.y)}" width="${r1(Math.max(0, o.w))}" height="${r1(o.h)}"${o.rx ? ` rx="${o.rx}"` : ''} fill="${o.fill ?? 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"` : ''}/>`;
    else if (o.t === 'line') s += `<line x1="${r1(o.x1)}" y1="${r1(o.y1)}" x2="${r1(o.x2)}" y2="${r1(o.y2)}" stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
    else if (o.t === 'circle') s += `<circle cx="${r1(o.cx)}" cy="${r1(o.cy)}" r="${o.r}" fill="${o.fill}" stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"/>`;
    else if (o.t === 'path') s += `<path d="${o.d}" transform="translate(${r1(o.tx ?? 0)},${r1(o.ty ?? 0)})" fill="${o.fill}" fill-rule="evenodd"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
    else s += `<text x="${r1(o.x)}" y="${r1(o.y)}" font-size="${o.size}"${o.weight !== 400 ? ` font-weight="${o.weight}"` : ''} fill="${o.fill ?? T.ink}"${o.anchor !== 'start' ? ` text-anchor="${o.anchor}"` : ''}>${esc(o.s)}</text>`;
  }
  for (const b of L.sub) s += b.svg.replace(/^<svg xmlns="[^"]+" width="[\d.]+" height="[\d.]+"/, `<svg x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(b.h)}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L.W}" height="${L.H}" viewBox="0 0 ${L.W} ${L.H}" font-family="${esc(T.font)}">${s}</svg>`;
}

// draw.io: 면·선·원·글자를 낱낱이 편집할 수 있는 원생 도형으로. 판에 끼운 다른 도해만 SVG 그림 한 장으로 싣는다.
export function drawioInfo(L, H) {
  const { esc, r1 } = H, T = L.T;
  let cells = '<mxCell id="0"/><mxCell id="1" parent="0"/>', k = 0;
  const v = (style, x, y, w, h, value = '') => { cells += `<mxCell id="i${k++}" value="${esc(value)}" style="${style}" vertex="1" parent="1"><mxGeometry x="${r1(x)}" y="${r1(y)}" width="${r1(Math.max(1, w))}" height="${r1(Math.max(1, h))}" as="geometry"/></mxCell>`; };
  for (const o of L.ops) {
    if (o.t === 'rect') v(`rounded=${o.rx ? 1 : 0};fillColor=${o.fill ?? 'none'};strokeColor=${o.stroke ?? 'none'};`, o.x, o.y, o.w, o.h);
    else if (o.t === 'circle') v(`ellipse;fillColor=${o.fill};strokeColor=${o.stroke};strokeWidth=${o.sw ?? 1};`, o.cx - o.r, o.cy - o.r, o.r * 2, o.r * 2);
    else if (o.t === 'path') { const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${L.W}" height="${L.H}"><path d="${o.d}" transform="translate(${o.tx ?? 0},${o.ty ?? 0})" fill="${o.fill}" fill-rule="evenodd" stroke="${o.stroke ?? 'none'}" stroke-width="${o.sw ?? 1}"/></svg>`; v(`shape=image;image=data:image/svg+xml,${encodeURIComponent(svg)};`, 0, 0, L.W, L.H); }
    else if (o.t === 'line') cells += `<mxCell id="i${k++}" style="endArrow=none;strokeColor=${o.stroke};strokeWidth=${o.sw ?? 1};${o.dash ? 'dashed=1;' : ''}" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${r1(o.x1)}" y="${r1(o.y1)}" as="sourcePoint"/><mxPoint x="${r1(o.x2)}" y="${r1(o.y2)}" as="targetPoint"/></mxGeometry></mxCell>`;
    else v(`text;html=0;align=${o.anchor === 'middle' ? 'center' : o.anchor === 'end' ? 'right' : 'left'};verticalAlign=middle;fontFamily=NanumGothic;fontSize=${o.size};fontColor=${o.fill ?? T.ink};${o.weight === 700 ? 'fontStyle=1;' : ''}`, o.box.x - 2, o.box.y - 1, o.box.w + 4, o.box.h + 2, o.s);
  }
  for (const b of L.sub) v(`shape=image;image=data:image/svg+xml,${encodeURIComponent(b.svg)};aspect=fixed;`, b.x, b.y, b.w, b.h);
  return `<mxfile host="dohae"><diagram name="도해"><mxGraphModel dx="0" dy="0" grid="1" gridSize="8" page="0"><root>${cells}</root></mxGraphModel></diagram></mxfile>`;
}

// ── 검사 ─────────────────────────────────────────────
// 글자끼리 겹침 · 글자가 제 칸(room)을 넘음 · 캔버스 밖 · 비례 부품의 좌표를 값으로 되돌린 대조 · 판에 끼운 도해의 결함
export function checkInfo(L, H) {
  const { rectHit } = H;
  let labelOverlap = 0, textOverflow = 0, clipped = 0, dataMismatch = 0;
  const texts = L.ops.filter((o) => o.t === 'text');
  for (let i = 0; i < texts.length; i++) {
    const a = texts[i].box;
    if (a.x < -0.5 || a.y < -0.5 || a.x + a.w > L.W + 0.5 || a.y + a.h > L.H + 0.5) clipped++;
    if (texts[i].room && (a.x < texts[i].room.x - 0.5 || a.x + a.w > texts[i].room.x + texts[i].room.w + 0.5)) textOverflow++;
    for (let j = i + 1; j < texts.length; j++) if (rectHit(a, texts[j].box, -0.5)) labelOverlap++;
  }
  // 비례 부품: 그림 좌표를 값으로 되돌려 원자료와 대조한다(값 축 범위의 0.5%, 면적은 1.5% — 흰 경계선 몫)
  for (const o of L.ops) if (o.value) {
    const V = o.value, { dx = 0, dy = 0 } = V, tol = (V.hi - V.lo) * 0.005;
    if (V.k === 'w') { if (Math.abs(o.w - (V.v / V.total) * V.W) > 0.5) dataMismatch++; }
    else if (V.k === 'x') { const back = V.lo + ((o.cx - dx - V.x0) / (V.x1 - V.x0)) * (V.hi - V.lo); if (Math.abs(back - V.v) > tol) dataMismatch++; }
    else if (V.k === 'y') { const back = V.hi - ((o.cy - dy - V.y0) / V.h) * (V.hi - V.lo); if (V.hi !== V.lo && Math.abs(back - V.v) > tol) dataMismatch++; }
    else if (V.k === 'yr') {
      const top = V.hi - ((o.y - dy - V.y0) / V.h) * (V.hi - V.lo), bot = V.hi - ((o.y + o.h - dy - V.y0) / V.h) * (V.hi - V.lo);
      if (Math.abs(top - V.b) > tol || (o.h > 1.01 && Math.abs(bot - V.a) > tol)) dataMismatch++;
    }
    else if (V.k === 'xr') {   // 가로 구간(상자·일정 막대): 왼쪽 끝과 오른쪽 끝을 값으로 되돌린다
      const back = (x) => V.lo + ((x - dx - V.x0) / (V.x1 - V.x0)) * (V.hi - V.lo);
      if (Math.abs(back(o.x) - V.a) > tol || Math.abs(back(o.x + o.w) - V.b) > tol) dataMismatch++;
    }
    else if (V.k === 'xc') { const back = V.lo + ((o.x + o.w / 2 - dx - V.x0) / (V.x1 - V.x0)) * (V.hi - V.lo); if (Math.abs(back - V.v) > tol) dataMismatch++; }
    else if (V.k === 'r') { const back = (Math.hypot(o.cx - dx - V.cx, o.cy - dy - V.cy) / V.R) * V.max; if (Math.abs(back - V.v) > V.max * 0.005) dataMismatch++; }
    else if (V.k === 'h') { if (o.h > 1 && Math.abs(o.h - V.v * V.per) > 0.5) dataMismatch++; }
    else if (V.k === 'bin') { if (o.fill !== BINS[binOf(V.v, V.lo, V.hi)]) dataMismatch++; }
    else if (V.k === 'area') { if (Math.abs(o.w * o.h - (V.v / V.total) * V.area) > V.area * 0.015) dataMismatch++; }
    else if (V.k === 'angle') { if (Math.abs(V.span - (V.v / V.total) * Math.PI * 2) > 1e-6) dataMismatch++; }
  }
  // 글자 대비: 글자 아래(먼저 그린 면 가운데 맨 위)의 밝기와 글자색 밝기가 0.4 넘게 달라야 한다 — 짙은 면의 검은 글자를 잡는다
  // 선이 글자를 지남: 내용 선(누적선·기울기선·구간 괄호 …)이 글자 상자를 지나면 글자가 끊겨 읽힌다. 눈금·잇는 선·취소선은 뺀다
  let lowContrast = 0, lineThroughText = 0;
  L.ops.forEach((o, i) => {
    if (o.t !== 'text') return;
    const c = { x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 };
    let bg = L.T.bg ?? '#ffffff';
    for (let j = 0; j < i; j++) {
      const s = L.ops[j];
      if (s.t === 'rect' && s.fill && s.fill !== 'none' && c.x >= s.x && c.x <= s.x + s.w && c.y >= s.y && c.y <= s.y + s.h) bg = s.fill;
      if (s.t === 'circle' && Math.hypot(c.x - s.cx, c.y - s.cy) <= s.r) bg = s.fill;
    }
    if (Math.abs(lum(o.fill ?? L.T.ink) - lum(bg)) < 0.4) lowContrast++;
    for (const s of L.ops) if (s.t === 'line' && !['grid', 'strike', 'connector', 'leader'].includes(s.role)) {
      const b = o.box, inset = 1, steps = 24;
      for (let k = 0; k <= steps; k++) { const x = s.x1 + ((s.x2 - s.x1) * k) / steps, y = s.y1 + ((s.y2 - s.y1) * k) / steps; if (x > b.x + inset && x < b.x + b.w - inset && y > b.y + inset && y < b.y + b.h - inset) { lineThroughText++; break; } }
    }
  });
  const subDefects = L.sub.reduce((s, b) => s + (b.check.defects || 0), 0), hiddenLabels = L.hidden ?? 0;
  return { nodes: texts.length, labelOverlap, textOverflow, clipped, dataMismatch, subDefects, hiddenLabels, lowContrast, lineThroughText,
    defects: labelOverlap + textOverflow + clipped + dataMismatch + subDefects + hiddenLabels + lowContrast + lineThroughText };
}

export function geometryInfo(L) {
  // nodes: 공통 기하 계약(편집기·검사 도구가 읽는 상자) — 인포그래픽에서는 글자 덩어리가 그 상자다
  return { drawioMode: L.sub.length ? 'mixed' : 'native', nodes: L.ops.filter((o) => o.t === 'text').map((o, i) => ({ id: `t${i}`, text: o.s, row: 0, col: i, ...o.box })), texts: L.ops.filter((o) => o.t === 'text').map((o) => ({ text: o.s, role: o.role, ...o.box })),
    shapes: L.ops.filter((o) => o.t !== 'text').map(({ box, ...o }) => o), embedded: L.sub.map(({ x, y, w, h, form }) => ({ form, x, y, w, h })) };
}
