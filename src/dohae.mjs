// 도해(dohae) — 법원 발간물 판형에 맞춘 도표 언어와 격자 배치 엔진.
//
// mermaid 의 자동배치는 상자 폭이 제각각이고 화살표가 사선·곡선으로 흘러, 실무서의 도표처럼
// "열이 맞고, 같은 열은 같은 폭이고, 화살표는 직각이고, 기한은 화살표 옆에 붙는" 질서가 안 나온다.
// 이 엔진은 노드를 격자(행=단계, 열=주체)에 놓고 직각으로 잇는다. 브라우저·Node 어디서나 돈다(의존성 없음).
//
//   parse(src)            → 문서 모형 { kind, dir, lanes, nodes, edges, groups, theme }
//   layout(doc, theme)    → 좌표가 붙은 배치(노드 사각형·연결선 경로·라벨 자리)
//   renderSVG(src, opt)   → SVG 문자열        toDrawio(src, opt) → draw.io(mxGraph) XML — 사람이 이어서 고친다
//   check(src, opt)       → 상자 관통·선 겹침·교차·라벨 겹침 수(결정론 검사)
//
// 문법 요지(전문은 README.md):
//   도해 아래|오른쪽|시간선     첫 줄. mermaid 의 `flowchart TB/LR` 도 받는다.
//   테마 책|발표
//   열 경찰 사법경찰관           열(레인) 선언 — 노드에 @경찰 로 배정
//   A[본문 | 근거]              단계   B{판단}   C([종결])   D[[기관·머리]]   뒤에 ! 를 붙이면 강조
//   A --> B : 라벨               실선   -.-> 점선(직권·선택)   ==> 굵은 주경로   ~~~ 보이지 않는 정렬선
//   라벨이 "7일", "3개월 이내"처럼 기한이면 기한 칩으로 그린다.
//   묶음 ID 제목 … 끝            하위 도표로 묶기(mermaid subgraph/end, 안쪽 direction 도 받는다)
//
// 배치 원칙(사용자 지적에서 굳힌 것):
//   · 라벨은 상자·다른 라벨을 덮지 않는다 — 자리가 없으면 간격을 넓혀 다시 배치한다(줄여서 덮지 않는다).
//   · 선은 다른 선과 겹쳐 달리지 않는다 — 경로 비용에 겹침·교차 벌점, 한 상자로 들어오는 선은 꽂힘점을 벌린다.
//   · 책 테마는 무채색 무광. 본문 9.4pt, 근거·라벨은 표와 같은 8.4pt.

import { parseChart, layoutChart, renderChart, checkChart, geometryChart } from './chart.mjs';
import { parseMap, layoutMap, renderMap, checkMap, geometryMap } from './map.mjs';
import { parseUml, layoutUml, renderUml, checkUml, geometryUml } from './uml.mjs';
import { addNestLine, finishNest, layoutNest, renderNest, drawioNest, checkNest, geometryNest } from './nest.mjs';
import { adviseDoc } from './advise.mjs';
import { INFO_KINDS, parseInfo, layoutInfo, renderInfo, drawioInfo, checkInfo, geometryInfo } from './info.mjs';
import { EDITORIAL_BOOK_THEME } from './editorial.mjs';

// ───────────────────────── 테마 ─────────────────────────
const SANS = "'NanumGothic','Nanum Gothic','Malgun Gothic',sans-serif";
export const THEMES = {
  책: {
    font: SANS, bg: '#ffffff',
    // px 는 96dpi 기준: 12.5px = 9.4pt(본문), 11.2px = 8.4pt(표 글자와 같음)
    size: 12.5, subSize: 11.2, labelSize: 11.2, lineH: 1.4, padX: 11, padY: 8,
    colGap: 40, rowGap: 36, maxTextEm: 11, labelMaxEm: 10, radius: 2,
    // 판면: 재판실무편람 판형(194×263mm, 여백 23·19·25·24mm) 실측 — build-pdf.mjs 의 BODY_W·FIG_MAX_H 와 같은 값
    maxWidth: 574, maxHeight: 739, compactSize: 11.2, compactSub: 10,
    ink: '#1e1e1e', sub: '#555555', line: '#3a3a3a', lineWeak: '#8e8e8e', strong: '#1e1e1e',
    step: { fill: '#ffffff', stroke: '#5c5c5c', text: '#1e1e1e' },
    decision: { fill: '#efefef', stroke: '#5c5c5c', text: '#1e1e1e' },
    end: { fill: '#e2e2e2', stroke: '#5c5c5c', text: '#111111' },
    head: { fill: '#4a4a4a', stroke: '#4a4a4a', text: '#ffffff' },
    em: { fill: '#e5e5e5', stroke: '#2e2e2e', text: '#111111' },
    deadline: { fill: '#f1f1f1', stroke: '#6e6e6e', text: '#1e1e1e' },
    lane: { band: '#e8e8e8', text: '#111111', stripe: ['#ffffff', '#f6f6f6'], rule: '#1e1e1e' },
    group: { stroke: '#9c9c9c', text: '#333333', fill: '#fbfbfb' },
    strokeW: 0.8, lineW: 1, boldW: 1.9, laneFills: null,
    ...EDITORIAL_BOOK_THEME,
  },
  발표: {
    font: SANS, bg: '#ffffff',
    size: 14, subSize: 11.5, labelSize: 11.5, lineH: 1.38, padX: 16, padY: 12,
    colGap: 64, rowGap: 44, maxTextEm: 11, labelMaxEm: 10, maxWidth: 0, radius: 3,
    // 사용자 지정(2026-10-10): 모든 테마는 책과 같은 무광 무채색. 발표는 크기·여백만 키운다 — 색으로 꾸미지 않는다.
    ink: '#1e1e1e', sub: '#555555', line: '#3a3a3a', lineWeak: '#8e8e8e', strong: '#1e1e1e',
    step: { fill: '#ffffff', stroke: '#5c5c5c', text: '#1e1e1e' },
    decision: { fill: '#efefef', stroke: '#5c5c5c', text: '#1e1e1e' },
    end: { fill: '#e2e2e2', stroke: '#5c5c5c', text: '#111111' },
    head: { fill: '#4a4a4a', stroke: '#4a4a4a', text: '#ffffff' },
    em: { fill: '#e5e5e5', stroke: '#2e2e2e', text: '#111111' },
    deadline: { fill: '#f1f1f1', stroke: '#6e6e6e', text: '#1e1e1e' },
    lane: { band: '#e8e8e8', text: '#111111', stripe: ['#ffffff', '#f6f6f6'], rule: '#1e1e1e' },
    group: { stroke: '#9c9c9c', text: '#333333', fill: '#fbfbfb' },
    strokeW: 1, lineW: 1.3, boldW: 2.4, laneFills: null,
  },
};
// opt.maxHeight(px)·opt.maxTextEm — 판면 높이와 상자 줄바꿈 폭을 호출 쪽에서 바꾼다. 출판본은 좁은 상자의 세로 사슬이
// 쪽을 다 먹고 양옆이 비었다(〔그림 1-2-1〕, 2026-10-10 사용자 지적) — 상자를 넓혀 줄 수를 줄인 판과 견준다.
const themeOf = (doc, opt) => {
  const t = THEMES[opt.theme ?? doc.theme ?? '책'] ?? THEMES.책;
  const over = {};
  if (opt.maxWidth) over.maxWidth = opt.maxWidth;     // 공방: 책마다 판형이 달라 판면 폭을 호출 쪽이 준다(B5 본문 506px)
  if (opt.maxHeight) over.maxHeight = opt.maxHeight;
  if (opt.maxTextEm) over.maxTextEm = opt.maxTextEm;
  if (opt.foldMin) over.foldMin = opt.foldMin;   // 몇 단 이상인 사슬부터 2·3단으로 접어 볼지(기본 6)
  return Object.keys(over).length ? { ...t, ...over } : t;
};

// ───────────────────────── 글자 폭 ─────────────────────────
// 나눔고딕 기준 근사(em). 한글·한자·원문자는 전각, 영문·숫자는 반각 남짓. 과대평가 쪽으로 잡아 넘침을 막는다.
export function textWidth(s, size) {
  let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c >= 0xac00 && c <= 0xd7a3) w += 0.94;
    else if ((c >= 0x3130 && c <= 0x318f) || (c >= 0x4e00 && c <= 0x9fff) || (c >= 0x2460 && c <= 0x24ff) || (c >= 0x3200 && c <= 0x32ff)) w += 1.0;
    else if (ch === ' ') w += 0.3;
    else if (/[.,·:;'"!|()[\]{}]/.test(ch)) w += 0.34;
    else if (/[A-Z0-9]/.test(ch)) w += 0.62;
    else if (c < 0x80) w += 0.54;
    else w += 0.9;
  }
  return w * size;
}

// 띄어쓰기뿐 아니라 가운뎃점·쉼표 뒤에서도 끊는다 — 「영장 청구·보완수사요구·…」가 「영장」 한 낱말로 떨어지지 않게
export function wrap(line, size, maxW) {
  if (textWidth(line, size) <= maxW) return [line];
  const raw = line.match(/(?:[^ ·,]|,(?=\d))+[·,]?\s?|[·,]\s?|\s/g) ?? [line];   // 수 안의 쉼표(4,855)에서는 끊지 않는다
  // 끊으면 안 되는 자리: 「법 제257조」의 「법」처럼 한 글자 낱말은 뒤 낱말에, 「①⑤」 같은 원문자는 앞 낱말에 붙인다.
  // 띄어 쓴 가운뎃점·쉼표(「check · viz」)도 앞 낱말에 붙인다 — 줄 머리에 오거나 사라지지 않게
  const words = [];
  for (const w of raw) {
    // 「2분의 1」의 분자, 「4,855만 원」의 단위는 앞 낱말에 붙인다(수와 단위가 두 줄로 갈라지지 않게 — tools/lib/typo.mjs UNITS 와 같은 뜻)
    if (words.length && /[\d만억천]\s$/.test(words.at(-1)) && /^(?:원|달러|명|건|개|배|년|개월|주|일|시간|분)(?=[\s·,]|$)/.test(w)) { words[words.length - 1] += w; continue; }
    if (words.length && (/^[①-⓿㉑-㉟·,]/.test(w.trim()) || /(^|\()\S\s$/.test(words.at(-1)) || (/분의\s$/.test(words.at(-1)) && /^\d/.test(w)))) words[words.length - 1] += w;   // 「결정(법 제257조)」의 「(법」도
    else words.push(w);
  }
  const out = []; let cur = '';
  for (const wd of words) {
    const nx = cur + wd;
    if (cur.trim() && textWidth(nx.trim(), size) > maxW) { out.push(cur.trim()); cur = wd; } else cur = nx;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** wrap 과 같은 자리에서 끊되 줄 수는 그대로 두고 줄 길이를 고르게 한다(마지막 줄에 「고지」 한 낱말만 남지 않게) — 가장 짧은 폭을 찾는다. */
export function wrapBalanced(line, size, maxW) {
  const base = wrap(line, size, maxW);
  if (base.length < 2) return base;
  let lo = maxW * 0.4, hi = maxW, best = base;
  for (let k = 0; k < 14; k++) {
    const mid = (lo + hi) / 2, w = wrap(line, size, mid);
    if (w.length === base.length && w.every((l) => textWidth(l, size) <= Math.max(mid, maxW))) { best = w; hi = mid; } else lo = mid;
  }
  return best;
}

// ───────────────────────── 파서 ─────────────────────────
const SHAPES = [['[[', ']]', 'head'], ['([', '])', 'end'], ['((', '))', 'end'], ['[', ']', 'step'], ['{', '}', 'decision'], ['(', ')', 'step']];
const EDGE_RE = /^\s*(<-->|-\.->|==>|-->|---|~~~|->)\s*(?:\|([^|]*)\|)?\s*/;
const DEADLINE_RE = /\d+\s*(일|개월|월|년|시간|주)/;
const STYLE = { '<-->': 'both', '-.->': 'dash', '==>': 'bold', '---': 'plain', '~~~': 'invisible', '-->': 'solid', '->': 'solid' };
export const FORM_INFO = Object.freeze({
  bar: { label: '막대그래프', aliases: ['bar', '막대', '막대그래프'], family: 'chart', purpose: '범주별 수치 비교', limitations: '영 기준선을 포함합니다. 원자료 CSV와 단위를 확인합니다.', example: '도해 막대\n세로 건수 | 건\n자료\n범주,접수\n가,10\n나,20' },
  line: { label: '꺾은선그래프', aliases: ['line', '꺾은선', '꺾은선그래프'], family: 'chart', purpose: '수치 변화와 결측 구간', limitations: '결측 구간은 잇지 않습니다. 가로축 간격의 뜻을 확인합니다.', example: '도해 꺾은선\n세로 건수 | 건\n자료\n연도,접수\n2024,10\n2025,20' },
  scatter: { label: '산점도', aliases: ['scatter', '산점도'], family: 'chart', purpose: '두 수치 변수의 관계', limitations: '상관관계로 인과관계를 주장하지 않습니다.', example: '도해 산점도\n가로 시간 | 시\n세로 거리 | km\n자료\n이름,x,y\n가,1,2\n나,2,4' },
  map: { label: '지도', aliases: ['map', '지도'], family: 'geography', purpose: 'GeoJSON 경계와 위치', limitations: '좌표·투영·출처를 확인합니다. GIS 공간 분석은 제공하지 않습니다.', example: '도해 지도\n투영 mercator\n자료\n{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"name":"영역"},"geometry":{"type":"Polygon","coordinates":[[[126,36],[128,36],[128,38],[126,38],[126,36]]]}}]}' },
  class: { label: '클래스도', aliases: ['class', '클래스', '클래스도'], family: 'uml', purpose: '클래스와 속성·관계', limitations: '지원하는 UML 부분 문법만 사용합니다. 실행 의미 검증은 제공하지 않습니다.', example: 'classDiagram\nclass Book {\n+String title\n}\nclass Author\nAuthor --> Book : writes' },
  sequence: { label: '시퀀스도', aliases: ['sequence', '시퀀스', '시퀀스도'], family: 'uml', purpose: '참여자 간 메시지 순서', limitations: '메시지 순서는 실제 소요 시간에 비례하지 않습니다.', example: 'sequenceDiagram\nparticipant A as 요청자\nparticipant B as 담당자\nA->>B: 요청\nB-->>A: 응답' },
  flow: { label: '흐름', aliases: ['flow', '흐름'], family: 'process', purpose: '단계와 분기', limitations: '연결선은 인과관계의 증명이 아닙니다.', example: '도해 아래\nA[시작] --> B[마침]' },
  org: { label: '조직도', aliases: ['org', '조직도'], family: 'structure', purpose: '조직의 지휘 구조', limitations: '구조선의 복수 부모는 지원하지 않습니다.', example: '도해 조직도\nA[[본부]] --- B[팀]\nA --- C[지원]\nB -.-> C : 협조' },
  relation: { label: '관계도', aliases: ['relation', '관계도'], family: 'relationship', purpose: '주체 사이의 관계', limitations: '거리는 관계의 크기를 뜻하지 않습니다.', example: '도해 관계도\nA[사람] --- B[기관]\nB --- C[자료]\nC --- A' },
  matrix: { label: '행렬', aliases: ['matrix', '행렬'], family: 'comparison', purpose: '열과 단의 교차 비교', limitations: '셀 크기는 수량을 뜻하지 않습니다.', example: '도해 행렬\n열 A 조건\n단 B 대상\nC[설명] @A ^B' },
  hierarchy: { label: '층위', aliases: ['hierarchy', '층위'], family: 'structure', purpose: '상위에서 하위로 층위 구분', limitations: '층위는 수량 축이 아닙니다.', example: '도해 층위\n단 A 상위\n단 B 하위\nX[원칙] ^A\nY[적용] ^B' },
  timeline: { label: '시간선', aliases: ['timeline', '시간선'], family: 'sequence', purpose: '사건 순서와 기간 · 「축척 비례」면 날짜·기한 간격', limitations: '기본은 모식축이라 점 사이 거리가 실제 시간에 비례하지 않습니다. 「축척 비례」는 날짜(2024. 9. 20.)나 기산점부터의 거리(+7일)로 놓고, 절반을 넘는 공백 하나는 ≈로 줄여 그립니다.', example: '도해 시간선\n점 A 접수\n점 B 완료\n기간 A B 검토' },
  cycle: { label: '순환도', aliases: ['cycle', '순환도'], family: 'process', purpose: '다시 처음으로 이어지는 단계', limitations: '3~8개 단계의 단일 방향 순환만 지원합니다. 간격은 기간을 뜻하지 않습니다.', example: '도해 순환도\nA[관측] --> B[해석] --> C[수정] --> A' },
  pyramid: { label: '피라미드', aliases: ['pyramid', '피라미드'], family: 'structure', purpose: '위에서 아래로 넓어지는 개념 층위', limitations: '개념도입니다. 폭·면적·높이는 수량이나 비율을 뜻하지 않습니다. 단계는 위부터 선언합니다.', example: '도해 피라미드\n단계 A 원칙\n단계 B 운영\n단계 C 실천' },
  funnel: { label: '깔때기', aliases: ['funnel', '깔때기'], family: 'process', purpose: '범위가 좁아지는 선별 단계', limitations: '개념도입니다. 폭·면적은 수량·전환율을 뜻하지 않습니다. 수량·비율 입력은 지원하지 않습니다.', example: '도해 깔때기\n단계 A 후보\n단계 B 검토\n단계 C 선택' },
  venn: { label: '벤다이어그램', aliases: ['venn', '벤다이어그램', '벤'], family: 'set', purpose: '2~3개 집합의 공통·배타 영역', limitations: '영역 A&B는 A와 B에만 속하는 정확한 구성원 영역이며 나머지 집합은 제외합니다. 미기재 영역은 미지정입니다. 원 면적은 수량을 뜻하지 않습니다.', example: '도해 벤다이어그램\n집합 A 경험\n집합 B 자료\n영역 A 경험만\n영역 B 자료만\n영역 A&B 함께 확인' },
  quadrant: { label: '사분면', aliases: ['quadrant', '사분면'], family: 'comparison', purpose: '두 범주 축의 네 조합', limitations: '범주형 축입니다. 수치 좌표·거리·분포를 표현하지 않습니다. 네 「칸」을 모두 선언합니다. 축 이름은 「가로축 비용: 낮음 | 높음」처럼 앞에 붙입니다.', example: '도해 사분면\n가로축 낮음 | 높음\n세로축 적음 | 많음\n칸 좌상 탐색\n칸 우상 실행\n칸 좌하 대기\n칸 우하 점검' },
  mindmap: { label: '마인드맵', aliases: ['mindmap', '마인드맵'], family: 'structure', purpose: '한 중심에서 뻗어 나가는 생각', limitations: '중심 하나와 부모 하나의 연결된 나무만 지원합니다. 선은 방향 없는 연상 관계입니다.', example: '도해 마인드맵\n중심 A\nA[주제] --- B[자료]\nA --- C[질문]\nA --- D[사례]\nA --- E[실천]\nC --- F[조건]\nC --- G[한계]' },
  requirement: { label: '요건-효과도', aliases: ['requirement', '요건', '요건효과'], family: 'logic', purpose: '요건을 모두(또는 하나) 갖추면 생기는 효과와 요건이 빠졌을 때의 결과', limitations: '요건 2~8개와 효과 하나입니다. 「방식 모두」는 차례로 확인하는 연언, 「방식 하나」는 어느 하나로 족한 선언이며 결여 결과는 연언에서만, 달면 모든 요건에 답니다(빠진 요건이 있으면 결함 — 독자가 그 길을 메워야 한다). 같은 결과는 상자 하나로 모입니다. 요건의 순서가 심사 순서라는 뜻은 설명에서 밝힙니다.', example: '도해 요건\n효과 공격 허용 | 제57조\n요건 A 군사목표일 것 | 제52조 ②\n요건 B 예방조치를 다했을 것 | 제57조 ②\n요건 C 민간 피해가 과도하지 않을 것 | 제51조 ⑤\n결여 A 공격 금지\n결여 B 공격 금지\n결여 C 공격 중지·취소' },
  steps: { label: '단계도', aliases: ['steps', '단계', '단계도', '절차표'], family: 'infographic', purpose: '번호 붙은 몇 단계와 단계마다 할 일(가로 2~5단, 넘으면 세로)', limitations: '단계 2~8개입니다. 분기·되돌아감·주체가 있으면 흐름도입니다. 원 크기와 간격은 기간이 아닙니다. 끝의 ` !`로 한 단계만 짙게 강조합니다.', example: '도해 단계\n단계 진단 | 무엇이 반복되는지 적는다\n단계 위임 | 되풀이되는 일을 AI에게 넘긴다 !\n단계 검토 | 결과를 원문과 대조한다\n단계 정착 | 규칙으로 남긴다' },
  stats: { label: '핵심 숫자', aliases: ['stats', '숫자', '핵심숫자'], family: 'infographic', purpose: '본문이 기대는 숫자 1~6개를 크게', limitations: '숫자마다 무엇의 값인지 설명을 붙입니다. 숫자의 크기를 서로 비교하게 하려면 막대를 씁니다. 출처를 적습니다.', example: '도해 숫자\n숫자 48개국 | 조사한 나라\n숫자 4만 9,364명 | 설문에 답한 직장인\n숫자 38% | 매일 AI를 쓴다고 답한 비율\n출처 가상 자료' },
  share: { label: '구성비 막대', aliases: ['share', '비율', '구성비'], family: 'infographic', purpose: '전체를 이루는 비율(원그래프 대신 한 줄 막대)', limitations: '항목 2~6개입니다. 조각의 길이는 값에 비례합니다. 백분율 합이 100이 아니거나 항목 합이 전체보다 작으면 「나머지」로 밝힙니다. 음수는 받지 않습니다. `모양 도넛`(항목 5개까지, `가운데 1,240 | 전환(건)`)은 원 조각 각도가 값에 비례합니다. 항목 끝 `!` 하나만 짙게 하고 나머지는 옅게 합니다.', example: '도해 비율\n단위 %\n항목 매일 쓴다 38\n항목 가끔 쓴다 41\n항목 안 쓴다 21' },
  units: { label: '단위 도표', aliases: ['units', '단위', '단위도표'], family: 'infographic', purpose: '「열 명 중 셋」처럼 셀 수 있는 비율을 같은 크기의 단위로', limitations: '전체 2~200단위, 묶음(「칸」 줄) 1~4개입니다. 단위 하나는 같은 크기의 도형 하나입니다. 비율이 소수이거나 전체가 크면 구성비 막대를 씁니다.', example: '도해 단위\n문장 열 명 중 세 명이 매일 쓴다\n전체 10\n단위 명\n칸 매일 3\n칸 가끔 4' },
  scale: { label: '척도', aliases: ['scale', '척도', '스펙트럼'], family: 'infographic', purpose: '한 축 위에서 대상이 어디쯤인지(정도·강도·자율성)', limitations: '자리(0~100)는 설명을 위한 서열이며 측정값이 아닙니다. 측정값이면 산점도·막대를 씁니다. 띠의 농도는 축 방향만 뜻합니다.', example: '도해 척도\n축 사람이 다 한다 | AI가 다 한다\n점 자동완성 @12\n점 대화형 도우미 @38\n점 일을 맡기는 에이전트 @72 !\n점 무인 자동화 @94\n구간 50 85 사람이 승인하는 자리' },
  compare: { label: '대조표', aliases: ['compare', '대조', '신구대조', '대조표'], family: 'infographic', purpose: '개정 전후·제도 둘셋을 같은 기준으로 대조하고 바뀐 곳을 표시', limitations: '열 2~4개, 줄 1~14개입니다. 줄 끝의 ~ 바뀜 · + 신설 · - 삭제가 마지막 열(삭제는 앞 열에 취소선)에 표시됩니다. 표시는 원문 대조로 확인한 곳에만 답니다.', example: '도해 대조\n열 개정 전 | 개정 후\n줄 수사 개시 | 검사·사법경찰관 | 사법경찰관 ~\n줄 보완수사 | 검사가 직접 | 요구만 할 수 있다 ~\n줄 이의신청 기한 | 없음 | 통지받은 날부터 3개월 +\n줄 공소 제기 | 검사 | 검사' },
  dumbbell: { label: '전후 비교', aliases: ['dumbbell', '전후', '덤벨'], family: 'infographic', purpose: '범주마다 두 시점(전·후)의 값과 그 차이', limitations: '줄 1~12개, 값 축은 0을 포함하고 점 위치가 값에 비례합니다. `모양 기울기`는 두 시점을 양 끝 세로축에 두는 기울기 그래프입니다(높이가 값에 비례, 0 미포함). 시점이 셋 이상이면 꺾은선을 씁니다. 줄 끝 `!` 하나만 짙게 합니다.', example: '도해 전후\n열 2024 | 2025\n단위 건\n줄 서울 | 120 | 182\n줄 부산 | 64 | 71\n줄 대구 | 58 | 40\n출처 가상 자료' },
  waterfall: { label: '폭포 차트', aliases: ['waterfall', '폭포'], family: 'infographic', purpose: '시작 값이 어떤 증감을 거쳐 끝 값이 되는지(증감 요인 분해)', limitations: '증감 1~8개입니다. 「끝」에 값을 적으면 시작+증감과 대조해 다르면 거절합니다. 막대 길이는 값에 비례하고 값 축은 0을 포함합니다.', example: '도해 폭포\n단위 만원\n시작 9월 3200\n증감 신규 +1100\n증감 재구매 +450\n증감 할인 -380\n증감 환불 -270\n끝 10월 4100' },
  conversion: { label: '전환 깔때기', aliases: ['conversion', '전환', '전환깔때기'], family: 'infographic', purpose: '단계마다 남는 수와 전 단계 대비 비율(어디서 가장 많이 빠지나)', limitations: '단계 2~7개, 값은 줄어드는 순서여야 합니다. 막대 폭은 첫 단계 대비 값에 비례합니다. 가장 크게 빠지는 단계(또는 `!`)를 짙게 합니다. 개념 깔때기(도해 깔때기)와 다릅니다.', example: '도해 전환\n단위 명\n단계 방문 10000\n단계 상품 조회 6200\n단계 장바구니 1900\n단계 구매 760' },
  treemap: { label: '트리맵', aliases: ['treemap', '트리맵'], family: 'infographic', purpose: '묶음과 그 안의 항목이 전체에서 차지하는 비중(계층의 비율)', limitations: '「칸」 2~16개, 묶음 5개까지입니다. 사각형 면적은 값에 비례합니다. 이름을 못 싣는 작은 사각형은 결함이므로 「기타」로 합칩니다. 한 사각형만 `!`로 강조합니다.', example: '도해 트리맵\n묶음 러닝화\n칸 쿠셔닝 런 22 !\n칸 레이스 14\n칸 데일리 런 10\n묶음 아웃도어\n칸 트레일 14\n칸 등산화 10\n묶음 의류\n칸 재킷 11\n칸 티셔츠 7\n칸 양말 7\n칸 깔창 5' },
  pareto: { label: '파레토 차트', aliases: ['pareto', '파레토'], family: 'infographic', purpose: '소수 항목이 전체의 대부분을 차지하는지(상위 몇 개가 몇 %)', limitations: '항목 3~12개를 큰 순서로 다시 놓습니다. 막대는 전체 대비 %, 선은 누적 %이며 기준선(기본 80%)을 처음 넘는 데까지 짙게 합니다. 이름이 들어갈 자리가 모자라면 순번과 범례로 씁니다.', example: '도해 파레토\n항목 키워드 가 46\n항목 키워드 나 21\n항목 키워드 다 6\n항목 키워드 라 5\n항목 키워드 마 4\n항목 키워드 바 3' },
  bump: { label: '순위 변화', aliases: ['bump', '순위', '범프'], family: 'infographic', purpose: '여러 시점에서 순위가 어떻게 바뀌었나(범프 차트)', limitations: '시점 2~8개, 대상 2~10개입니다. 열마다 순위가 겹치지 않아야 합니다. 순위 간격은 값의 차이가 아닙니다. 한 대상만 `!`로 강조합니다.', example: '도해 순위\n열 2023 | 2024 | 2025\n줄 검색 | 1 | 1 | 2\n줄 영상 | 3 | 2 | 1 !\n줄 커뮤니티 | 2 | 3 | 3\n줄 메일 | 4 | 4 | 4' },
  sparkline: { label: '추세표', aliases: ['sparkline', '추세표', '스파크라인'], family: 'infographic', purpose: '여러 대상의 추이 모양과 최근 값을 표 한 장에(스파크라인)', limitations: '줄 1~12개, 줄마다 값 둘 이상입니다. 작은 선은 줄마다 제 척도라 모양만 비교합니다 — 값의 크기는 「최근」·「처음 대비」 열이 보여 줍니다.', example: '도해 추세표\n단위 건\n열 최근 7주\n줄 브랜드 | 120 126 131 135 140 143 147\n줄 일반 | 210 208 214 211 215 216 217\n줄 쇼핑 | 82 88 96 105 116 128 137 !\n줄 PMax | 140 136 131 129 125 121 118' },
  radar: { label: '레이더', aliases: ['radar', '레이더', '방사형'], family: 'infographic', purpose: '대상 한두 개의 여러 기준 점수 윤곽(강점과 약점의 모양)', limitations: '축 3~8개, 대상 1~3개입니다. 꼭짓점 거리는 값에 비례하지만 면적은 축 순서에 따라 달라지므로 면적으로 비교하지 않습니다. 축마다 같은 척도(0~최대)여야 합니다. 대상 하나면 축 이름 옆에 값을 적고, 둘셋이면 선 모양으로 가릅니다.', example: '도해 레이더\n축 속도 | 비용 | 정확도 | 보안 | 학습 부담\n최대 10\n대상 A안 | 8 5 7 9 4 !\n대상 B안 | 6 8 6 5 8' },
  bullet: { label: '불릿 차트', aliases: ['bullet', '불릿', '목표대비'], family: 'infographic', purpose: '지표마다 실적이 목표와 질적 구간(미흡·보통·양호)의 어디쯤인지', limitations: '줄 1~8개, 줄마다 「이름 | 실적 | 목표 | 구간 경계 1~3개」입니다. 모든 줄이 0부터 한 척도이므로 단위가 다른 지표는 따로 그립니다. 구간 농도는 짙을수록 낮음입니다.', example: '도해 불릿\n단위 %\n줄 처리율 | 82 | 90 | 60 80\n줄 재방문율 | 64 | 70 | 50 65\n줄 만족도 | 91 | 85 | 70 85 !' },
  heatmap: { label: '히트맵', aliases: ['heatmap', '히트맵', '열지도'], family: 'infographic', purpose: '두 범주(요일×시간, 항목×집단)가 만나는 자리의 크기 패턴', limitations: '열 2~12개, 줄 2~14개입니다. 농도는 최솟값~최댓값을 같은 간격 다섯 구간으로 나눈 것이며 범례에 경계값을 적습니다. 빈 값은 「-」로 적고 흰 셀로 그립니다. 정확한 값이 필요하면 「값 표시」를 씁니다.', example: '도해 히트맵\n단위 건\n열 월 | 화 | 수 | 목 | 금\n줄 오전 | 12 18 15 22 30\n줄 오후 | 25 28 31 27 41\n줄 저녁 | 8 9 - 11 19\n값 표시' },
  diverging: { label: '양방향 막대', aliases: ['diverging', '양방향', '인구피라미드'], family: 'infographic', purpose: '두 집단의 분포를 가운데 축 기준으로 마주 대어 비교(성별·연령대·찬반)', limitations: '줄 2~14개, 값은 0 이상입니다. 두 쪽이 한 척도라 막대 길이가 값에 비례합니다. 증감(음수)은 폭포나 막대로 그립니다.', example: '도해 양방향\n단위 %\n열 남 | 여\n줄 20대 | 41 | 38\n줄 30대 | 36 | 33\n줄 40대 | 28 | 31\n줄 50대 | 19 | 24' },
  box: { label: '상자 그림', aliases: ['box', '상자', '상자수염'], family: 'infographic', purpose: '집단마다 값의 퍼짐(중앙값·가운데 절반·벗어난 값) — 평균 하나로는 안 보이는 것', limitations: '줄 1~8개, 줄마다 원자료 값 다섯 개 이상입니다(요약값이 아니라 원자료). 사분위는 선형 보간, 수염은 1.5 IQR 안의 끝값입니다. 그림 아래에 읽는 법을 적습니다.', example: '도해 상자\n단위 일\n줄 서울 | 3 4 4 5 5 6 6 7 8 15\n줄 부산 | 4 5 6 6 7 7 8 9 10 11\n줄 대구 | 2 3 3 4 4 4 5 5 6 7' },
  sankey: { label: '생키 다이어그램', aliases: ['sankey', '생키', '흐름량'], family: 'infographic', purpose: '양이 어디서 와서 어디로 나뉘는지(예산 배분·이동 경로) — 띠 굵기가 양', limitations: '흐름 2~16개, 마디 14개까지, 한 방향만(고리 거절)입니다. 거쳐 가는 마디는 들어온 양과 나간 양이 같아야 하며 다르면 거절합니다 — 빠지는 양은 흐름으로 밝힙니다. 마디 높이와 띠 굵기는 양에 비례합니다.', example: '도해 생키\n단위 억원\n흐름 예산 > 인건비 420\n흐름 예산 > 운영비 260\n흐름 예산 > 사업비 320\n흐름 사업비 > 연구 190\n흐름 사업비 > 홍보 130' },
  gantt: { label: '일정표', aliases: ['gantt', '일정', '간트'], family: 'infographic', purpose: '여러 일의 시작·끝과 겹침, 기준일(표지)', limitations: '일정 1~12개입니다. 날은 「2026. 1. 5.」 또는 기산점부터 「+30일」이며 한 그림에 섞지 않습니다. 막대 양 끝이 날에 비례합니다. 기간 일수(초일 산입 여부)는 그림이 셈하지 않으므로 본문에 적습니다. 시작과 끝이 같으면 마름모 표지로 그립니다.', example: '도해 일정\n일정 요구 정리 | 2026. 1. 5. | 2026. 1. 30.\n일정 설계 | 2026. 1. 26. | 2026. 3. 6.\n일정 개발 | 2026. 2. 23. | 2026. 5. 15. !\n일정 시험 | 2026. 5. 4. | 2026. 6. 12.\n표지 2026. 6. 15. | 출시' },
  tilemap: { label: '타일 지도', aliases: ['tilemap', '타일지도'], family: 'infographic', purpose: '17개 시도의 값을 같은 크기 타일에(면적 왜곡 없이)', limitations: '지역 2~17개, 시도 약칭(서울·부산·…·제주)만 받습니다. 타일 자리는 이웃 관계만 대략 따르며 실제 위치·면적이 아닙니다. 농도는 같은 간격 다섯 구간입니다. 적지 않은 시도는 흰 타일입니다.', example: '도해 타일지도\n단위 건\n지역 서울 412\n지역 경기 388\n지역 인천 121\n지역 부산 164\n지역 대구 98\n지역 광주 61\n지역 대전 72\n지역 울산 40\n지역 세종 18\n지역 강원 37\n지역 충북 45\n지역 충남 66\n지역 전북 52\n지역 전남 49\n지역 경북 70\n지역 경남 101\n지역 제주 22' },
  grid: { label: '격자 그림', aliases: ['grid', '격자', '스몰멀티플'], family: 'infographic', purpose: '선 열 개를 한 그림에 겹치는 대신 대상마다 작은 그림을 같은 척도로 늘어놓음(스몰 멀티플)', limitations: '「칸」 2~12개, 작은 그림마다 값 수가 같아야 합니다(같은 가로축). 모든 그림이 같은 세로 척도이며 그림 아래에 그 범위를 적습니다. 꺾은선이면 다른 대상의 선을 옅게 깔아 제 자리를 보입니다. 「모양 막대」면 마지막 막대만 짙게 합니다.', example: '도해 격자\n단위 만 명\n열 2021 | 2025\n칸 서울 | 12 15 19 24 41 !\n칸 부산 | 6 7 9 10 12\n칸 대구 | 5 6 6 8 9\n칸 인천 | 7 8 11 13 16\n칸 광주 | 3 4 4 5 6\n칸 대전 | 4 4 5 7 8' },
  info: { label: '인포그래픽 판', aliases: ['info', '인포', '인포그래픽'], family: 'infographic', purpose: '한 주제의 핵심 숫자·구성·단계를 한 판에(제목·부품·출처)', limitations: '부품 1~6개를 「--- 부품 | 소제목」으로 위에서 아래로 쌓습니다. 인포그래픽 부품은 원생 도형, 다른 도해(막대·흐름 …)는 같은 엔진의 그림 한 장으로 끼웁니다. 부품마다 한 가지만 말합니다.', example: '도해 인포\n제목 직장인의 AI 사용\n부제 가상 설문 · 응답자 1,000명\n--- 숫자\n숫자 1,000명 | 응답자\n숫자 38% | 매일 쓴다\n--- 비율 | 얼마나 자주 쓰나\n단위 %\n항목 매일 38\n항목 가끔 41\n항목 안 쓴다 21\n--- 단계 | 처음 맡길 때\n단계 고른다 | 되풀이되는 일\n단계 맡긴다 | 규칙과 함께\n단계 대조한다 | 원문과\n출처 가상 자료' },
  nest: { label: '포함 구조도', aliases: ['nest', '포함', '포함도', '구성도'], family: 'structure', purpose: '무엇이 무엇 안에 드는지(구성·소속·포섭)', limitations: '들여쓰기 한 단이 한 층이며 4층까지입니다. 화살표가 없습니다. 상자 크기와 면 농도는 수량이 아닙니다. 형제의 순서는 선언 순서입니다.', example: '도해 포함\n집합건물 등기기록\n  1동 건물 표제부 | 대지권의 목적인 토지\n  전유부분\n    표제부 | 대지권의 종류·비율\n    갑구 | 소유권\n    을구 | 소유권 외의 권리\n토지 등기기록\n  대지권이라는 뜻' },
});
export const FORMS = Object.freeze(Object.fromEntries(Object.entries(FORM_INFO).map(([id, info]) => [id, info.label])));
const SPECIAL_FORMS = ['cycle', 'pyramid', 'funnel', 'venn', 'quadrant', 'mindmap'];

function specialLine(doc, text) {
  const fail = (message) => { throw new Error(`도해 ${doc.kind}: ${message}`); };
  const add = (id, label, role, more = {}) => {
    if (!label.trim()) fail('빈 이름·본문은 지원하지 않습니다');
    if (doc.nodes.has(id)) fail(`중복 선언 ${id}`);
    const [body, basis] = splitBasis(cleanText(label));
    const node = { id, text: body, basis, shape: 'step', defined: true, role, ...more };
    doc.nodes.set(id, node); doc.order.push(id); return node;
  };
  let m;
  if (['pyramid', 'funnel'].includes(doc.kind)) {
    if (!(m = /^단계\s+([\w가-힣]+)\s+(.+)$/u.exec(text))) fail(`단계 ID 이름 구문이 아닙니다: ${text}`);
    if (/^(?:[-+]?\d+(?:\.\d+)?%?|.*(?:\s=\s*|\s수량\s|\s비율\s)\d.*)$/u.test(m[2])) fail('수량·비율 데이터는 지원하지 않습니다. 개념 단계 이름을 사용하세요');
    add(m[1], m[2], 'stage'); return true;
  }
  if (doc.kind === 'venn') {
    if ((m = /^집합\s+([\w가-힣]+)\s+(.+)$/u.exec(text))) { add(m[1], m[2], 'set'); return true; }
    if ((m = /^영역\s+([\w가-힣]+(?:&[\w가-힣]+)*)\s+(.+)$/u.exec(text))) {
      const members = m[1].split('&');
      if (new Set(members).size !== members.length) fail('영역 집합이 중복되었습니다');
      add(`region_${[...members].sort().join('_')}`, m[2], 'region', { members }); return true;
    }
    fail(`집합 또는 영역 구문이 아닙니다: ${text}`);
  }
  if (doc.kind === 'quadrant') {
    if ((m = /^(가로축|세로축)\s+([^|]+)\|([^|]+)$/u.exec(text))) {
      const key = m[1] === '가로축' ? 'xAxis' : 'yAxis';
      if (doc[key]) fail(`${m[1]} 중복 선언`);
      const named = /^([^:]+?)\s*:\s*(.+)$/u.exec(m[2]);   // 「가로축 비용: 낮음 | 높음」 — 축이 무엇을 재는지
      if (named) { doc[key + 'Name'] = named[1].trim(); m[2] = named[2]; }
      const values = m.slice(2).map((s) => s.trim());
      if (values.some((v) => !v || /^[-+]?\d+(?:\.\d+)?%?$/.test(v)) || values[0] === values[1]) fail('축은 서로 다른 두 범주 이름이어야 합니다');
      doc[key] = values; return true;
    }
    if ((m = /^칸\s+(좌상|우상|좌하|우하)\s+(.+)$/u.exec(text))) { add(m[1], m[2], 'quadrant'); return true; }
    fail(`축 또는 「칸」 구문이 아닙니다: ${text}`);
  }
  if (doc.kind === 'mindmap' && (m = /^중심\s+([\w가-힣]+)$/u.exec(text))) {
    if (doc.root) fail('중심 중복 선언'); doc.root = m[1]; return true;
  }
  if (/^(?:열|단|묶음|subgraph|배치|방향|direction|중심|수량|비율|좌표|값)\b/u.test(text) || /^(?:열|단|묶음|배치|방향|중심|수량|비율|좌표|값)\s/u.test(text)) fail(`지원하지 않는 구문: ${text}`);
  return false;
}

function cleanText(t) {
  return t.trim().replace(/^"(.*)"$/s, '$1').replace(/<br\s*\/?>/gi, '\n').replace(/\\n/g, '\n');
}

// 본문과 근거를 가른다. 「|」가 있으면 그 뒤가 근거. 없으면 마지막 줄이 (법 제…) 처럼 괄호 근거면 근거로 본다(mermaid 이식).
function splitBasis(t) {
  if (t.includes('|')) { const i = t.indexOf('|'); return [t.slice(0, i).trim(), t.slice(i + 1).trim()]; }
  const lines = t.split('\n');
  const last = lines[lines.length - 1].trim();
  if (lines.length > 1 && /^\(.*\)$/.test(last) && /(법|조|준칙|규칙|령)/.test(last)) return [lines.slice(0, -1).join('\n'), last.slice(1, -1)];
  return [t, ''];
}

function readNodeRef(s, i) {
  const m = /^[\w가-힣]+/.exec(s.slice(i));
  if (!m) return null;
  let j = i + m[0].length; const ref = { id: m[0], at: [i, 0] };
  // A.오른쪽 — 선이 상자의 어느 변으로 나가고 들어오는지 손으로 정한 것(편집기가 써 넣는다)
  const pm = /^\.(위|아래|왼쪽|오른쪽|top|bottom|left|right)/.exec(s.slice(j));
  if (pm) { ref.port = PORTS[pm[1]]; j += pm[0].length; }
  ref.at[1] = j;   // 원문에서 「ID」 또는 「ID.변」이 차지하는 자리 — 편집기가 변을 고쳐 쓸 때 쓴다
  for (const [o, c, shape] of SHAPES) {
    if (s.startsWith(o, j)) {
      let k = j + o.length, inQ = false;
      for (; k < s.length; k++) { if (s[k] === '"') inQ = !inQ; if (!inQ && s.startsWith(c, k)) break; }
      ref.shape = shape; ref.raw = s.slice(j + o.length, k); j = k + c.length; break;
    }
  }
  for (;;) {
    const a = /^\s*(@[\w가-힣]+|\^[\w가-힣]+|<(?![-=.~])[^<>]+>|=\d+,\d+|!)/.exec(s.slice(j)); // <--> 양방향 선을 표지로 오인하지 않게
    if (!a) break;
    const v = a[1];
    if (v === '!') ref.em = true;
    else if (v[0] === '=') { const [r, c] = v.slice(1).split(',').map(Number); ref.fix = { row: r, col: c }; }   // =행,열 — 손으로 고정한 자리
    else if (v[0] === '@') ref.lane = v.slice(1);
    else if (v[0] === '^') ref.band = v.slice(1);
    else ref.note = v.slice(1, -1).trim();   // <30일> — 왼쪽 여백 표지
    j += a[0].length;
  }
  return { ref, end: j };
}

export function parse(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const headerIndex = lines.findIndex(line => line.trim() && !/^\s*(%%|\/\/)/.test(line));
  const header = lines[headerIndex]?.trim() || '';
  const declared = /^(?:도해|flowchart|graph)\s+(.+)$/.exec(header)?.[1];
  const proKind = Object.entries(FORM_INFO).find(([kind, info]) => ['bar', 'line', 'scatter', 'map', 'class', 'sequence', ...INFO_KINDS].includes(kind) && info.aliases.includes(declared))?.[0]
    || ({ classDiagram: 'class', sequenceDiagram: 'sequence' })[header];
  if (proKind) {
    const rest = lines.slice(headerIndex + 1);
    return ['bar', 'line', 'scatter'].includes(proKind) ? parseChart(rest, proKind) : proKind === 'map' ? parseMap(rest) : INFO_KINDS.includes(proKind) ? parseInfo(rest, proKind) : parseUml(rest, proKind);
  }
  const doc = { kind: 'flow', dir: 'TB', theme: null, lanes: [], bands: [], nodes: new Map(), order: [], edges: [], groups: [], events: [], spans: [] };
  const stack = [];
  const touch = (r) => {
    let n = doc.nodes.get(r.id);
    if (SPECIAL_FORMS.includes(doc.kind) && n?.defined && r.shape) throw new Error(`도해 ${doc.kind}: 중복 노드 정의 ${r.id}`);
    if (!n) { n = { id: r.id, shape: 'step', text: r.id, basis: '', lane: null, em: false, group: stack.at(-1) ?? null }; doc.nodes.set(r.id, n); doc.order.push(r.id); }
    if (r.shape) { const [t, b] = splitBasis(cleanText(r.raw)); n.shape = r.shape; n.text = t; n.basis = b; n.defined = true; if (stack.length) n.group = stack.at(-1); }
    if (r.lane) n.lane = r.lane;
    if (r.band) n.band = r.band;
    if (r.fix) n.fix = r.fix;
    if (r.note) n.note = r.note;
    if (r.em) n.em = true;
    return n;
  };
  const srcLines = src.replace(/\r/g, '').split('\n');
  doc.srcLines = srcLines;
  for (let lineNo = 0; lineNo < srcLines.length; lineNo++) {
    const raw = srcLines[lineNo];
    let line = raw.replace(/\s*(%%|\/\/).*$/, '').trimEnd();
    if (!line.trim()) continue;
    const t = line.trim();
    if (/^(?:sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|pie|gantt|xychart(?:-beta)?|sankey(?:-beta)?|mindmap|C4Context|gitGraph|journey|packet(?:-beta)?|architecture(?:-beta)?|block(?:-beta)?|requirementDiagram)(?:\s|$)/i.test(t)) throw new Error('지원하지 않는 Mermaid 도해 유형입니다. 도해 순환도·피라미드·깔때기·벤다이어그램·사분면·마인드맵 또는 기존 흐름·조직도·관계도·행렬·층위·시간선 문법을 사용하세요.');
    let m;
    if ((m = /^(도해|flowchart|graph)(?=\s|$)\s*(.*)$/.exec(t))) { // \b 는 한글 경계를 못 잡는다
      const d = m[2].trim();
      const known = !d || Object.values(FORM_INFO).some((info) => info.aliases.includes(d)) || /^(?:LR|RL|TB|TD|BT|아래|세로|오른쪽|가로)$/.test(d);
      if (!known) throw new Error(`지원하지 않는 도해 유형 또는 방향: ${d}`);
      if (/^(시간선|timeline)$/.test(d)) doc.kind = 'timeline';
      else if (/^(흐름|flow)$/.test(d)) doc.kind = 'flow';
      else if (/^(조직도|org)$/.test(d)) doc.kind = 'org';
      else if (/^(관계도|relation)$/.test(d)) doc.kind = 'relation';
      else if (/^(행렬|matrix)$/.test(d)) doc.kind = 'matrix';
      else if (/^(층위|hierarchy)$/.test(d)) doc.kind = 'hierarchy';
      else if (FORM_INFO.requirement.aliases.includes(d)) { doc.kind = 'requirement'; doc.req = { items: [], lacks: new Map(), effect: null, mode: 'all' }; }
      else if (FORM_INFO.nest.aliases.includes(d)) { doc.kind = 'nest'; doc.roots = []; doc.nestStack = []; doc.nestCount = 0; }
      else if (SPECIAL_FORMS.some((k) => FORM_INFO[k].aliases.includes(d))) doc.kind = SPECIAL_FORMS.find((k) => FORM_INFO[k].aliases.includes(d));
      else if (/^(LR|RL|오른쪽|가로)/.test(d)) doc.dir = 'LR';
      else if (m[1] === '도해' && d && !/^(TB|TD|BT|아래|세로)$/.test(d)) throw new Error(`지원하지 않는 도해 유형: ${d}`);
      continue;
    }
    if ((m = /^테마\s+(\S+)/.exec(t))) {
      if (SPECIAL_FORMS.includes(doc.kind) && (!THEMES[m[1]] || t !== `테마 ${m[1]}`)) throw new Error(`도해 ${doc.kind}: 알 수 없는 테마 ${t}`);
      doc.theme = m[1]; continue;
    }
    if (doc.kind === 'nest') { addNestLine(doc, line); continue; }
    if (doc.kind === 'requirement') { requirementLine(doc, t); continue; }
    if (SPECIAL_FORMS.includes(doc.kind) && specialLine(doc, t)) continue;
    if ((m = /^배치\s+(.+)$/.exec(t))) {
      if (doc.kind !== 'relation' || !/^(가로|방사)$/.test(m[1])) throw new Error(`도해 ${doc.kind}: 배치는 관계도의 가로 또는 방사만 지원합니다`);
      doc.placement = m[1] === '가로' ? 'row' : 'radial'; continue;
    }
    if ((m = /^(열|lane)\s+([\w가-힣]+)\s*(.*)$/.exec(t))) { doc.lanes.push({ id: m[2], label: cleanText(m[3] || m[2]) }); continue; }
    if ((m = /^(단|band)\s+([\w가-힣]+)\s*(.*)$/.exec(t))) { doc.bands.push({ id: m[2], label: cleanText(m[3] || m[2]) }); continue; }
    if ((m = /^(묶음|subgraph)\s+([\w가-힣]+)\s*(?:\["?(.*?)"?\]|(.*))$/.exec(t))) {
      const g = { id: m[2], label: cleanText(m[3] ?? m[4] ?? '') || m[2], parent: stack.at(-1) ?? null, dir: null };
      doc.groups.push(g); stack.push(g.id); continue;
    }
    if (/^(끝|end)$/.test(t)) { stack.pop(); continue; }
    if ((m = /^(direction|방향)\s+(\S+)/.exec(t))) {
      const g = doc.groups.find((x) => x.id === stack.at(-1));
      if (g) g.dir = /^(LR|RL|오른쪽|가로)/.test(m[2]) ? 'LR' : 'TB';
      continue;
    }
    if (doc.kind === 'timeline') {
      if ((m = /^축척\s+(비례|실제|모식)$/.exec(t))) { doc.scale = m[1] === '모식' ? null : 'real'; continue; }
      if ((m = /^점\s+([\w가-힣]+)\s+(.*)$/.exec(t))) {
        const em = /!\s*$/.test(t), [a, b] = splitBasis(cleanText(m[2]).replace(/\s*!\s*$/, ''));
        doc.events.push({ id: m[1], text: a, sub: b, em }); continue;
      }
      if ((m = /^(?:구간|기간)\s+([\w가-힣]+)\s+([\w가-힣]+)\s*(.*)$/.exec(t))) { doc.spans.push({ from: m[1], to: m[2], label: cleanText(m[3]) }); continue; }
      throw new Error(`도해 timeline: 점·기간 구문이 아닙니다: ${t}`);
    }
    if (doc.kind !== 'flow') {
      const refsOnly = t.replace(/\[(?:\[[^\]]*\]|[^\]]*)\]|\{[^}]*\}|\([^)]*\)/g, '');
      if (/[\[\]{}]/.test(refsOnly)) throw new Error(`도해 ${doc.kind}: 닫히지 않은 도형: ${t}`);
      for (const p of refsOnly.matchAll(/[\w가-힣]+\.([\w가-힣]+)/g)) if (!PORTS[p[1]]) throw new Error(`도해 ${doc.kind}: 알 수 없는 포트 ${p[1]}`);
    }
    // mermaid 라벨 문법을 |라벨| 로 정규화
    line = t.replace(/--\s*"([^"]*)"\s*-->/g, '-->|$1|').replace(/-\.\s*"([^"]*)"\s*\.->/g, '-.->|$1|').replace(/==\s*"([^"]*)"\s*==>/g, '==>|$1|')
      .replace(/--\s*([^->|"][^|]*?)\s*-->/g, '-->|$1|').replace(/\|"([^"]*)"\|/g, '|$1|');
    let i = 0; const refs = [], ops = [];
    const first = readNodeRef(line, i);
    if (!first) { if (SPECIAL_FORMS.includes(doc.kind)) throw new Error(`도해 ${doc.kind}: 읽을 수 없는 구문 ${t}`); continue; }
    refs.push(first.ref); i = first.end;
    let tail = '';
    while (i < line.length) {
      const e = EDGE_RE.exec(line.slice(i));
      if (!e) { tail = line.slice(i); break; }
      i += e[0].length;
      const nx = readNodeRef(line, i);
      if (!nx) { if (SPECIAL_FORMS.includes(doc.kind)) throw new Error(`도해 ${doc.kind}: 연결 대상이 없습니다`); break; }
      ops.push({ op: e[1], label: e[2] ? cleanText(e[2]) : '' }); refs.push(nx.ref); i = nx.end;
    }
    const colon = /^\s*:\s*(.+)$/.exec(tail);
    if (SPECIAL_FORMS.includes(doc.kind) && tail.trim() && !colon) throw new Error(`도해 ${doc.kind}: 지원하지 않는 뒷구문 ${tail}`);
    const nodes = refs.map(touch);
    ops.forEach((o, k) => {
      const label = o.label || (k === ops.length - 1 && colon ? cleanText(colon[1]) : '');
      doc.edges.push({ from: nodes[k].id, to: nodes[k + 1].id, style: STYLE[o.op] ?? 'solid', label, deadline: DEADLINE_RE.test(label),
        fromPort: refs[k].port ?? null, toPort: refs[k + 1].port ?? null,
        src: { line: lineNo, text: line, from: refs[k].at, to: refs[k + 1].at } });   // 편집기가 변(.오른쪽 등)을 써 넣을 자리
    });
  }
  // 묶음 이름을 간선 끝으로 쓴 경우(L1 --- L2): 노드가 아니라 묶음을 가리킨다
  const gids = new Set(doc.groups.map((g) => g.id));
  for (const id of [...doc.nodes.keys()]) if (gids.has(id) && !doc.nodes.get(id).defined) { doc.nodes.delete(id); doc.order = doc.order.filter((x) => x !== id); }
  if (doc.kind === 'nest') return finishNest(doc);
  if (doc.kind === 'requirement') buildRequirement(doc);
  return doc;
}

// ───────────────────────── 요건-효과도 ─────────────────────────
// 법률 요건 구조(①②③을 모두 갖추면 효과, 하나라도 빠지면 다른 결과)를 육각형 판단 사슬 대신 한 장으로 압축한다.
// 흐름도 노드·간선으로 풀어 같은 배치·배선·검사·draw.io 를 쓴다. 요건 사이 선에는 「충족」을 되풀이해 적지 않는다.
const CIRCLED = '①②③④⑤⑥⑦⑧';
function requirementLine(doc, t) {
  const fail = (m) => { throw new Error(`도해 requirement: ${m}`); };
  const R = doc.req; let m;
  if ((m = /^효과\s+(.+)$/u.exec(t))) { if (R.effect) fail('효과는 하나만 적습니다'); R.effect = m[1]; return; }
  if ((m = /^요건\s+([\w가-힣]+)\s+(.+)$/u.exec(t))) { if (R.items.some((x) => x.id === m[1])) fail(`중복 요건 ${m[1]}`); R.items.push({ id: m[1], text: m[2] }); return; }
  if ((m = /^결여\s+([\w가-힣]+)\s+(.+)$/u.exec(t))) { if (R.lacks.has(m[1])) fail(`중복 결여 ${m[1]}`); R.lacks.set(m[1], m[2]); return; }
  if ((m = /^방식\s+(모두|하나)$/u.exec(t))) { R.mode = m[1] === '모두' ? 'all' : 'any'; return; }
  fail(`효과·요건·결여·방식 구문이 아닙니다: ${t}`);
}
function buildRequirement(doc) {
  const fail = (m) => { throw new Error(`도해 requirement: ${m}`); };
  const R = doc.req;
  if (doc.nodes.size || doc.edges.length) fail('요건-효과도에는 상자·선 문법을 섞지 않습니다');
  if (!R.effect) fail('효과 한 줄이 필요합니다');
  if (R.items.length < 2 || R.items.length > 8) fail('요건은 2~8개입니다 — 하나면 문장으로 씁니다');
  for (const id of R.lacks.keys()) if (!R.items.some((x) => x.id === id)) fail(`선언하지 않은 요건의 결여: ${id}`);
  if (R.mode === 'any' && R.lacks.size) fail('「방식 하나」(어느 하나로 족함)에는 요건마다 결여 결과를 달지 않습니다');
  const lanes = R.lacks.size > 0;
  if (lanes) doc.lanes.push({ id: 'REQ', label: R.mode === 'all' ? '요건' : '요건(어느 하나)' }, { id: 'LACK', label: '갖추지 못하면' });
  const add = (id, raw, shape, more = {}) => {
    const [text, basis] = splitBasis(cleanText(raw));
    doc.nodes.set(id, { id, shape, text, basis, lane: lanes ? more.lane : null, em: !!more.em, group: null, defined: true });
    doc.order.push(id);
  };
  const edge = (from, to, style, label = '') => doc.edges.push({ from, to, style, label, deadline: false, fromPort: null, toPort: null });
  R.items.forEach((it, i) => add(`요건_${it.id}`, /^[①-⑳]/.test(it.text.trim()) ? it.text : `${CIRCLED[i]} ${it.text}`, 'step', { lane: 'REQ' }));
  // 면을 칠한 종결은 효과 하나뿐 — 결여 결과까지 같은 회색이면 어느 쪽이 결론인지 위계가 사라진다
  add('효과', R.effect, 'end', { lane: 'REQ' });
  if (R.mode === 'all') {
    R.items.forEach((it, i) => edge(`요건_${it.id}`, i + 1 < R.items.length ? `요건_${R.items[i + 1].id}` : '효과', 'bold', i + 1 < R.items.length ? '' : '모두 갖추면'));
    // 같은 결과는 상자 하나로 — 「직무 관련 수수 금지 위반(과태료)」 상자가 세 번 되풀이됐다(외부 재비평 2026-11-06 그림 5-1)
    const lackBox = new Map();
    for (const [id, text] of R.lacks) {
      const key = cleanText(text);
      if (!lackBox.has(key)) { lackBox.set(key, `결여_${id}`); add(`결여_${id}`, text, 'step', { lane: 'LACK' }); }
      edge(`요건_${id}`, lackBox.get(key), 'dash');
    }
  } else R.items.forEach((it) => edge(`요건_${it.id}`, '효과', 'solid'));
}

// ───────────────────────── 노드 크기 ─────────────────────────
function measure(n, T, fitW) {
  if (n.shape === 'cluster') return { textLines: [], basisLines: [], w: n.size.w, h: n.size.h };
  const maxW = fitW ?? T.maxTextEm * T.size;   // fitW: 열 폭이 정해진 뒤 그 폭까지 써서 다시 줄바꿈할 때
  const textLines = n.text.split('\n').flatMap((l) => wrap(l.trim(), T.size, maxW));
  const basisLines = n.basis ? n.basis.split('\n').flatMap((l) => wrap(l.trim(), T.subSize, maxW)) : [];
  const w = Math.max(...textLines.map((l) => textWidth(l, T.size)), ...basisLines.map((l) => textWidth(l, T.subSize)), 2 * T.size);
  const h = textLines.length * T.size * T.lineH + basisLines.length * T.subSize * T.lineH + (basisLines.length ? 3 : 0);
  const extraX = n.shape === 'decision' ? 20 : n.shape === 'end' ? 10 : 0;
  return { textLines, basisLines, w: w + 2 * T.padX + extraX, h: h + 2 * T.padY };
}

function labelBox(e, T) {
  const lines = e.label.split('\n').flatMap((l) => wrap(l.trim(), T.labelSize, T.labelMaxEm * T.labelSize));
  const w = Math.max(...lines.map((l) => textWidth(l, T.labelSize))) + (e.deadline ? 14 : 6);
  return { lines, w, h: lines.length * T.labelSize * 1.32 + 5 };
}

// ───────────────────────── 배치 ─────────────────────────
// 라벨이 상자·라벨을 덮으면 간격을 넓혀 다시 배치한다. 넓혀도 안 되면 마지막 판을 돌려주고 check 가 잡는다.
export function layout(doc, T) {
  if (doc.pro) return proEngine(doc).layout(doc, T, helpers());
  if (doc.kind === 'timeline') return layoutTimeline(doc, T);
  if (SPECIAL_FORMS.includes(doc.kind)) return layoutSpecial(doc, T);
  if (['org', 'relation', 'matrix', 'hierarchy'].includes(doc.kind)) return layoutForm(doc, T);
  if (doc.kind !== 'flow' && doc.kind !== 'requirement') throw new Error(`지원하지 않거나 배치가 연결되지 않은 도해 유형: ${doc.kind}`);
  let L;
  // 라벨 자리가 없으면 간격을 넓혀 다시 배치한다. 가로·세로를 따로 넓혀 보아 필요한 쪽만 커지게 한다(둘 다 키우면 판면을 넘는다).
  for (const [i, j] of [[0, 0], [0, 1], [1, 0], [1, 1], [0, 2], [2, 0], [2, 2], [3, 3]]) {
    L = layoutFlow(doc, T, T.colGap + 22 * i, T.rowGap + 14 * j);
    if (!L.bad) break;
  }
  return L;
}

// 판면 맞춤: 줄여 싣지 않고, 판면(maxWidth×maxHeight) 안에 원치수로 들어가는 배치를 찾는다.
// 순서: 그대로 → 상자 줄바꿈 폭 좁히기 → 방향 바꾸기(LR↔TB, 열·단이 없을 때) → 촘촘한 글자(8.4pt/7.5pt).
// 결함(관통·포개짐·라벨 겹침) 없는 판이 먼저다. 끝내 안 들어가면 가장 덜 넘치는 판을 축소하고 scale·글자 pt 를 적는다.
export function fitLayout(doc, T) {
  if (doc.pro) {
    const L = layout(doc, T);
    const scale = Math.min(1, (T.maxWidth || Infinity) / L.W, (T.maxHeight || Infinity) / L.H);
    return Object.assign(L, { scale, fontPt: T.size * .75 * scale, subPt: Math.min(T.size, T.subSize, T.labelSize) * .75 * scale });
  }
  if (doc.kind === 'timeline') {
    const L = layout(doc, T), scale = Math.min(1, (T.maxWidth || Infinity) / L.W, (T.maxHeight || Infinity) / L.H);
    return Object.assign(L, { scale, fontPt: +(T.size * .75 * scale).toFixed(1), subPt: +(T.subSize * .75 * scale).toFixed(1) });
  }
  const W = T.maxWidth || Infinity, H = T.maxHeight || Infinity;
  // 손으로 자리를 고정했으면(=행,열) 방향 바꾸기·접기는 하지 않는다 — 고정한 자리의 뜻이 바뀐다
  const handPlaced = [...doc.nodes.values()].some((n) => n.fix);
  const canTurn = doc.kind === 'flow' && !doc.lanes.length && !(doc.bands ?? []).length && !handPlaced;
  const other = doc.dir === 'LR' ? 'TB' : 'LR';
  const compact = { size: T.compactSize ?? T.size, subSize: T.compactSub ?? T.subSize, labelSize: T.compactSub ?? T.labelSize, padX: T.padX - 2, padY: T.padY - 2, colGap: Math.max(28, T.colGap - 10), rowGap: Math.max(26, T.rowGap - 8) };
  // 접기 단 수: 단계 수(가장 긴 경로)를 2·3단으로 나눈 값
  const ranks = (() => { const d = new Map(); for (let k = 0; k < doc.order.length; k++) for (const e of doc.edges) if (e.style !== 'invisible' && (d.get(e.to) ?? 0) < (d.get(e.from) ?? 0) + 1 && (d.get(e.from) ?? 0) + 1 <= doc.order.length) d.set(e.to, (d.get(e.from) ?? 0) + 1); return Math.max(0, ...d.values()) + 1; })();
  const folds = canTurn && ranks >= (T.foldMin ?? 6) ? [Math.ceil(ranks / 2), Math.ceil(ranks / 3)] : [];
  const tbDir = doc.dir === 'LR' && canTurn ? 'TB' : doc.dir;
  // 높이가 넘칠 때는 상자를 넓혀 줄 수를 줄이는 판(16·20em)을 먼저 본다 — 좁은 상자의 세로 사슬이 쪽을 다 먹는다.
  // 그대로 들어가는 도표는 첫 판에서 끝나므로 이 판들은 결과를 바꾸지 않는다.
  const variants = [
    [{}, doc.dir], [{ maxTextEm: 16 }, doc.dir], [{ maxTextEm: 20 }, doc.dir], [{ maxTextEm: 9 }, doc.dir], [{ maxTextEm: 7.5 }, doc.dir],
    ...(canTurn ? [[{}, other], [{ maxTextEm: 9 }, other]] : []),
    ...folds.flatMap((f) => [[{ fold: f }, tbDir], [{ fold: f, maxTextEm: 9 }, tbDir]]),
    [compact, doc.dir], [{ ...compact, maxTextEm: 8 }, doc.dir], [{ ...compact, maxTextEm: 6.5 }, doc.dir],
    ...(canTurn ? [[{ ...compact, maxTextEm: 8 }, other]] : []),
    ...folds.map((f) => [{ ...compact, fold: f, maxTextEm: 8 }, tbDir]),
    // 분기가 많아 옆으로 넓으면: 셋째 분기부터 아래로 쌓는다
    [{ stackFan: 2 }, doc.dir], [{ stackFan: 2, maxTextEm: 9 }, doc.dir], [{ ...compact, stackFan: 2, maxTextEm: 8 }, doc.dir],
    // 마지막: 간격을 조인다(열·단 도표처럼 방향을 못 바꾸고 접을 수도 없는 경우)
    [{ ...compact, colGap: 24, rowGap: 22, maxTextEm: 7 }, doc.dir], [{ ...compact, colGap: 18, rowGap: 18, maxTextEm: 6, padX: 6, padY: 4 }, doc.dir],
  ];
  let fallback = null;
  for (const [over, dir] of variants) {
    const T2 = { ...T, ...over };
    const L = layout(dir === doc.dir ? doc : { ...doc, dir }, T2);
    L.turned = dir !== doc.dir; L.T = T2;
    const clean = !L.bad;
    const scale = Math.min(1, W / L.W, H / L.H);
    L.scale = scale; L.fontPt = +(T2.size * 0.75 * scale).toFixed(1); L.subPt = +(T2.subSize * 0.75 * scale).toFixed(1);
    // 미세 축소도 7.5pt 경계를 넘으면 다음 판을 찾는다. scale 허용오차가 최소 글자 크기를 우회하지 않는다.
    const readable = Math.min(T2.size,T2.subSize,T2.labelSize) * 0.75 * scale >= (T.minPt ?? 7.5);
    if (clean && readable && scale >= 0.99) return L;
    const key = (clean ? 0 : 1) * 100 + (readable ? 0 : 1) * 10 - scale;
    if (!fallback || key < fallback.key) fallback = { key, L };
  }
  return fallback.L;
}

// 특수 도해도 같은 측정·판면 맞춤·geometry·출력·검사 경로를 사용한다.
function layoutSpecial(doc, T) {
  const fail = (message) => { throw new Error(`도해 ${doc.kind}: ${message}`); };
  const nodes = [...doc.nodes.values()], boxes = new Map(), shapes = [], axes = [], sets = [], regions = [], edges = [];
  if (!nodes.length) fail('노드가 없습니다');
  if (doc.groups.length || doc.lanes.length || doc.bands.length) fail('열·단·묶음은 지원하지 않습니다');
  for (const n of nodes) {
    if (!n.defined) fail(`미정의 노드 ${n.id}`);
    if (n.id.startsWith('__') || n.fix || n.note || n.lane || n.band) fail(`지원하지 않는 노드 속성 ${n.id}`);
    if (!n.text.trim()) fail(`빈 노드 ${n.id}`);
  }
  const put = (n, x, y, w, h, extra = {}) => {
    const m = measure(n, extra.noPad ? {...T,padX:0,padY:0} : T, w ? Math.max(1, w - (extra.noPad ? 0 : 2 * T.padX)) : undefined);
    const b = { ...m, id: n.id, node: n, row: 0, col: 0, x, y, w: w ?? m.w, h: h ?? m.h, ...extra };
    boxes.set(n.id, b); return b;
  };
  const label = (id, text, x, y, w, h, extra = {}) => put({ id, text, basis: '', shape: 'step', role: 'label' }, x, y, w, h, extra);
  let W = 0, H = 0, footer = null;
  const footerText = '개념도 · 폭·면적은 수량을 뜻하지 않음';
  if (['pyramid', 'funnel'].includes(doc.kind)) {
    if (nodes.length < 2 || nodes.length > 8 || doc.edges.length) fail('연결선 없는 단계 2~8개가 필요합니다');
    W = 480;
    const step = 300 / nodes.length;
    let y = 20;
    nodes.forEach((n, i) => {
      const a = doc.kind === 'pyramid' ? 120 + step * i : 420 - step * i;
      const z = doc.kind === 'pyramid' ? 120 + step * (i + 1) : 420 - step * (i + 1);
      const width = Math.min(a, z) - 24;
      const m = measure(n, T, width - 2 * T.padX);
      const h = Math.max(64, m.h + 12);
      shapes.push({ id: n.id, type: 'polygon', points: [[(W-a)/2,y],[(W+a)/2,y],[(W+z)/2,y+h],[(W-z)/2,y+h]] });
      put(n, (W-width)/2, y + 6, width, h - 12);
      y += h;   // 단끼리 변을 나눈다 — 2px 띄우면 경계가 겹선(=)으로 보였다
    });
    footer = { text: footerText, x: 20, y: y + 12, w: W-40, h: 28 };
    H = y + 52;
  } else if (doc.kind === 'venn') {
    if (doc.edges.length) fail('집합·영역에는 연결선을 넣지 않습니다');
    const setNodes = nodes.filter((n) => n.role === 'set'), regionNodes = nodes.filter((n) => n.role === 'region');
    if (![2,3].includes(setNodes.length)) fail('집합 2개 또는 3개가 필요합니다');
    if (!regionNodes.length) fail('의미를 표시할 영역이 하나 이상 필요합니다');
    const ids = setNodes.map((n) => n.id), three = ids.length === 3;
    W = 520; H = three ? 510 : 370;
    const circles = three ? [[190,180,150],[330,180,150],[260,300,150]] : [[190,190,130],[330,190,130]];
    // 집합 이름은 제 원의 바깥 어깨에 붙인다(위 두 원은 바깥 위, 셋째 원은 아래) — 캔버스 위 띠에 모아 두면 원에서 50px 넘게 떠 있었다
    setNodes.forEach((n,i) => {
      const [cx,cy,r] = circles[i];
      const set = {id:n.id,cx,cy,rx:r,ry:r}; sets.push(set); shapes.push({...set,type:'ellipse'});
      const w = 150, side = i === 0 ? -1 : i === 1 ? 1 : 0;
      const lx = Math.max(4, Math.min(W - 4 - w, cx + side * r * 0.55 - w / 2));
      put(n, lx, i === 2 ? cy + r + 4 : cy - r * 0.84 - 32, w, 24, {noPad:true});
    });
    const slots = three ? {
      '0':[100,110,74,46], '1':[346,110,74,46], '2':[222,376,76,46],
      '0,1':[222,95,76,42], '0,2':[139,273,62,42], '1,2':[319,273,62,42], '0,1,2':[224,210,72,42],
    } : { '0':[84,167,90,46], '1':[346,167,90,46], '0,1':[226,167,68,46] };
    for (const n of regionNodes) {
      if (n.members.some((id) => !ids.includes(id))) fail(`미정의 집합 영역 ${n.members.join('&')}`);
      const key = n.members.map((id)=>ids.indexOf(id)).sort().join(',');
      const [x,y,w,h] = slots[key] || [];
      if (x == null) fail('유효하지 않은 영역 구성');
      const b = put(n,x,y,w,h,{membership:[...n.members],noPad:true});
      regions.push({id:n.id,members:[...n.members],exclusive:true,textBounds:{x:b.x,y:b.y,w:b.w,h:b.h}});
    }
    footer = {text:'정확한 구성 영역 · 미기재는 미지정 · 면적은 수량 아님',x:10,y:H-24,w:W-20,h:20};
  } else if (doc.kind === 'quadrant') {
    if (!doc.xAxis || !doc.yAxis || nodes.length !== 4 || doc.edges.length) fail('가로축·세로축과 「칸」 넷이 모두 필요합니다');
    W = 500; H = 400;
    axes.push({axis:'x',from:[35,200],to:[465,200],low:doc.xAxis[0],high:doc.xAxis[1]}, {axis:'y',from:[250,355],to:[250,45],low:doc.yAxis[0],high:doc.yAxis[1]});
    const positions = {좌상:[55,65],우상:[280,65],좌하:[55,240],우하:[280,240]};
    for (const n of nodes) { const p = positions[n.id]; if (!p) fail(`알 수 없는 「칸」 위치 ${n.id}`); put(n,...p,165,100); }
    label('__x_low',doc.xAxis[0],10,210,100,20,{noPad:true}); label('__x_high',doc.xAxis[1],390,210,100,20,{noPad:true});
    label('__y_low',doc.yAxis[0],195,370,110,20,{noPad:true}); label('__y_high',doc.yAxis[1],195,5,110,30,{noPad:true});
    // 축 이름(선택): 축이 무엇을 재는지. 낮음·높음만으로는 「무엇이」 높은지 몰랐다. 칸과 겹치지 않는 아래 오른쪽·위 오른쪽 귀퉁이에 둔다
    if (doc.xAxisName) label('__x_name',`${doc.xAxisName} →`,320,370,170,20,{noPad:true});
    if (doc.yAxisName) label('__y_name',`↑ ${doc.yAxisName}`,310,8,180,24,{noPad:true});
  } else {
    const incoming = new Map(nodes.map((n)=>[n.id,[]])), children = new Map(nodes.map((n)=>[n.id,[]]));
    const duplicate = new Set();
    for (const e of doc.edges) {
      if (!incoming.has(e.to) || !children.has(e.from) || e.from===e.to) fail('미정의 또는 자기 연결');
      if (e.label || e.fromPort || e.toPort || ![doc.kind==='cycle'?'solid':'plain'].includes(e.style)) fail('순환도는 단방향 실선, 마인드맵은 라벨 없는 --- 선만 지원합니다');
      const key=e.from+'>'+e.to; if(duplicate.has(key))fail('중복 연결');duplicate.add(key);
      incoming.get(e.to).push(e.from);children.get(e.from).push(e.to);
    }
    if (doc.kind === 'cycle') {
      if(nodes.length<3||nodes.length>8||nodes.some(n=>incoming.get(n.id).length!==1||children.get(n.id).length!==1))fail('3~8개 단계가 각각 들어오는 선·나가는 선 하나인 단일 순환이어야 합니다');
      const order=[];let id=nodes[0].id;
      while(!order.includes(id)){order.push(id);id=children.get(id)[0]}
      if(id!==order[0]||order.length!==nodes.length)fail('여러 순환 또는 끊긴 순환입니다');
      const ms=nodes.map(n=>measure(n,T)),w=Math.max(80,...ms.map(m=>m.w)),h=Math.max(50,...ms.map(m=>m.h));
      const radius=Math.max(125,(nodes.length*(Math.max(w,h)+35))/(2*Math.PI));
      W=2*radius+w+40;H=2*radius+h+40;
      const angle=new Map(order.map((id,i)=>[id,-Math.PI/2+i*2*Math.PI/order.length]));
      order.forEach((id)=>{const a=angle.get(id);put(doc.nodes.get(id),W/2+radius*Math.cos(a)-w/2,H/2+radius*Math.sin(a)-h/2,w,h)});
      // 선은 고리를 따라 도는 호다 — 중심을 가로지르는 직선이면 셋일 때 삼각형, 넷일 때 마름모로 읽혔다.
      // 타원 상자 밖으로 나오는 각도부터 다음 상자 앞 각도까지 고리 위 점을 촘촘히 찍는다(검사·기하는 이 꺾은선을 쓴다).
      const ring=(t)=>[W/2+radius*Math.cos(t),H/2+radius*Math.sin(t)];
      const inside=(box,[x,y],m=5)=>((x-cx(box))/(box.w/2+m))**2+((y-cy(box))/(box.h/2+m))**2<1;
      for(const e of doc.edges){
        const a=boxes.get(e.from),b=boxes.get(e.to),t0=angle.get(e.from);let t1=angle.get(e.to);if(t1<=t0)t1+=2*Math.PI;
        let s=t0,z=t1;while(s<t1&&inside(a,ring(s)))s+=0.004;while(z>s&&inside(b,ring(z)))z-=0.004;
        const steps=Math.max(2,Math.ceil((z-s)/0.06)),pts=[];for(let k=0;k<=steps;k++)pts.push(ring(s+(z-s)*k/steps));
        edges.push({e,pts,arc:{r:radius},hits:0});
      }
    } else {
      if(!doc.root||!doc.nodes.has(doc.root))fail('정의된 중심 하나가 필요합니다');
      if(incoming.get(doc.root).length||nodes.some(n=>n.id!==doc.root&&incoming.get(n.id).length!==1))fail('중심 외의 노드는 부모가 하나여야 합니다');
      const visiting=new Set(),visited=new Set();
      const walk=(id)=>{if(visiting.has(id))fail('순환 가지');visiting.add(id);for(const child of children.get(id))walk(child);visiting.delete(id);visited.add(id)};
      walk(doc.root);if(visited.size!==nodes.length)fail('중심과 이어지지 않은 가지');
      const widths=nodes.map(n=>measure(n,T)),w=Math.max(85,...widths.map(m=>m.w)),h=Math.max(45,...widths.map(m=>m.h)),gapX=w+35,gapY=h+22;
      const branches=children.get(doc.root), leaves=(id)=>children.get(id).length?children.get(id).reduce((s,c)=>s+leaves(c),0):1;
      const sides=[[],[]];branches.forEach((id,i)=>sides[i%2].push(id));
      const total=Math.max(1,...sides.map(a=>a.reduce((s,id)=>s+leaves(id),0)));
      const depth=(id)=>1+Math.max(0,...children.get(id).map(depth));const depths=sides.map(list=>Math.max(0,...list.map(depth)));
      W=(depths[0]+depths[1])*gapX+w+40;H=Math.max(160,total*gapY+40);
      const rootX=20+depths[0]*gapX;
      put(doc.nodes.get(doc.root),rootX,H/2-h/2,w,h);
      const place=(id,side,d,y)=>{const count=leaves(id),center=y+count*gapY/2;put(doc.nodes.get(id),rootX+side*d*gapX,center-h/2,w,h);let yy=y;for(const c of children.get(id)){place(c,side,d+1,yy);yy+=leaves(c)*gapY}};
      sides.forEach((list,i)=>{let y=(H-list.reduce((s,id)=>s+leaves(id),0)*gapY)/2;for(const id of list){place(id,i===0?-1:1,1,y);y+=leaves(id)*gapY}});
      for(const e of doc.edges){const a=boxes.get(e.from),b=boxes.get(e.to),side=cx(b)>cx(a)?1:-1;edges.push({e,pts:[[cx(a)+side*a.w/2,cy(a)],[cx(b)-side*b.w/2,cy(b)]],hits:0})}
    }
  }
  const L={doc,T,boxes,edges,clusters:[],W,H,LR:false,X:[],Y:[],colW:[],rowH:[],gapX:0,gapY:0,bad:0,special:{shapes,axes,sets,regions,footer,root:doc.root}};
  return L;
}

// 묶음은 안쪽을 자기 방향으로 따로 배치한 하위 도표가 되고, 바깥에서는 큰 상자 하나(cluster)로 다룬다.
// Explicit forms share measurement, connectors, labels, exports and the defect gate.
function layoutForm(doc, T) {
  const fail = (s) => { throw new Error(`도해 ${doc.kind}: ${s}`); };
  if (!doc.order.length) fail('노드가 없습니다');
  if (doc.groups.length) fail('묶음 대신 층위의 단 또는 조직도의 구조선을 사용하세요');
  const nodes = [...doc.nodes.values()], kind = doc.kind;
  for (const list of [doc.lanes, doc.bands]) if (new Set(list.map((x) => x.id)).size !== list.length) fail('열·단 이름이 중복되었습니다');
  for (const n of nodes) {
    if (n.id.startsWith('__')) fail(`예약된 노드 이름 ${n.id}`);
    if (!n.defined) fail(`미정의 노드 ${n.id}`);
    if (n.fix) fail(`고정 좌표는 ${kind}에서 지원하지 않습니다: ${n.id}`);
    if (n.note) fail(`여백 표지 대신 「근거」를 사용하세요: ${n.id}`);
    if (['org', 'relation'].includes(kind) && (n.lane || n.band)) fail(`열·단 배정은 ${kind}에서 지원하지 않습니다: ${n.id}`);
  }
  for (const e of doc.edges) {
    if (!doc.nodes.has(e.from) || !doc.nodes.has(e.to)) fail(`미정의 연결 ${e.from} ${e.to}`);
    if (e.from === e.to) fail(`자기 연결 ${e.from}은 지원하지 않습니다`);
    if (kind === 'org' && !['dash', 'invisible'].includes(e.style) && ((e.fromPort && e.fromPort !== 'bottom') || (e.toPort && e.toPort !== 'top'))) fail('조직 구조선 포트는 아래→위여야 합니다');
  }
  const boxes = new Map(), put = (n, x, y, row, col, w, h) => {
    // A measured width minus padding can lose 1e-14px; do not create a new line
    // at that floating point boundary after the row height was already measured.
    const m = measure(n, T, w ? w - T.padX * 2 + .01 : undefined);
    boxes.set(n.id, { ...m, id: n.id, node: n, x, y, row, col, w: w ?? m.w, h: h ?? m.h });
  };
  const gap = T.colGap, rowGap = T.rowGap, pad = 16;
  if (kind === 'matrix') {
    if (!doc.lanes.length || !doc.bands.length) fail('열과 단 머리 선언이 모두 필요합니다');
    if (doc.edges.length) fail('행렬에는 연결선을 넣을 수 없습니다');
    const seen = new Set();
    for (const n of nodes) {
      const c = doc.lanes.findIndex((l) => l.id === n.lane), r = doc.bands.findIndex((b) => b.id === n.band);
      if (c < 0 || r < 0) fail(`셀 ${n.id}의 @열 또는 ^단이 선언되지 않았습니다`);
      if (seen.has(`${r}:${c}`)) fail(`중복 셀 ${n.id}`); seen.add(`${r}:${c}`);
    }
    const cols = doc.lanes.length + 1, rows = doc.bands.length + 1;
    const cw = Math.max(75, Math.min(T.maxTextEm * T.size + T.padX * 2, ((T.maxWidth || 574) - 2 * pad) / cols));
    const grid = [];
    const head = (id, text) => ({ id, text, basis: '', shape: 'head' });
    grid.push([head('__corner', '구분'), 0, 0]);
    doc.lanes.forEach((l, i) => grid.push([head(`__col_${l.id}`, l.label), 0, i + 1]));
    doc.bands.forEach((b, i) => grid.push([head(`__row_${b.id}`, b.label), i + 1, 0]));
    for (let r = 0; r < doc.bands.length; r++) for (let c = 0; c < doc.lanes.length; c++) {
      const n = nodes.find((n) => n.band === doc.bands[r].id && n.lane === doc.lanes[c].id);
      grid.push([n ?? { id: `__empty_${r}_${c}`, text: '', basis: '', shape: 'step' }, r + 1, c + 1]);
    }
    const heights = Array(rows).fill(0);
    for (const [n, r] of grid) heights[r] = Math.max(heights[r], measure(n, T, cw - 2 * T.padX).h);
    const ys = [pad]; for (let r = 1; r < rows; r++) ys[r] = ys[r - 1] + heights[r - 1];
    for (const [n, r, c] of grid) put(n, pad + c * cw, ys[r], r, c, cw, heights[r]);
  } else if (kind === 'org') {
    if (doc.lanes.length || doc.bands.length) fail('조직도에는 열·단을 선언하지 않습니다');
    const children = new Map(nodes.map((n) => [n.id, []])), parent = new Map();
    for (const e of doc.edges.filter((e) => !['dash', 'invisible'].includes(e.style))) {
      if (e.style === 'both') fail('구조선은 양방향일 수 없습니다');
      if (parent.has(e.to)) fail(`복수 부모 ${e.to}: 보조·작전 관계는 -.-> 로 분리하세요`);
      parent.set(e.to, e.from); children.get(e.from).push(e.to);
    }
    const visiting = new Set(), widths = new Map(), depth = new Map();
    const width = (id) => {
      if (visiting.has(id)) fail(`구조선 순환 ${id}`);
      if (widths.has(id)) return widths.get(id);
      visiting.add(id); const kids = children.get(id);
      const w = Math.max(measure(doc.nodes.get(id), T).w, kids.reduce((a, k) => a + width(k), 0) + Math.max(0, kids.length - 1) * gap);
      visiting.delete(id); widths.set(id, w); return w;
    };
    nodes.forEach((n) => width(n.id));
    const roots = nodes.filter((n) => !parent.has(n.id));
    const rh = Math.max(...nodes.map((n) => measure(n, T).h));
    const place = (id, x, r) => {
      const n = doc.nodes.get(id), m = measure(n, T), w = widths.get(id); depth.set(id, r);
      put(n, x + (w - m.w) / 2, pad + r * (rh + rowGap), r, 0, m.w, rh);
      const kids = children.get(id), total = kids.reduce((a, k) => a + widths.get(k), 0) + Math.max(0, kids.length - 1) * gap;
      let xx = x + (w - total) / 2;
      for (const k of kids) { place(k, xx, r + 1); xx += widths.get(k) + gap; }
      if (kids.length) { const centers = kids.map((k) => cx(boxes.get(k))); boxes.get(id).x = (Math.min(...centers) + Math.max(...centers)) / 2 - m.w / 2; }
    };
    let x = pad; for (const n of roots) { place(n.id, x, 0); x += widths.get(n.id) + gap; }
  } else if (kind === 'hierarchy') {
    if (!doc.bands.length) fail('상위부터 단을 선언하고 노드에 ^단을 지정하세요');
    if (doc.lanes.length) fail('층위에는 열 대신 단을 사용하세요');
    for (const n of nodes) if (!doc.bands.some((b) => b.id === n.band)) fail(`노드 ${n.id}의 ^단이 선언되지 않았습니다`);
    let y = pad;
    doc.bands.forEach((b, r) => {
      const ns = nodes.filter((n) => n.band === b.id);
      if (!ns.length) fail(`빈 층위 ${b.id}`);
      const hn = { id: `__level_${b.id}`, text: b.label, basis: '', shape: 'head' };
      const ms = ns.map((n) => measure(n, T)), h = Math.max(measure(hn, T, 76 - 2*T.padX).h, ...ms.map((m) => m.h));
      let x = pad + 88;
      ns.forEach((n, c) => { put(n, x, y, r, c, ms[c].w, h); x += ms[c].w + gap; });
      put(hn, pad, y, r, -1, 76, h);
      y += h + rowGap;
    });
  } else {
    if (doc.lanes.length || doc.bands.length) fail('관계도는 위계 없는 방사 배치입니다. 열·단을 사용할 수 없습니다');
    const ms = nodes.map((n) => measure(n, T)), w = Math.max(...ms.map((m) => m.w)), h = Math.max(...ms.map((m) => m.h));
    if (doc.placement === 'row') {
      const hh = Math.max(...nodes.map((n) => measure(n, T, w - 2*T.padX + .01).h));
      nodes.forEach((n, i) => put(n, pad + i*(w+gap), pad, 0, i, w, hh));
    } else {
      const radius = Math.max(w + gap, (nodes.length * (w + gap)) / (2 * Math.PI));
      nodes.forEach((n, i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / nodes.length; put(n, pad + radius + Math.cos(a) * radius, pad + radius + Math.sin(a) * radius, i, 0, w, h); });
    }
  }
  // Matrix/level headers are actual measured boxes, so all exports and gates see them.
  const L = { doc: { ...doc, lanes: [], bands: [] }, T, boxes, X: [], Y: [], colW: [], rowH: [], gapX: gap, gapY: rowGap, W: 0, H: 0, LR: false, edges: [], clusters: [] };
  if (kind === 'org') {
    for (const e of doc.edges.filter((e) => !['dash', 'invisible'].includes(e.style))) {
      const a = boxes.get(e.from), b = boxes.get(e.to), y = (a.y + a.h + b.y) / 2;
      const pts = [[cx(a), a.y + a.h], [cx(a), y], [cx(b), y], [cx(b), b.y]];
      const hits = [...boxes.values()].filter((o) => o.id !== e.from && o.id !== e.to).reduce((n, b) => n + segs(pts).filter(([a, z]) => segHitsBox(a, z, b, 0)).length, 0);
      const r = { e, pts, hits }; L.edges.push(r);
      if (e.label) r.label = placeLabel(L, r, L.edges.filter((o) => o !== r && o.label).map((o) => o.label));
    }
    const structural = L.edges;
    const aux = doc.edges.filter((e) => e.style === 'dash');
    if (aux.length) {
      L.doc = { ...L.doc, edges: aux }; routeAll(L, new Set()); L.edges = [...structural, ...L.edges]; L.doc = { ...L.doc, edges: doc.edges };
      // Auxiliary routes were planned before structural lines were visible to label placement.
      // Re-place every label against the complete rendered graph, preserving all collision checks.
      const placed = [];
      for (const edge of L.edges) if (edge.e.label) { edge.label = placeLabel(L, edge, placed); placed.push(edge.label); }
    }
  } else if (doc.edges.length) routeAll(L, new Set());
  normalize(L);
  return L;
}

function buildClusters(doc, T) {
  const gmap = new Map(doc.groups.map((g) => [g.id, g]));
  const topOf = (gid) => { let g = gmap.get(gid); while (g && g.parent) g = gmap.get(g.parent); return g?.id ?? null; };
  const nodeTop = new Map();
  for (const n of doc.nodes.values()) nodeTop.set(n.id, n.group ? topOf(n.group) : null);
  const tops = doc.groups.filter((g) => !g.parent && [...nodeTop.values()].includes(g.id));
  if (!tops.length) return null;
  const end = (id) => (gmap.has(id) ? topOf(id) : nodeTop.get(id) ?? id);
  const clusters = new Map();
  const titleH = T.subSize * 1.9;
  for (const g of tops) {
    const ids = doc.order.filter((id) => nodeTop.get(id) === g.id);
    const sub = { kind: 'flow', dir: g.dir ?? doc.dir, theme: doc.theme, lanes: [], nodes: new Map(ids.map((id) => [id, { ...doc.nodes.get(id), group: null }])), order: ids,
      edges: doc.edges.filter((e) => nodeTop.get(e.from) === g.id && nodeTop.get(e.to) === g.id), groups: [] };
    const SL = layout(sub, T);
    clusters.set(g.id, { g, SL, pad: 12, titleH, w: SL.W + 24 - 24, h: SL.H + titleH });
  }
  const outer = { ...doc, groups: [], nodes: new Map(), order: [], edges: [] };
  for (const id of doc.order) {
    const top = nodeTop.get(id);
    if (!top) { outer.nodes.set(id, doc.nodes.get(id)); outer.order.push(id); }
    else if (!outer.nodes.has(top)) { const c = clusters.get(top); outer.nodes.set(top, { id: top, shape: 'cluster', text: c.g.label, basis: '', lane: null, em: false, size: { w: c.w, h: c.h } }); outer.order.push(top); }
  }
  const seen = new Set();
  for (const e of doc.edges) {
    const a = end(e.from), b = end(e.to);
    if (a === b && clusters.has(a)) continue;
    const k = [a, b, e.style, e.label].join('\u0001');
    if (seen.has(k) || !outer.nodes.has(a) || !outer.nodes.has(b)) continue;
    seen.add(k); outer.edges.push({ ...e, from: a, to: b });
  }
  return { outer, clusters };
}

function layoutFlow(doc0, T, gapX0, gapY0) {
  const cl = buildClusters(doc0, T);
  const doc = cl ? cl.outer : doc0;
  const ids = doc.order, N = doc.nodes;
  const laneIdx = new Map(doc.lanes.map((l, i) => [l.id, i]));
  // 1) 역방향 간선 판정(DFS) — 순환을 끊어 행을 매긴다
  const out = new Map(ids.map((id) => [id, []]));
  doc.edges.forEach((e, k) => out.get(e.from)?.push(k));
  const state = new Map(), back = new Set();
  const dfs = (u) => { state.set(u, 1); for (const k of out.get(u)) { const v = doc.edges[k].to; if (state.get(v) === 1) back.add(k); else if (!state.get(v)) dfs(v); } state.set(u, 2); };
  ids.forEach((id) => { if (!state.get(id)) dfs(id); });
  // 되돌림 간선: 최단 도달 깊이가 출발점보다 두 단계 이상 앞선 곳으로 가는 간선(예: 이의신청 → 송치).
  // 이것까지 행 순서에 넣으면 목적지가 맨 아래로 끌려 내려가므로, 행을 정할 때는 빼고 여백 통로로 돌린다.
  const depth = new Map(), bq = [];
  ids.forEach((id) => { if (!doc.edges.some((e, k) => e.to === id && !back.has(k))) { depth.set(id, 0); bq.push(id); } });
  while (bq.length) { const u = bq.shift(); for (const k of out.get(u)) { const v = doc.edges[k].to; if (!depth.has(v) && !back.has(k)) { depth.set(v, depth.get(u) + 1); bq.push(v); } } }
  doc.edges.forEach((e, k) => { if ((depth.get(e.to) ?? 0) < (depth.get(e.from) ?? 0) - 1) back.add(k); });
  const preds = new Map(ids.map((id) => [id, []]));
  doc.edges.forEach((e, k) => { if (!back.has(k) && e.from !== e.to) preds.get(e.to).push(e.from); });
  // 분기 순서: 뒤로 이어지는 것이 많은 자식(줄기)이 부모 바로 아래, 끝나는 분기는 옆으로.
  // 판단 사다리(예→끝, 아니오→다음 판단)가 계단처럼 옆으로 번지지 않고 한 줄기로 내려간다.
  const reach = new Map();
  const reachOf = (u) => {
    if (reach.has(u)) return reach.get(u);
    const s = new Set(); reach.set(u, s);
    for (const k of out.get(u)) { if (back.has(k)) continue; const v = doc.edges[k].to; s.add(v); for (const w of reachOf(v)) s.add(w); }
    return s;
  };
  const kidOrder = new Map();
  for (const u of ids) {
    const kids = [...new Set(out.get(u).filter((k) => !back.has(k) && doc.edges[k].style !== 'invisible').map((k) => doc.edges[k].to))];
    if (T.declaredOrder) kidOrder.set(u, kids);
    else kidOrder.set(u, kids.map((v, i) => [v, reachOf(v).size, i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]));
  }
  const indeg = new Map(ids.map((id) => [id, preds.get(id).length])), topo = [], q = ids.filter((id) => !indeg.get(id));
  // 준비된 노드 중 줄기 자식(부모의 분기 순서가 앞인 것)을 먼저 놓는다 — 곁가지가 줄기 자리를 먼저 차지하지 않게
  const kidKey = (v) => Math.min(99, ...preds.get(v).map((p) => kidOrder.get(p).indexOf(v)).filter((x) => x >= 0));
  while (q.length) { q.sort((x, y) => kidKey(x) - kidKey(y)); const u = q.shift(); topo.push(u); for (const k of out.get(u)) { if (back.has(k)) continue; const v = doc.edges[k].to; indeg.set(v, indeg.get(v) - 1); if (!indeg.get(v)) q.push(v); } }
  ids.forEach((id) => { if (!topo.includes(id)) topo.push(id); });
  // 2) 행·열 배정 — 첫 자식은 부모 아래로, 다음 자식은 오른쪽으로. 열(레인)이 있으면 레인이 곧 열.
  const pos = new Map(), occ = new Set(), childRank = new Map();
  const key = (r, c) => r + ',' + c;
  const banded = (doc.bands ?? []).length > 0;
  for (const id of topo) {
    const n = N.get(id);
    if (!n.lane && laneIdx.size) { const p = preds.get(id)[0]; if (p && N.get(p).lane) n.lane = N.get(p).lane; }
    let row = 0; for (const p of preds.get(id)) row = Math.max(row, pos.get(p).row + 1);
    const inLane = n.lane && laneIdx.has(n.lane);
    let col, sub = 0;
    if (inLane) {
      col = laneIdx.get(n.lane);
      // 같은 열 안에서 분기가 나뉘면 아래로 쌓지 않고 열 안의 하위 칸에 나란히 놓는다(납부/불납부처럼).
      // 행렬(단) 도표는 칸 안에서 아래로 쌓는 것이 관례라 하위 칸을 쓰지 않는다.
      const p = preds.get(id).find((x) => N.get(x).lane === n.lane);
      if (p && !banded) { const k = childRank.get(p) ?? 0; childRank.set(p, k + 1); sub = pos.get(p).sub + k; }
      // 다른 열에서 건너온 노드(협의기관 목록처럼)는 열 안에서 아래로 쌓는다 — 옆으로 벌리는 것은 같은 열 안의 분기뿐
      if (banded || !p) { while (occ.has(key(row, col + ':' + sub))) row++; }
      else { let d = 0; for (;;) { if (!occ.has(key(row, col + ':' + (sub + d)))) { sub += d; break; } if (d > 0 && sub - d >= 0 && !occ.has(key(row, col + ':' + (sub - d)))) { sub -= d; break; } d++; } }
      occ.add(key(row, col + ':' + sub));
    } else {
      const p = preds.get(id)[0];
      let k = 0;
      if (p) { k = Math.max(0, kidOrder.get(p).indexOf(id)); col = pos.get(p).col + k; } else col = 0;
      // 쌓기(fitLayout 의 stackFan): 분기가 많으면 stackFan 번째부터는 옆으로 더 벌리지 않고 그 열에서 아래로 쌓는다
      if (p && T.stackFan && k >= T.stackFan) { col = pos.get(p).col + T.stackFan - 1; while (occ.has(key(row, col))) row++; }
      let d = 0; for (;;) { if (!occ.has(key(row, col + d))) { col += d; break; } if (d > 0 && !occ.has(key(row, col - d))) { col -= d; break; } d++; }
      occ.add(key(row, col));
    }
    pos.set(id, { row, col, sub });
  }
  // 열(레인)을 하위 칸 수만큼 넓혀 실제 격자 열로 편다
  let laneSpans = null;
  if (laneIdx.size) {
    const nSub = Array(laneIdx.size).fill(1);
    for (const p of pos.values()) nSub[p.col] = Math.max(nSub[p.col], p.sub + 1);
    const base = []; nSub.reduce((a, k, i) => { base[i] = a; return a + k; }, 0);
    for (const p of pos.values()) p.col = base[p.col] + p.sub;
    laneSpans = doc.lanes.map((ln, i) => ({ ...ln, start: base[i], n: nSub[i] }));
  }
  if (!laneIdx.size) { const minC = Math.min(...[...pos.values()].map((p) => p.col)); for (const p of pos.values()) p.col -= minC; }
  // 행 띠(단): 행렬 도표. 노드의 행은 간선 순서가 아니라 띠가 정하고, 한 칸에 여럿이면 띠 안에서 아래로 쌓는다.
  const bandIdx = new Map((doc.bands ?? []).map((b, i) => [b.id, i]));
  let bandSpans = null;
  if (bandIdx.size && doc.dir !== 'LR') {
    const cnt = new Map(), sub = new Map(), bandH = Array(bandIdx.size).fill(1);
    for (const id of topo) {
      const b = bandIdx.get(N.get(id).band) ?? 0, k = b + ',' + pos.get(id).col, i = cnt.get(k) ?? 0;
      cnt.set(k, i + 1); sub.set(id, [b, i]); bandH[b] = Math.max(bandH[b], i + 1);
    }
    const start = []; bandH.reduce((acc, h, i) => { start[i] = acc; return acc + h; }, 0);
    for (const id of topo) { const [b, i] = sub.get(id); pos.get(id).row = start[b] + i; }
    bandSpans = doc.bands.map((bd, i) => ({ ...bd, start: start[i], n: bandH[i] }));
  }
  // 접기: 단계가 너무 길어 판면 높이(가로 흐름이면 폭)를 넘으면 신문 단처럼 여러 단으로 접는다(fitLayout 이 T.fold 를 준다).
  if (T.fold && !laneIdx.size && !banded) {
    const w = Math.max(...[...pos.values()].map((p) => p.col)) + 1;
    for (const p of pos.values()) { const blk = Math.floor(p.row / T.fold); p.row %= T.fold; p.col += blk * w; }
  }
  // 손으로 고정한 자리(=행,열)가 이긴다. 그 칸에 다른 노드가 있으면 그 노드를 같은 행의 빈 칸으로 비킨다.
  const fixed = ids.filter((id) => N.get(id).fix);
  if (fixed.length) {
    const at = new Map([...pos].map(([id, p]) => [p.row + ',' + p.col, id]));
    for (const id of fixed) {
      const f = N.get(id).fix, k = f.row + ',' + f.col, p = pos.get(id);
      at.delete(p.row + ',' + p.col);
      const other = at.get(k);
      p.row = f.row; p.col = f.col; at.set(k, id);
      if (other && other !== id) {
        const o = pos.get(other); let c = o.col; while (at.has(o.row + ',' + c)) c++;
        at.delete(k); at.set(k, id); o.col = c; at.set(o.row + ',' + c, other);
      }
    }
    // 격자는 0부터 센다. 원고가 1부터 고정하면(=1,2) 0행·0열이 통째로 비어 도표 위·왼쪽에 빈 띠가 생겼다
    // (agentic-ai 그림 1-2·6-1·8-1, 2026-10-29). 앞쪽의 빈 행·열은 뜻이 없으니 걷는다. 열이 행위 주체(@열)인 도표는 열을 두고 행만.
    const r0 = Math.min(...[...pos.values()].map((p) => p.row)), c0 = laneIdx.size ? 0 : Math.min(...[...pos.values()].map((p) => p.col));
    for (const p of pos.values()) { p.row -= r0; p.col -= c0; }
  }
  const nCols = Math.max(laneSpans ? laneSpans.at(-1).start + laneSpans.at(-1).n : 0, ...[...pos.values()].map((p) => p.col + 1));
  const nRows = Math.max(...[...pos.values()].map((p) => p.row + 1));
  // 3) 크기 — 같은 열은 같은 폭, 같은 행은 같은 높이(실무서 도표의 질서). 머리 상자·묶음은 자기 크기.
  const LR = doc.dir === 'LR';
  const xi = (p) => (LR ? p.row : p.col), yi = (p) => (LR ? p.col : p.row);
  const nX = LR ? nRows : nCols, nY = LR ? nCols : nRows;
  const meas = new Map(ids.map((id) => [id, measure(N.get(id), T)]));
  const own = (n) => n.shape === 'cluster';
  const stepW = Array(nX).fill(0), colW = Array(nX).fill(0), rowH = Array(nY).fill(0), stepH = Array(nY).fill(0);
  for (const id of ids) {
    const p = pos.get(id), m = meas.get(id), n = N.get(id);
    colW[xi(p)] = Math.max(colW[xi(p)], m.w); rowH[yi(p)] = Math.max(rowH[yi(p)], m.h);
    if (!own(n)) { stepW[xi(p)] = Math.max(stepW[xi(p)], m.w); stepH[yi(p)] = Math.max(stepH[yi(p)], m.h); }
  }
  // 둘째 계산: 같은 열은 같은 폭이므로, 열 폭이 정해지면 그 폭을 다 써서 다시 줄바꿈한다
  // (「공소제기 여부 / 결정」처럼 열이 넓은데도 좁게 끊기는 일을 막는다). 높이가 줄면 행 높이도 다시 잰다.
  stepH.fill(0); rowH.fill(0);
  for (const id of ids) {
    const p = pos.get(id), n = N.get(id);
    if (!own(n) && stepW[xi(p)]) {
      const extraX = n.shape === 'decision' ? 20 : n.shape === 'end' ? 10 : 0;
      const m2 = measure(n, T, stepW[xi(p)] - 2 * T.padX - extraX);
      if (m2.h <= meas.get(id).h) meas.set(id, { ...m2, w: meas.get(id).w });
    }
    const m = meas.get(id);
    rowH[yi(p)] = Math.max(rowH[yi(p)], m.h);
    if (!own(n)) stepH[yi(p)] = Math.max(stepH[yi(p)], m.h);
  }
  for (let i = 0; i < nX; i++) colW[i] ||= 60;
  for (let i = 0; i < nY; i++) rowH[i] ||= 30;
  // 레인 머리띠 글자가 잘리거나 이웃 레인과 겹치지 않도록 열 폭 보정
  if (!LR && laneSpans) {
    for (const ln of laneSpans) {
      const a = ln.start, z = ln.start + ln.n - 1;
      let curW = 24 + (ln.n - 1) * gapX0;
      for (let c = a; c <= z; c++) curW += colW[c];
      const reqW = textWidth(ln.label, T.size) + 16;
      if (curW < reqW) {
        const add = (reqW - curW) / ln.n;
        for (let c = a; c <= z; c++) colW[c] += add;
      }
    }
  }
  // 라벨 몫으로 간격을 미리 넓히는 것은 조금만 — 라벨은 세로 구간 옆에도 놓이므로 대부분 필요 없다.
  // 모자라면 layout() 의 재배치가 넓힌다(미리 크게 넓히면 판면을 넘어 글자가 작아진다 — 3-1 실측).
  let gapX = gapX0, gapY = gapY0;
  for (const e of doc.edges) if (e.label && e.style !== 'invisible') {
    const lb = labelBox(e, T), a = pos.get(e.from), b = pos.get(e.to);
    if (xi(a) !== xi(b)) gapX = Math.max(gapX, Math.min(lb.w + 18, gapX0 + 24));
    if (yi(a) !== yi(b)) gapY = Math.max(gapY, Math.min(lb.h + 16, gapY0 + 16));
  }
  const laneHead = doc.lanes.length ? T.size * 2.3 : 0;
  const bandW = bandSpans ? Math.max(64, ...bandSpans.map((b) => textWidth(b.label, T.size) + 20)) : 0;
  const notes = ids.map((id) => N.get(id).note).filter(Boolean);
  const noteW = !LR && notes.length ? Math.max(...notes.map((s) => textWidth(s, T.labelSize))) + 14 : 0;
  // 열 머리띠 바로 아래에도 통로가 있어야 첫 행을 넘어가는 선과 그 라벨이 들어간다(새 도표 ① 실측: 14px 로는 라벨이 머리띠를 덮었다)
  // 열·행 띠는 상자를 가운데 두고 좌우(위아래) 같은 폭으로 덮는다 — 첫 열만 6px 이던 비대칭이 상자를 띠 안에서 왼쪽으로 치우쳐 보이게 했다(사용자 지적)
  const lanePad = Math.min(gapX / 2 - 3, 12), rowPad = Math.min(gapY / 2 - 3, 12);   // 띠가 상자 양옆을 덮는 폭(띠끼리는 6px 이상 틈)
  const laneSide = !LR && laneSpans ? lanePad : 0, rowSide = (LR && laneSpans) || (!LR && bandSpans && !laneHead) ? rowPad : 0;
  const x0 = 10 + (LR && laneHead ? 72 : 0) + bandW + (bandW ? 6 : 0) + noteW + laneSide, y0 = 10 + (!LR && laneHead ? laneHead + Math.max(14, gapY * 0.7) : 0) + rowSide;
  const X = [x0], Y = [y0];
  for (let i = 1; i <= nX; i++) X[i] = X[i - 1] + colW[i - 1] + gapX;
  for (let i = 1; i <= nY; i++) Y[i] = Y[i - 1] + rowH[i - 1] + gapY;
  const boxes = new Map();
  for (const id of ids) {
    const p = pos.get(id), m = meas.get(id), n = N.get(id);
    const cw = colW[xi(p)], ch = rowH[yi(p)];
    const w = own(n) ? m.w : stepW[xi(p)] || m.w, h = own(n) ? m.h : stepH[yi(p)] || m.h;
    boxes.set(id, { ...m, id, node: n, x: X[xi(p)] + (cw - w) / 2, y: Y[yi(p)] + (ch - h) / 2, w, h, row: p.row, col: p.col, xi: xi(p), yi: yi(p) });
  }
  const L = { doc, T, boxes, X, Y, colW, rowH, gapX, gapY, W: X[nX] - gapX + 10 + laneSide, H: Y[nY] - gapY + 10 + ((!LR && bandSpans) || (LR && laneSpans) ? rowPad : 0), lanePad, rowPad, LR, laneHead, bandSpans, bandW, noteW, laneSpans, edges: [], clusters: [] };
  routeAll(L, back);
  // 묶음 안쪽을 제자리로 옮겨 붙인다
  if (cl) for (const [gid, c] of cl.clusters) {
    const b = boxes.get(gid), dx = b.x, dy = b.y + c.titleH;
    for (const ib of c.SL.boxes.values()) boxes.set(ib.id, { ...ib, x: ib.x + dx, y: ib.y + dy, inner: true });
    for (const r of c.SL.edges) L.edges.push({ ...r, pts: r.pts.map(([x, y]) => [x + dx, y + dy]), label: r.label && { ...r.label, x: r.label.x + dx, y: r.label.y + dy } });
    for (const cc of c.SL.clusters) L.clusters.push({ ...cc, x: cc.x + dx, y: cc.y + dy });
    L.clusters.push({ id: gid, label: c.g.label, x: b.x, y: b.y, w: b.w, h: b.h });
    if (c.SL.bad) L.bad = true;
  }
  normalize(L);
  return L;
}

// 바깥 통로로 도는 선·라벨이 음수 좌표로 나가면 캔버스 밖으로 잘린다(실측: 3-2 되돌림 선).
// 모든 것을 담는 테두리를 재서 왼쪽·위로 넘친 만큼 통째로 옮기고, W·H 를 실제 크기로 고친다 — 판면 맞춤도 이 크기로 잰다.
function normalize(L) {
  const xs = [], ys = [];
  for (const b of L.boxes.values()) { xs.push(b.x, b.x + b.w); ys.push(b.y, b.y + b.h); }
  for (const r of L.edges) { for (const p of r.pts) { xs.push(p[0]); ys.push(p[1]); } if (r.label) { xs.push(r.label.x, r.label.x + r.label.w); ys.push(r.label.y, r.label.y + r.label.h); } }
  for (const c of L.clusters) { xs.push(c.x, c.x + c.w); ys.push(c.y, c.y + c.h); }
  const pad = 6, dx = Math.max(0, pad - Math.min(...xs)), dy = Math.max(0, pad - Math.min(...ys));
  if (dx || dy) {
    for (const b of L.boxes.values()) { b.x += dx; b.y += dy; }
    for (const r of L.edges) { r.pts = r.pts.map(([x, y]) => [x + dx, y + dy]); if (r.label) { r.label.x += dx; r.label.y += dy; } }
    for (const c of L.clusters) { c.x += dx; c.y += dy; }
    L.X = L.X.map((x) => x + dx); L.Y = L.Y.map((y) => y + dy);
    L.dx = (L.dx ?? 0) + dx; L.dy = (L.dy ?? 0) + dy;
  }
  L.W = Math.max(L.W + dx, Math.max(...xs) + dx + pad);
  L.H = Math.max(L.H + dy, Math.max(...ys) + dy + pad);
}

// ───────────────────────── 연결선(직각) — 장애물 회피 경로 탐색 ─────────────────────────
// 후보 몇 개를 골라 보던 방식은 후보 밖의 길을 못 찾아 상자를 관통하거나 선을 포개는 결함이 났다(2차 시안 실측).
// 이제는 격자(상자 가장자리·꽂힘 자리·칸 사이 통로 궤도)를 깔고 A* 로 길을 찾는다.
//   · 상자 안을 지나는 격자 토막은 아예 만들지 않는다 → 상자 관통은 구조적으로 불가능.
//   · 이미 놓인 선과 같은 토막을 쓰면 큰 벌점(뜻이 같은 합류·같은 출발 줄기만 무료), 교차는 작은 벌점, 꺾임도 벌점.
//   · 칸 사이 통로마다 궤도를 여러 줄 깔아, 여러 선이 같은 통로를 지나도 나란히 비켜 간다.
const cx = (b) => b.x + b.w / 2, cy = (b) => b.y + b.h / 2;
const segs = (pts) => pts.slice(1).map((p, i) => [pts[i], p]);
const isV = ([a, b]) => Math.abs(a[0] - b[0]) < 0.5;

function segHitsBox(a, b, bx, pad = 2) {
  const [x1, x2] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])], [y1, y2] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
  return x2 > bx.x - pad && x1 < bx.x + bx.w + pad && y2 > bx.y - pad && y1 < bx.y + bx.h + pad;
}
function overlapLen(s, t) { // 같은 축 위에서 겹쳐 달리는 길이
  if (isV(s) !== isV(t)) return 0;
  const ax = isV(s) ? 0 : 1, bx = 1 - ax;
  if (Math.abs(s[0][ax] - t[0][ax]) > 3) return 0;
  const lo = Math.max(Math.min(s[0][bx], s[1][bx]), Math.min(t[0][bx], t[1][bx])), hi = Math.min(Math.max(s[0][bx], s[1][bx]), Math.max(t[0][bx], t[1][bx]));
  return Math.max(0, hi - lo);
}
function crosses(s, t) {
  if (isV(s) === isV(t)) return false;
  const [H, V] = isV(s) ? [t, s] : [s, t];
  const x = V[0][0], y = H[0][1];
  return x > Math.min(H[0][0], H[1][0]) + 1 && x < Math.max(H[0][0], H[1][0]) - 1 && y > Math.min(V[0][1], V[1][1]) + 1 && y < Math.max(V[0][1], V[1][1]) - 1;
}
// 한 줄기로 포개져도 되는 두 선: 같은 출발점에서 갈라지는 줄기(버스), 또는 같은 뜻으로 한 곳에 모이는 합류
// (목적지·선 모양·라벨이 모두 같음 — 「거절이유 해소」 둘이 특허 결정으로 모이는 식). 뜻이 다른 선은 포개지 않는다.
const mayShare = (a, b) => a.from === b.from || (a.to === b.to && a.style === b.style && (a.label ?? '') === (b.label ?? ''));

const OUTV = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const dirIdx = (d) => DIRS.findIndex((v) => v[0] === d[0] && v[1] === d[1]);
export const PORTS = { 위: 'top', 아래: 'bottom', 왼쪽: 'left', 오른쪽: 'right', top: 'top', bottom: 'bottom', left: 'left', right: 'right' };
const M = 7;            // 상자와 선 사이 최소 여유
const BEND = 22, OVER = 900, CROSS = 45, SLOT = 260;

function slotList(b, side, step = 12) {
  const horiz = side === 'top' || side === 'bottom', len = horiz ? b.w : b.h;
  const maxK = Math.max(0, Math.min(3, Math.floor((len * 0.72) / 2 / step)));
  const out = [];
  for (let k = -maxK; k <= maxK; k++) {
    const o = k * step;
    out.push({ side, k, p: side === 'top' ? [cx(b) + o, b.y] : side === 'bottom' ? [cx(b) + o, b.y + b.h] : side === 'left' ? [b.x, cy(b) + o] : [b.x + b.w, cy(b) + o] });
  }
  return out;
}

class Heap {
  constructor() { this.a = []; }
  push(x) { const a = this.a; a.push(x); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; }
  get size() { return this.a.length; }
}

function buildGrid(L) {
  const obst = [...L.boxes.values(), ...noteRects(L)];   // 여백 표지(<30일>)도 선이 지나가지 못하게
  const xs = new Set(), ys = new Set(), q = (v) => Math.round(v * 2) / 2;
  for (const b of obst) {
    xs.add(q(b.x - M)); xs.add(q(b.x + b.w + M)); ys.add(q(b.y - M)); ys.add(q(b.y + b.h + M));
    for (const side of ['top', 'bottom']) for (const s of slotList(b, side)) xs.add(q(s.p[0]));
    for (const side of ['left', 'right']) for (const s of slotList(b, side)) ys.add(q(s.p[1]));
  }
  // 칸 사이 통로 궤도: 가운데 줄을 중심으로 7px 간격으로 여러 줄
  const tracks = (edges, add) => {
    for (let i = 0; i + 1 < edges.length; i++) {
      const [a, b] = edges[i], [c] = edges[i + 1];
      const lo = a + b + M, hi = c - M, mid = (lo + hi) / 2;
      for (let k = -4; k <= 4; k++) { const v = mid + k * 7; if (v > lo && v < hi) add(q(v)); }
    }
  };
  tracks(L.X.slice(0, -1).map((x, i) => [x, L.colW[i]]).concat([[L.X.at(-1), 0]]), (v) => xs.add(v));
  tracks(L.Y.slice(0, -1).map((y, i) => [y, L.rowH[i]]).concat([[L.Y.at(-1), 0]]), (v) => ys.add(v));
  const minX = Math.min(...obst.map((b) => b.x)), maxX = Math.max(...obst.map((b) => b.x + b.w));
  const minY = Math.min(...obst.map((b) => b.y)), maxY = Math.max(...obst.map((b) => b.y + b.h));
  for (let k = 0; k < 6; k++) { xs.add(q(minX - 16 - k * 8)); xs.add(q(maxX + 16 + k * 8)); ys.add(q(minY - 16 - k * 8)); ys.add(q(maxY + 16 + k * 8)); }
  const X = [...xs].sort((a, b) => a - b), Y = [...ys].sort((a, b) => a - b);
  const xi = new Map(X.map((v, i) => [v, i])), yi = new Map(Y.map((v, i) => [v, i]));
  const nx = X.length, ny = Y.length;
  // 상자(여유 M 만큼 부풀린 것) 안을 지나는 토막은 막는다
  const inflated = obst.map((b) => [b.x - M + 0.5, b.y - M + 0.5, b.x + b.w + M - 0.5, b.y + b.h + M - 0.5]);
  const hFree = new Uint8Array(nx * ny), vFree = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    const y = Y[j], x1 = X[i], x2 = X[i + 1];
    hFree[j * nx + i] = inflated.some(([a, b, c, d]) => y > b && y < d && x2 > a && x1 < c) ? 0 : 1;
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j + 1 < ny; j++) {
    const x = X[i], y1 = Y[j], y2 = Y[j + 1];
    vFree[j * nx + i] = inflated.some(([a, b, c, d]) => x > a && x < c && y2 > b && y1 < d) ? 0 : 1;
  }
  return { X, Y, xi, yi, nx, ny, hFree, vFree, q };
}

function routeAll(L, back) {
  const { doc, boxes } = L;
  const G = buildGrid(L);
  const { X, Y, nx, ny } = G;
  const useH = new Map(), useV = new Map(), ptH = new Map(), ptV = new Map(), slotUse = new Map();   // 토막·꽂힘 자리를 쓴 선들
  const fwdS = L.LR ? 'right' : 'bottom', fwdT = L.LR ? 'left' : 'top';
  const opp = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
  const sidePref = (side, fwd, isBack) => (side === fwd ? 0 : side === opp[fwd] ? (isBack ? 10 : 60) : 12);
  const conflict = (list, e) => (list ? list.some((o) => !mayShare(o, e)) : false);

  const order = doc.edges.map((e, k) => k).filter((k) => doc.edges[k].style !== 'invisible').sort((a, b) => {
    const ea = doc.edges[a], eb = doc.edges[b];
    const rank = (k, e) => (back.has(k) ? 3 : e.style === 'bold' ? 0 : e.style === 'dash' ? 2 : 1);
    const dist = (e) => { const s = boxes.get(e.from), t = boxes.get(e.to); return Math.abs(cx(s) - cx(t)) + Math.abs(cy(s) - cy(t)); };
    return rank(a, ea) - rank(b, eb) || dist(ea) - dist(eb);
  });
  const routed = [];
  for (const k of order) {
    const e = doc.edges[k], s = boxes.get(e.from), t = boxes.get(e.to), isBack = back.has(k);
    const sSides = e.fromPort ? [e.fromPort] : ['top', 'bottom', 'left', 'right'];
    const tSides = e.toPort ? [e.toPort] : ['top', 'bottom', 'left', 'right'];
    // 출발: 꽂힘 자리마다 바깥으로 M 만큼 나간 점에서 시작
    const heap = new Heap(), best = new Float64Array(nx * ny * 4).fill(Infinity), prev = new Int32Array(nx * ny * 4).fill(-1), startOf = new Map();
    const goals = new Map();
    for (const side of sSides) for (const sl of slotList(s, side)) {
      const d = OUTV[side], Q = [G.q(sl.p[0] + d[0] * M), G.q(sl.p[1] + d[1] * M)];
      const i = G.xi.get(Q[0]), j = G.yi.get(Q[1]); if (i == null || j == null) continue;
      const used = slotUse.get(`${s.id}:${side}:${sl.k}`);
      const c0 = sidePref(side, fwdS, isBack) * 4 + Math.abs(sl.k) * 5 + (conflict(used, e) ? SLOT : 0);
      const st = (j * nx + i) * 4 + dirIdx(d);
      if (c0 < best[st]) { best[st] = c0; startOf.set(st, sl); heap.push([c0 + Math.abs(X[i] - cx(t)) + Math.abs(Y[j] - cy(t)), st, c0]); }
    }
    for (const side of tSides) for (const sl of slotList(t, side)) {
      const d = OUTV[side], Q = [G.q(sl.p[0] + d[0] * M), G.q(sl.p[1] + d[1] * M)];
      const i = G.xi.get(Q[0]), j = G.yi.get(Q[1]); if (i == null || j == null) continue;
      const used = slotUse.get(`${t.id}:${side}:${sl.k}`);
      goals.set(j * nx + i, { sl, inward: [-d[0], -d[1]], c: sidePref(side, fwdT, isBack) * 4 + Math.abs(sl.k) * 5 + (conflict(used, e) ? SLOT : 0) });
    }
    const hRect = (i, j) => { // 목적 상자까지 맨해튼 거리(하한)
      const x = X[i], y = Y[j];
      return Math.max(0, t.x - x, x - (t.x + t.w)) + Math.max(0, t.y - y, y - (t.y + t.h));
    };
    let found = null, foundC = Infinity;
    while (heap.size) {
      const [f, st, g] = heap.pop();
      if (g > best[st] || f >= foundC) { if (f >= foundC) break; continue; }
      const p = st >> 2, dIx = st & 3, i = p % nx, j = (p / nx) | 0, d = DIRS[dIx];
      const goal = goals.get(p);
      if (goal && !(d[0] === -goal.inward[0] && d[1] === -goal.inward[1])) {
        const total = g + goal.c + (d[0] === goal.inward[0] && d[1] === goal.inward[1] ? 0 : BEND);
        if (total < foundC) { foundC = total; found = { st, goal }; }
      }
      for (let nd = 0; nd < 4; nd++) {
        const v = DIRS[nd];
        if (v[0] === -d[0] && v[1] === -d[1]) continue;
        const ni = i + v[0], nj = j + v[1];
        if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
        const horiz = v[1] === 0;
        const segKey = horiz ? j * nx + Math.min(i, ni) : Math.min(j, nj) * nx + i;
        if (!(horiz ? G.hFree[segKey] : G.vFree[segKey])) continue;
        let c = g + (horiz ? Math.abs(X[ni] - X[i]) : Math.abs(Y[nj] - Y[j]));
        if (nd !== dIx) c += BEND;
        if (conflict((horiz ? useH : useV).get(segKey), e)) c += OVER;
        // 교차: 들어가는 점을 다른 선이 가로질러 쓰고 있으면
        const np = nj * nx + ni;
        if (conflict((horiz ? ptV : ptH).get(np), e)) c += CROSS;
        const ns = np * 4 + nd;
        if (c < best[ns]) { best[ns] = c; prev[ns] = st; heap.push([c + hRect(ni, nj), ns, c]); }
      }
    }
    let pts;
    if (!found) { // 길이 없으면(격자가 막힘) 곧은 선으로라도 — check 가 결함으로 잡는다
      pts = [[cx(s), cy(s)], [cx(t), cy(t)]];
    } else {
      const chain = [];
      for (let st = found.st; st !== -1; st = prev[st]) chain.push(st);
      chain.reverse();
      const sl = startOf.get(chain[0]);
      const gp = chain.map((st) => { const p = st >> 2; return [X[p % nx], Y[(p / nx) | 0]]; });
      pts = [sl.p, ...gp, found.goal.sl.p];
      // 쓴 토막·점을 적어 둔다
      for (let a = 0; a + 1 < chain.length; a++) {
        const p1 = chain[a] >> 2, p2 = chain[a + 1] >> 2, i1 = p1 % nx, j1 = (p1 / nx) | 0, i2 = p2 % nx, j2 = (p2 / nx) | 0;
        if (j1 === j2) { const key = j1 * nx + Math.min(i1, i2); (useH.get(key) ?? useH.set(key, []).get(key)).push(e); }
        else { const key = Math.min(j1, j2) * nx + i1; (useV.get(key) ?? useV.set(key, []).get(key)).push(e); }
      }
      // 점 단위 사용(교차 판정용): 가로로 지나는 점은 useH 에, 세로로 지나는 점은 useV 에
      for (let a = 0; a < chain.length; a++) {
        const p = chain[a] >> 2, d = DIRS[chain[a] & 3];
        const m = d[1] === 0 ? ptH : ptV;
        (m.get(p) ?? m.set(p, []).get(p)).push(e);
      }
      for (const [bx, sl2] of [[s, sl], [t, found.goal.sl]]) { const key = `${bx.id}:${sl2.side}:${sl2.k}`; (slotUse.get(key) ?? slotUse.set(key, []).get(key)).push(e); }
    }
    routed.push({ e, pts: simplify(pts), label: null });
  }
  for (const r of routed) r.hits = segs(r.pts).reduce((a, [p, q]) => a + [...boxes.values()].filter((bx) => bx.id !== r.e.from && bx.id !== r.e.to && segHitsBox(p, q, bx, -1)).length, 0);
  L.edges = routed;
  const placed = [], said = new Set();
  for (const r of routed) if (r.e.label) {
    // 한 줄기로 모인 합류, 한 줄기에서 갈라지는 같은 라벨은 라벨을 한 번만(「협의」가 네 번 찍히지 않게)
    const k = r.e.to + '\u0001' + r.e.style + '\u0001' + r.e.label, k2 = 'from\u0001' + r.e.from + '\u0001' + r.e.style + '\u0001' + r.e.label;
    if (said.has(k) || said.has(k2)) continue; said.add(k); said.add(k2);
    r.label = placeLabel(L, r, placed);
    if (r.label.bad) L.bad = true;
    placed.push(r.label);
  }
  if (routed.some((r) => r.hits)) L.bad = true;
  // 뜻이 다른 선이 한 줄로 포개졌으면(경로 비용으로도 못 피했으면) 이 판은 버린다 — 간격을 넓힌 판·다른 배치로 간다
  for (let a = 0; a < routed.length && !L.bad; a++) for (let b = a + 1; b < routed.length && !L.bad; b++) {
    if (mayShare(routed[a].e, routed[b].e)) continue;
    for (const s of segs(routed[a].pts)) for (const t of segs(routed[b].pts)) if (overlapLen(s, t) > 4) L.bad = true;
  }
}

function simplify(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i], a = out.at(-1);
    if (Math.abs(p[0] - a[0]) < 0.01 && Math.abs(p[1] - a[1]) < 0.01) continue;
    if (out.length >= 2) {
      const z = out.at(-2);
      if ((Math.abs(z[0] - a[0]) < 0.01 && Math.abs(a[0] - p[0]) < 0.01) || (Math.abs(z[1] - a[1]) < 0.01 && Math.abs(a[1] - p[1]) < 0.01)) { out[out.length - 1] = p; continue; }
    }
    out.push(p);
  }
  return out;
}

// 여백 표지(<30일>) 자리 — 렌더러와 같은 식. 라벨이 이것을 덮으면 일수가 가려진다(행렬 견본 「10일」 실측).
export function noteRects(L) {
  const T = L.T, out = [];
  for (const b of L.boxes.values()) if (b.node.note) {
    const w = textWidth(b.node.note, T.labelSize) + 6, ty = b.y + T.labelSize * 0.95;
    out.push({ x: b.x - 6 - w, y: ty - T.labelSize * 0.75, w, h: T.labelSize * 1.5 });
  }
  return out;
}
const rectHit = (a, b, pad = 0) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
// 라벨은 상자·다른 라벨·다른 선을 덮지 않는 자리에만 놓는다(바탕을 까는 라벨이 선을 덮으면 선이 끊겨 보인다).
// 그런 자리가 없으면 bad 를 세워 바깥 layout 이 간격을 넓혀 다시 배치하게 한다.
function placeLabel(L, r, placed) {
  const { pts, e } = r, T = L.T, { lines, w, h } = labelBox(e, T);
  const fromDecision = L.boxes.get(e.from).node.shape === 'decision';
  const cands = [];
  segs(pts).forEach(([a, b], i) => {
    const vertical = isV([a, b]), len = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    if (len < 10) return;
    const near = fromDecision && i <= 1;
    const fr = near ? [0, 0.5, 0.25, 0.75] : [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9];
    for (const f of fr) for (const off of e.deadline ? [8, 15] : [5, 13]) {   // 기한 칩은 선에서 조금 더 띄운다
      const pref = (near && f === 0 ? 0 : 2) + Math.abs(f - 0.5) * 4 + (off > 5 ? 2 : 0);
      if (vertical) {
        const dir = Math.sign(b[1] - a[1]) || 1;
        const y = near && f === 0 ? (dir > 0 ? a[1] + 3 : a[1] - h - 3) : a[1] + (b[1] - a[1]) * f - h / 2;
        // 세로 구간은 선 오른쪽(다음 왼쪽) — 레퍼런스 도표의 관례
        cands.push({ x: a[0] + off, y, pref, len }, { x: a[0] - w - off, y, pref: pref + 1, len });
      } else {
        const dir = Math.sign(b[0] - a[0]) || 1;
        const x = near && f === 0 ? (dir > 0 ? a[0] + 5 : a[0] - w - 5) : a[0] + (b[0] - a[0]) * f - w / 2;
        cands.push({ x, y: a[1] - h - off + 3, pref, len }, { x, y: a[1] + off - 3, pref: pref + 1, len });
      }
    }
    // 마지막 수단: 선 위에 얹는다(제 선만 바탕으로 끊는다 — 다른 선·상자·라벨은 여전히 덮지 않는다).
    // 좁은 통로를 지나는 선(예: 열 머리띠 바로 아래)은 옆자리가 없어 간격을 마구 넓히던 것을 막는다.
    if (len > (vertical ? h : w) + 16) {
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      cands.push({ x: mx - w / 2, y: my - h / 2, pref: 5, len, onLine: true });
    }
  });
  const score = (c) => {
    const box = { x: c.x, y: c.y, w, h };
    let s = c.pref * 3 - Math.min(c.len, 200) / 25, hard = 0;
    for (const b of L.boxes.values()) if (b.node.shape !== 'cluster' && rectHit(box, b, 2)) hard++;
    for (const p of placed) if (rectHit(box, p, 2)) hard++;
    for (const nr of L._notes ?? (L._notes = noteRects(L))) if (rectHit(box, nr, 2)) hard++;
    for (const cl of L.clusters ?? []) if (rectHit(box, { x: cl.x, y: cl.y, w: cl.w, h: L.T.subSize * 1.9 })) hard++;
    for (const o of L.edges) { if (o === r && c.onLine) continue; for (const [a, b] of segs(o.pts)) if (segHitsBox(a, b, box, o === r ? -0.5 : 1)) hard++; }
    if (L.laneHead && box.y < 10 + L.laneHead + 2) hard++;
    return { s: s + hard * 1000, hard };
  };
  let best = null;
  for (const c of cands) { const v = score(c); if (!best || v.s < best.v.s) best = { c, v }; }
  if (!best) return { x: pts[0][0], y: pts[0][1], w, h, lines, bad: true };
  return { x: best.c.x, y: best.c.y, w, h, lines, bad: best.v.hard > 0 };
}

// ───────────────────────── 시간선 ─────────────────────────
// 시간선도 판면 폭에 맞춘다: 점 사이 간격을 판면에 맞게 줄이고, 그 간격에 안 들어가는 이름은 줄바꿈한다.
// 「축척 비례」: 점을 실제 시점에 놓는다. 모양은 모식축과 같다(이름은 점 위 가운데). 이름이 겹치면 축 아래로, 그래도 겹치면
// 한 줄 더 바깥으로 내고 짧은 지시선으로 잇는다. 나머지를 다 합친 것의 세 배를 넘는 공백 하나는 ≈ 로 줄인다.
// (날짜를 떼어 작은 굵은 줄로 얹고 이름을 깃발처럼 계단으로 쌓던 판은 사용자가 「이전이 더 낫다」고 했다, 2026-11-01.)
const DATE_HEAD = /^(\d{4})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})\.?(?=\s|$)/;
const OFFSET_HEAD = /^\+\s*(\d+(?:\.\d+)?)\s*(일|주|개월|년)(?=\s|$)/;
const UNIT_DAYS = { 일: 1, 주: 7, 개월: 30.4375, 년: 365.25 };
function eventTime(text) {
  let m;
  if ((m = DATE_HEAD.exec(text))) {
    const [y, mo, d] = m.slice(1).map(Number), t = Date.UTC(y, mo - 1, d);
    const back = new Date(t);
    if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) throw new Error(`도해 timeline: 없는 날짜 ${m[0]}`);
    return { t: t / 864e5, kind: 'date', head: m[0].trim(), rest: text.slice(m[0].length).trim() };
  }
  if ((m = OFFSET_HEAD.exec(text))) return { t: Number(m[1]) * UNIT_DAYS[m[2]], kind: 'offset', head: m[0].replace(/\s+/g, ''), rest: text.slice(m[0].length).trim() };
  return null;
}
export function spanText(days) {
  if (days >= 365) { const y = Math.floor(days / 365.25), mo = Math.round((days - y * 365.25) / 30.4375); return mo >= 12 ? `${y + 1}년` : `${y}년${mo ? ` ${mo}개월` : ''}`; }
  return days >= 60 ? `${Math.round(days / 30.4375)}개월` : `${Math.round(days)}일`;
}
function layoutTimeline(doc, T) {
  const fail = (m) => { throw new Error(`도해 timeline: ${m}`); };
  if (!doc.events.length) fail('점이 없습니다');
  const ids = new Set();
  for (const e of doc.events) { if (ids.has(e.id)) fail(`중복 점 ${e.id}`); ids.add(e.id); }
  for (const s of doc.spans) if (!ids.has(s.from) || !ids.has(s.to)) fail(`미정의 구간 ${s.from} ${s.to}`);
  const real = doc.scale === 'real';
  const ev = doc.events.map((e) => ({ ...e, tm: real ? eventTime(e.text) : null }));
  if (real) {
    if (!ev[0].tm && ev.slice(1).every((e) => e.tm?.kind === 'offset')) ev[0].tm = { t: 0, kind: 'offset' };   // 첫 점은 기산점(+0)
    if (ev.some((e) => !e.tm)) fail('「축척 비례」에는 점마다 날짜(2024. 9. 20.) 또는 기산점부터의 거리(+7일)를 이름 앞에 적습니다');
    if (new Set(ev.map((e) => e.tm.kind)).size > 1) fail('날짜와 기산점 거리(+7일)를 한 축에 섞지 않습니다');
    if (new Set(ev.map((e) => e.tm.t)).size < 2) fail('시점이 모두 같습니다');
  }
  const n = Math.max(1, ev.length - 1), x0 = 46;
  const maxW = T.maxWidth || Infinity;
  // 이름 앞의 날짜(2016. 7. · 2019. 5. 30. · +7일): 이름이 다 한 줄에 들면 「2020. 2. 4. 공포」 한 줄 그대로 두고(2026-11-01 사용자 선택),
  // 하나라도 줄을 바꿔야 하면 모든 점의 날짜를 제 줄에 두고 이름만 줄바꿈한다 — 「2019. 9. 연금」처럼 날짜가 이름과 한 줄에 섞여
  // 점마다 날짜 높이가 달라졌다(2026-11-06 사용자 「시간선 날짜가 잘 정렬되지 않았다」). 글꼴·크기·자리는 그대로(timeline-look).
  let split = false;
  const headOf = (s) => /^(?:\d{4}\s*\.\s*\d{1,2}\s*\.(?:\s*\d{1,2}\s*\.)?|\+\s*\d+(?:\.\d+)?\s*(?:일|주|개월|년))(?=\s|$)/.exec(s)?.[0];
  const linesOf = (e, w) => {
    const h = split ? headOf(e.text) : null, rest = h ? e.text.slice(h.length).trim() : e.text;
    return { t: h ? [h.trim(), ...(rest ? wrapBalanced(rest, T.size, w) : [])] : wrapBalanced(e.text, T.size, w), s: e.sub ? wrap(e.sub, T.subSize, w - 2) : [], dated: !!h };
  };
  const heightOf = (l) => l.t.length * T.size * 1.3 + l.s.length * T.subSize * 1.3;
  const widthOf = (l) => Math.max(8, ...l.t.map((s) => textWidth(s, T.size)), ...l.s.map((s) => textWidth(s, T.subSize)));
  let pts, W, breaks = [], footer = null;
  if (!real) {
    const want = Math.max(110, ...ev.map((e) => Math.max(textWidth(e.text, T.size), textWidth(e.sub, T.subSize)) + 26));
    const gap = Math.max(70, Math.min(want, (maxW - 2 * x0 - 6) / n));   // 축 양끝 여유 46px, 화살촉 몫 6px
    split = ev.some((e) => headOf(e.text)) && ev.some((e) => linesOf(e, gap - 12).t.length > 1);
    pts = ev.map((e, i) => ({ ...e, ...linesOf(e, gap - 12), x: x0 + i * gap, side: 'up', level: 0 }));
    // 긴 이름은 짧은 이웃이 남긴 폭을 빌린다 — 이웃 이름과 14px 이상 떨어지고, 축 양끝 여백을 넘지 않는 데까지(가운데 맞춤 그대로)
    pts.forEach((p, i) => {
      const room = (q, d) => (q ? d - widthOf(q) / 2 - 14 : x0 + 4);
      const half = Math.min(room(pts[i - 1], gap), room(pts[i + 1], gap), gap * 0.75);
      if (2 * half <= gap - 12) return;
      const wide = linesOf(p, 2 * half);
      if (wide.t.length < p.t.length) Object.assign(p, wide);
    });
    W = x0 * 2 + n * gap;
  } else {
    const order = ev.map((_, i) => i).sort((a, b) => ev[a].tm.t - ev[b].tm.t || a - b);
    const ts = order.map((i) => ev[i].tm.t), span = ts.at(-1) - ts[0], gaps = ts.slice(1).map((t, k) => t - ts[k]);
    const big = Math.max(...gaps), bk = gaps.indexOf(big), BREAK = 34;
    // 구간(7일 이내·90일 이내)이 그 공백을 건너면 줄이지 않는다 — 줄이면 짧은 구간이 긴 구간보다 길게 그려져 기한 비교가 거짓말이 된다
    const crossed = doc.spans.some((sp) => { const a = ev.find((e) => e.id === sp.from).tm.t, b = ev.find((e) => e.id === sp.to).tm.t; return Math.min(a, b) <= ts[bk] && Math.max(a, b) >= ts[bk + 1]; });
    // 줄이는 것은 나머지를 다 합친 것의 세 배를 넘는 공백뿐 — 30일 옆의 61일까지 줄이면 비례가 아니다
    if (ts.length >= 3 && big > span * 0.75 && !crossed) breaks = [{ k: bk, days: big }];
    split = ev.some((e) => linesOf(e, T.size * 8).t.length > 1);
    pts = ev.map((e) => ({ ...e, ...linesOf(e, T.size * 8), side: 'up', level: 0 }));
    W = Math.min(maxW, 760) - 8;   // normalize 가 오른쪽에 6px 를 더한다
    const avail = Math.max(80, W - 2 * x0 + 2);
    const kpx = (avail - BREAK * breaks.length) / (span - breaks.reduce((s, b) => s + b.days, 0));
    const xs = [x0];
    gaps.forEach((g, k) => xs.push(xs[k] + (breaks.some((b) => b.k === k) ? BREAK : g * kpx)));
    for (const b of breaks) b.x = (xs[b.k] + xs[b.k + 1]) / 2;
    order.forEach((i, j) => { pts[i].x = xs[j]; });
    // 자리: 위 0 → 아래 0 → 위 1 → 아래 1 … 같은 자리의 이름과 겹치지 않고, 안쪽 줄의 이름을 지시선이 지나지 않고,
    // 바깥 줄로 나간 남의 지시선을 덮지 않는 첫 자리. 이름은 늘 점 위(아래) 가운데 — 판면 끝에서만 안으로 민다.
    const placed = [];
    for (const i of order) {
      const p = pts[i], w = widthOf(p) + 10;
      const x1 = Math.max(2, Math.min(W - 2 - w, p.x - w / 2)), x2 = x1 + w;
      let spot = null;
      for (let level = 0; level < 5 && !spot; level++) for (const side of ['up', 'down']) {
        const clash = placed.some((o) => o.side === side && ((o.level === level && x1 < o.x2 && x2 > o.x1)
          || (o.level < level && p.x >= o.x1 - 2 && p.x <= o.x2 + 2) || (o.level > level && o.px >= x1 - 2 && o.px <= x2 + 2)));
        if (!clash) { spot = { side, level }; break; }
      }
      spot ??= { side: 'up', level: 5 };
      Object.assign(p, spot, { cx: (x1 + x2) / 2 });
      placed.push({ ...spot, x1, x2, px: p.x });
    }
  }
  const rowH = Math.max(...pts.map(heightOf)) + 10;
  const ups = pts.filter((p) => p.side === 'up'), downs = pts.filter((p) => p.side === 'down');
  // 날짜가 있는 위쪽 이름은 윗줄(날짜)을 한 높이에 맞춘다 — 같은 층의 가장 높은 이름에 맞춰 짧은 이름은 아래가 빈다
  const upH = (p) => (p.dated ? Math.max(...ups.filter((o) => o.dated && o.level === p.level).map(heightOf)) : heightOf(p));
  const axisY = (ups.length ? Math.max(...ups.map((p) => p.level * rowH + upH(p))) : 0) + 22;
  for (const p of pts) {
    p.y = axisY; p.cx ??= p.x;
    if (p.side === 'up') p.base = axisY - 12 - p.level * rowH - (upH(p) - heightOf(p));   // 위: 마지막 줄의 글자 바닥선(날짜 줄 맞춤만큼 위로)
    else p.top = axisY + 12 + p.level * rowH;                           // 아래: 첫 줄의 윗단
  }
  const boxes = new Map(pts.map((p, i) => {
    const h = heightOf(p), w = widthOf(p);
    const y = p.side === 'up' ? p.base - h + T.size * .3 : p.top;
    return [p.id, { id: p.id, node: { id: p.id, text: p.text, basis: p.sub, shape: 'step', em: p.em }, x: p.cx - w / 2, y, w, h, textLines: p.t, basisLines: p.s, row: p.level, col: i }];
  }));
  // 지시선: 바깥 줄로 나간 이름만
  const leaders = pts.filter((p) => p.level > 0).map((p) => {
    const b = boxes.get(p.id);
    return p.side === 'up' ? { id: p.id, x: p.x, y1: axisY - 6, y2: b.y + b.h + 1 } : { id: p.id, x: p.x, y1: axisY + 6, y2: b.y - 1 };
  });
  const below = downs.length ? Math.max(...downs.map((p) => boxes.get(p.id).y + heightOf(p))) - axisY + 6 : 0;
  const rows = [], edges = [];
  for (const sp of doc.spans) {
    const a = pts.find((p) => p.id === sp.from), b = pts.find((p) => p.id === sp.to), x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x);
    let row = 0; while ((rows[row] ?? []).some(([p, q]) => x1 < q - 1 && x2 > p + 1)) row++;
    (rows[row] ??= []).push([x1, x2]); const y = axisY + below + 24 + row * 26;
    const e = { ...sp, style: 'plain', deadline: true }, lb = { lines: [sp.label], w: textWidth(sp.label, T.labelSize) + 14, h: T.labelSize * 1.55 };
    edges.push({ e, pts: [[x1, y - 7], [x1, y], [x2, y], [x2, y - 7]], hits: 0, label: { ...lb, x: (x1 + x2 - lb.w) / 2, y: y - lb.h / 2 } });
  }
  let H = axisY + below + 34 + rows.length * 26;
  if (real) {
    const note = '간격은 실제 기간에 비례' + (breaks.length ? ` · ≈ 은 줄여 그린 ${spanText(breaks[0].days)}` : '');    footer = { lines: wrap(note, T.subSize, W - 20), x: 10, y: H - 8 };
    H += footer.lines.length * T.subSize * 1.35 + 4;
  }
  const L = { doc, T, timeline: true, real, pts, axisY, W, H, edges, boxes, leaders, breaks, footer, clusters: [], X: [], Y: [], colW: [], rowH: [] };
  normalize(L);
  if (L.dx || L.dy) {
    const dx = L.dx ?? 0, dy = L.dy ?? 0;
    for (const p of pts) { p.x += dx; p.cx += dx; p.y += dy; if (p.base != null) p.base += dy; if (p.top != null) p.top += dy; }
    for (const ld of leaders) { ld.x += dx; ld.y1 += dy; ld.y2 += dy; }
    for (const b of breaks) b.x += dx;
    if (footer) { footer.x += dx; footer.y += dy; }
    L.axisY += dy;
  }
  return L;
}

// ───────────────────────── SVG ─────────────────────────
let svgSeq = 0;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r1 = (v) => Math.round(v * 10) / 10;
// sub: 인포그래픽 판이 다른 도해(막대·흐름 …)를 같은 엔진으로 그려 끼울 때 쓴다
function helpers() { return { textWidth, wrap, esc, r1, rectHit, nextId: () => ++svgSeq, sub: { renderSVG, check } }; }
function proEngine(doc) {
  if (doc.pro === 'chart') return { layout: layoutChart, render: renderChart, check: checkChart, geometry: geometryChart };
  if (doc.pro === 'map') return { layout: layoutMap, render: renderMap, check: checkMap, geometry: geometryMap };
  if (doc.pro === 'uml') return { layout: layoutUml, render: renderUml, check: checkUml, geometry: geometryUml };
  if (doc.pro === 'nest') return { layout: layoutNest, render: renderNest, check: checkNest, geometry: geometryNest };
  if (doc.pro === 'info') return { layout: layoutInfo, render: renderInfo, check: checkInfo, geometry: geometryInfo };
  throw new Error(`지원하지 않는 도해 엔진: ${doc.pro}`);
}

function roundedPath(pts, r) {
  let d = `M${r1(pts[0][0])},${r1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, c, n] = [pts[i - 1], pts[i], pts[i + 1]];
    const d1 = Math.hypot(c[0] - p[0], c[1] - p[1]), d2 = Math.hypot(n[0] - c[0], n[1] - c[1]);
    if (!d1 || !d2) continue;
    const rr = Math.min(r, d1 / 2, d2 / 2);
    const a = [c[0] - ((c[0] - p[0]) / d1) * rr, c[1] - ((c[1] - p[1]) / d1) * rr];
    const b = [c[0] + ((n[0] - c[0]) / d2) * rr, c[1] + ((n[1] - c[1]) / d2) * rr];
    d += ` L${r1(a[0])},${r1(a[1])} Q${r1(c[0])},${r1(c[1])} ${r1(b[0])},${r1(b[1])}`;
  }
  const z = pts.at(-1);
  return d + ` L${r1(z[0])},${r1(z[1])}`;
}

function nodeStyle(T, n) { return n.em ? T.em : T[n.shape] ?? T.step; }

function drawNode(T, b, laneFill) {
  const n = b.node; let st = nodeStyle(T, n);
  if (laneFill && n.shape === 'step' && !n.em) st = { ...st, fill: laneFill };
  const sw = st.sw ?? T.strokeW, stroke = st.stroke === 'none' || !sw ? 'none' : st.stroke;
  let shape;
  if (n.shape === 'decision') {
    const k = Math.min(12, b.h / 2);
    shape = `<path d="M${r1(b.x + k)},${r1(b.y)} H${r1(b.x + b.w - k)} L${r1(b.x + b.w)},${r1(b.y + b.h / 2)} L${r1(b.x + b.w - k)},${r1(b.y + b.h)} H${r1(b.x + k)} L${r1(b.x)},${r1(b.y + b.h / 2)} Z" fill="${st.fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  } else {
    const r = n.shape === 'end' ? Math.min(b.h / 2, 16) : T.radius;   // 여러 줄 종결 상자가 동그라미가 되지 않게
    shape = `<rect x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(b.h)}" rx="${r1(Math.min(r, b.h / 2))}" fill="${st.fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  }
  const strong = n.shape === 'head' || n.shape === 'end' || n.em;
  const lines = [...b.textLines.map((l) => [l, T.size, st.text, strong ? 700 : 400]),
    ...b.basisLines.map((l) => [l, T.subSize, n.shape === 'head' || n.shape === 'end' ? st.text : T.sub, 400])];
  const total = b.textLines.length * T.size * T.lineH + b.basisLines.length * T.subSize * T.lineH + (b.basisLines.length ? 3 : 0);
  let y = b.y + (b.h - total) / 2, out = '';
  lines.forEach(([l, sz, col, wt], i) => {
    if (i === b.textLines.length && b.basisLines.length) y += 3;
    y += sz * T.lineH;
    out += `<text x="${r1(b.x + b.w / 2)}" y="${r1(y - sz * (T.lineH - 1) / 2 - sz * 0.18)}" font-size="${sz}" fill="${col}" font-weight="${wt}"${col === T.sub || (sz === T.subSize && strong) ? ' opacity="0.92"' : ''} text-anchor="middle">${esc(l)}</text>`;
  });
  return `<g data-id="${esc(n.id)}">${shape}${out}</g>`;
}

function drawLabel(T, r) {
  const lb = r.label, D = T.deadline, dl = r.e.deadline;
  let s = dl ? `<rect x="${r1(lb.x)}" y="${r1(lb.y)}" width="${r1(lb.w)}" height="${r1(lb.h)}" rx="${r1(Math.min(lb.h / 2, 9))}" fill="${D.fill}" stroke="${D.stroke}" stroke-width="0.8"/>`
    : `<rect x="${r1(lb.x)}" y="${r1(lb.y)}" width="${r1(lb.w)}" height="${r1(lb.h)}" fill="${T.bg}"/>`; // 바탕을 깔아 선이 글자를 지나가지 않게
  lb.lines.forEach((l, i) => {
    const y = r1(lb.y + 2.5 + T.labelSize * 1.32 * i + T.labelSize * 1.02);
    // 기한 칩은 글자를 칩 가운데에 둔다 — 글자 폭 추정이 실제(나눔고딕)보다 넓어 왼쪽 정렬이면 오른쪽이 비어 보였다(사용자 지적)
    s += dl ? `<text x="${r1(lb.x + lb.w / 2)}" y="${y}" font-size="${T.labelSize}" fill="${D.text}" font-weight="700" text-anchor="middle">${esc(l)}</text>`
      : `<text x="${r1(lb.x + 3)}" y="${y}" font-size="${T.labelSize}" fill="${T.sub}">${esc(l)}</text>`;
  });
  return s;
}

export function renderSVG(src, opt = {}) {
  const doc = typeof src === 'string' ? parse(src) : src;
  const L = fitLayout(doc, themeOf(doc, opt)), T = L.T;
  if (doc.pro) return proEngine(doc).render(L, helpers());
  if (L.special) return renderSpecial(L);
  if (L.timeline) return renderTimeline(L);
  let s = '';
  const ox = 10 + (L.dx ?? 0), oy = 10 + (L.dy ?? 0);   // normalize() 가 옮긴 만큼 머리띠·띠 머리칸도 옮긴다
  // 레인: 머리띠 + 옅은 줄무늬
  if (L.doc.lanes.length) {
    L.laneSpans.forEach((ln, i) => {
      const a = ln.start, z = ln.start + ln.n - 1;   // 열이 하위 칸을 여럿 가지면 그 칸들을 모두 덮는다
      if (!L.LR) {
        const x = L.X[a] - L.lanePad, x2 = L.X[z] + L.colW[z] + L.lanePad;   // 상자를 가운데 두고 양쪽 같은 폭
        const top = oy, hh = L.laneHead;
        const bandW = x2 - x;
        const maxTextW = Math.max(10, bandW - 8);
        const tw = textWidth(ln.label, T.size);
        const fs = tw > maxTextW ? Math.max(6.5, +(T.size * (maxTextW / tw)).toFixed(1)) : T.size;
        s += `<rect x="${r1(x)}" y="${top + hh}" width="${r1(x2 - x)}" height="${r1(L.H - top - hh)}" fill="${T.lane.stripe[i % 2]}"/>`;
        s += `<rect x="${r1(x + 1)}" y="${top}" width="${r1(x2 - x - 2)}" height="${r1(hh)}" rx="${T.radius}" fill="${T.lane.band}"/>`;
        s += `<text x="${r1((x + x2) / 2)}" y="${r1(top + hh / 2 + fs * 0.36)}" font-size="${fs}" font-weight="700" fill="${T.lane.text}" text-anchor="middle">${esc(ln.label)}</text>`;
      } else {
        const y = L.Y[a] - L.rowPad, y2 = L.Y[z] + L.rowH[z] + L.rowPad;
        const maxTextW = 54;
        const tw = textWidth(ln.label, T.size * 0.92);
        const fs = tw > maxTextW ? Math.max(6.5, +(T.size * 0.92 * (maxTextW / tw)).toFixed(1)) : +(T.size * 0.92).toFixed(1);
        s += `<rect x="${r1(ox)}" y="${r1(y)}" width="${r1(L.W - ox)}" height="${r1(y2 - y)}" fill="${T.lane.stripe[i % 2]}"/>`;
        s += `<rect x="${r1(ox)}" y="${r1(y + 1)}" width="62" height="${r1(y2 - y - 2)}" rx="${T.radius}" fill="${T.lane.band}"/>`;
        s += `<text x="${r1(ox + 31)}" y="${r1((y + y2) / 2 + fs * 0.36)}" font-size="${fs}" font-weight="700" fill="${T.lane.text}" text-anchor="middle">${esc(ln.label)}</text>`;
      }
    });
    if (!L.LR && T.lane.rule !== 'none') s += `<line x1="${r1(ox - 6)}" x2="${r1(L.W)}" y1="${r1(oy)}" y2="${r1(oy)}" stroke="${T.lane.rule}" stroke-width="1.4"/><line x1="${r1(ox - 6)}" x2="${r1(L.W)}" y1="${r1(oy + L.laneHead)}" y2="${r1(oy + L.laneHead)}" stroke="${T.lane.rule}" stroke-width="0.8"/>`;
  }
  // 행 띠: 왼쪽 머리칸 + 띠 사이 가는 선(행렬 도표)
  if (L.bandSpans) {
    const top = (b) => L.Y[b.start] - L.rowPad, bot = (b) => L.Y[b.start + b.n] - L.gapY + L.rowPad;   // 띠도 상자 위아래 같은 폭, 띠 사이 가는 선은 통로 가운데
    L.bandSpans.forEach((b, i) => {
      const y1 = top(b), y2 = bot(b);
      s += `<rect x="${r1(ox)}" y="${r1(y1 + 1)}" width="${r1(L.bandW)}" height="${r1(y2 - y1 - 2)}" rx="${T.radius}" fill="${T.lane.band}"/>`;
      s += `<text x="${r1(ox + L.bandW / 2)}" y="${r1((y1 + y2) / 2 + T.size * 0.36)}" font-size="${T.size}" font-weight="700" fill="${T.lane.text}" text-anchor="middle">${esc(b.label)}</text>`;
      if (i > 0) s += `<line x1="${r1(ox)}" x2="${r1(L.W)}" y1="${r1(L.Y[b.start] - L.gapY / 2)}" y2="${r1(L.Y[b.start] - L.gapY / 2)}" stroke="${T.lineWeak}" stroke-width="0.6" stroke-dasharray="2 2"/>`;
    });
  }
  // 여백 표지(<30일>): 노드 높이에 맞춰 왼쪽 여백에 오른쪽 정렬
  if (L.noteW) {
    // 표지는 제 상자 바로 왼쪽에 — 여백 끝에 모아 두면 둘째 열 상자의 일수가 어느 상자 것인지 흐려진다
    for (const b of L.boxes.values()) if (b.node.note) {
      const w = textWidth(b.node.note, T.labelSize) + 6, x = b.x - 6;
      const ty = b.y + T.labelSize * 0.95;   // 상자 윗단에 맞춘다 — 가운데로는 옆구리로 들어오는 선이 지나간다
      s += `<rect x="${r1(x - w)}" y="${r1(ty - T.labelSize * 0.75)}" width="${r1(w)}" height="${r1(T.labelSize * 1.5)}" fill="${T.bg}"/>`;
      s += `<text x="${r1(x - 3)}" y="${r1(ty + T.labelSize * 0.36)}" font-size="${T.labelSize}" font-weight="700" fill="${T.ink}" text-anchor="end">${esc(b.node.note)}</text>`;
    }
  }
  // 묶음 테두리
  for (const c of L.clusters) {
    s += `<rect x="${r1(c.x)}" y="${r1(c.y)}" width="${r1(c.w)}" height="${r1(c.h)}" rx="${T.radius + 2}" fill="${T.group.fill}" stroke="${T.group.stroke}" stroke-width="0.9" stroke-dasharray="4 3"/>`;
    s += `<text x="${r1(c.x + 10)}" y="${r1(c.y + T.subSize * 1.35)}" font-size="${T.subSize}" font-weight="700" fill="${T.group.text}">${esc(c.label)}</text>`;
  }
  // 화살촉 id 는 SVG 마다 달라야 한다 — 한 HTML 에 도표가 여럿이면 첫 정의가 모두를 덮는다(실측).
  // 크기는 선 굵기와 무관하게 고정(userSpaceOnUse) — 굵은 선에서 화살촉이 부풀지 않게.
  const P = 'dh' + (++svgSeq) + '_', ah = T.lineW > 1.2 ? 8 : 7;
  const mk = (id, col) => `<marker id="${P}${id}" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="${ah}" markerHeight="${ah}" orient="auto-start-reverse"><path d="M0,0.8 L10,5 L0,9.2 z" fill="${col}"/></marker>`;
  s = `<defs>${mk('ah', T.line)}${mk('ahw', T.lineWeak)}${mk('ahb', T.strong)}</defs>` + s;
  for (const r of L.edges) {
    const st = r.e.style, col = st === 'dash' ? T.lineWeak : st === 'bold' ? T.strong : T.line;
    s += `<path data-e="${doc.edges.indexOf(r.e)}" d="${roundedPath(r.pts, 5)}" fill="none" stroke="${col}" stroke-width="${st === 'bold' ? T.boldW : T.lineW}"${st === 'dash' ? ' stroke-dasharray="4 3"' : ''}${st === 'plain' ? '' : ` marker-end="url(#${P}${st === 'dash' ? 'ahw' : st === 'bold' ? 'ahb' : 'ah'})"${st === 'both' ? ` marker-start="url(#${P}ah)"` : ''}`}/>`;
  }
  const laneFill = (b) => (T.laneFills && b.node.lane ? T.laneFills[L.doc.lanes.findIndex((l) => l.id === b.node.lane) % T.laneFills.length] : null);
  for (const b of L.boxes.values()) if (b.node.shape !== 'cluster') s += drawNode(T, b, laneFill(b));
  for (const r of L.edges) if (r.label) s += drawLabel(T, r);
  const W = Math.ceil(L.W), H = Math.ceil(L.H);   // normalize() 가 선·라벨·바깥 통로까지 담아 둔 크기
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${esc(T.font)}">${s}</svg>`;
}

function renderTimeline(L) {
  const { T, pts, axisY, doc } = L;
  const P = 'dh' + (++svgSeq) + '_';
  let s = `<defs><marker id="${P}ah" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0.8 L10,5 L0,9.2 z" fill="${T.line}"/></marker></defs>`;
  const xs = pts.map((p) => p.x), ax1 = Math.min(...xs) - 30, ax2 = Math.max(...xs) + 36;
  s += `<line x1="${r1(ax1)}" x2="${r1(ax2)}" y1="${r1(axisY)}" y2="${r1(axisY)}" stroke="${T.line}" stroke-width="${T.lineW * 1.2}" marker-end="url(#${P}ah)"/>`;
  // 줄여 그린 공백: 축을 끊고 빗금 두 줄(≈)
  for (const b of L.breaks ?? []) s += `<rect x="${r1(b.x - 5)}" y="${r1(axisY - 4)}" width="10" height="8" fill="${T.bg}"/><path d="M${r1(b.x - 7)},${r1(axisY + 5)} L${r1(b.x - 3)},${r1(axisY - 5)} M${r1(b.x + 3)},${r1(axisY + 5)} L${r1(b.x + 7)},${r1(axisY - 5)}" stroke="${T.line}" stroke-width="${T.lineW * 1.2}" fill="none"/>`;
  for (const ld of L.leaders ?? []) s += `<line x1="${r1(ld.x)}" x2="${r1(ld.x)}" y1="${r1(ld.y1)}" y2="${r1(ld.y2)}" stroke="${T.lineWeak}" stroke-width="0.6"/>`;
  pts.forEach((p) => {
    const col = p.em ? T.strong : T.line;
    s += `<circle cx="${r1(p.x)}" cy="${r1(axisY)}" r="${p.em ? 5 : 4}" fill="${p.em ? T.strong : T.bg}" stroke="${col}" stroke-width="1.4"/>`;
    // 이름(굵게)과 보조(회색): 위쪽 이름은 축에서부터 위로, 아래쪽 이름은 축에서부터 아래로 쌓는다
    const put = (l, y, size, fill, weight) => { s += `<text x="${r1(p.cx)}" y="${r1(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="middle">${esc(l)}</text>`; };
    if (p.side === 'down') {
      let y = p.top;
      for (const l of p.t) { y += T.size * 1.3; put(l, y - T.size * .3, T.size, T.ink, p.em ? 700 : 400); }
      for (const l of p.s) { y += T.subSize * 1.3; put(l, y - T.subSize * .3, T.subSize, T.sub, 400); }
    } else {
      let y = p.base;
      for (const l of [...p.s].reverse()) { put(l, y, T.subSize, T.sub, 400); y -= T.subSize * 1.3; }
      for (const l of [...p.t].reverse()) { put(l, y, T.size, T.ink, p.em ? 700 : 400); y -= T.size * 1.3; }
    }
  });
  if (L.footer) L.footer.lines.forEach((l, k) => { s += `<text x="${r1(L.footer.x)}" y="${r1(L.footer.y + k * T.subSize * 1.35)}" font-size="${T.subSize}" fill="${T.sub}">${esc(l)}</text>`; });
  // 기간 괄호는 배치가 정한 줄(L.edges)에 그린다 — 축 아래로 비킨 이름이 있으면 그 아래로 내려가 있다
  const D = T.deadline;
  for (const r of L.edges) {
    const [[x1], [, y], [x2]] = r.pts, lb = r.label;
    s += `<path d="M${r1(x1)},${r1(y - 7)} V${r1(y)} H${r1(x2)} V${r1(y - 7)}" fill="none" stroke="${D.stroke}" stroke-width="1"/>`;
    s += `<rect x="${r1(lb.x)}" y="${r1(lb.y)}" width="${r1(lb.w)}" height="${r1(lb.h)}" rx="${r1(lb.h / 2)}" fill="${D.fill}" stroke="${D.stroke}" stroke-width="0.8"/>`;
    s += `<text x="${r1(lb.x + lb.w / 2)}" y="${r1(y + T.labelSize * 0.36)}" font-size="${T.labelSize}" font-weight="700" fill="${D.text}" text-anchor="middle">${esc(r.e.label)}</text>`;
  }
  const H = L.H;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(L.W)}" height="${H}" viewBox="0 0 ${Math.ceil(L.W)} ${H}" font-family="${esc(T.font)}">${s}</svg>`;
}

// ───────────────────────── 편집기용 기하 ─────────────────────────
// 끌어 놓기 편집기가 떨어진 자리를 격자 칸(=행,열)으로 바꾸는 데 쓴다. 행·열은 배치 공간(TB: 행=단계, LR: 행=단계가 가로).
function specialShapes(L) {
  if (['cycle','mindmap'].includes(L.doc.kind)) return [...L.boxes.values()].map(b=>({id:b.id,type:L.doc.kind==='cycle'?'ellipse':'rect',x:b.x,y:b.y,w:b.w,h:b.h,cx:cx(b),cy:cy(b),rx:b.w/2,ry:b.h/2}));
  return L.special.shapes;
}
function specialLines(T,b,role=b.node?.role) {
  const secondary=role==='footer'||b.id?.startsWith('__'), axisName=/^__[xy]_name$/.test(b.id??'');
  return [...b.textLines.map(text=>({text,size:secondary?T.subSize:T.size,color:role==='root'?T.head.text:secondary&&!axisName?T.sub:T.ink,weight:['set','quadrant','root'].includes(role)||axisName?700:400})),...b.basisLines.map(text=>({text,size:T.subSize,color:T.sub,weight:400}))];
}
function specialText(T,b,role) {
  const lines=specialLines(T,b,role);
  const height=lines.reduce((s,l)=>s+l.size*T.lineH,0)+(b.basisLines.length?3:0);
  let y=b.y+(b.h-height)/2;
  return lines.map((l,i)=>{y+=l.size*T.lineH;return `<text x="${r1(b.x+b.w/2)}" y="${r1(y-l.size*.25)}" text-anchor="middle" font-size="${l.size}" font-weight="${l.weight}" fill="${l.color}">${esc(l.text)}</text>`}).join('');
}
function specialTextBounds(T,b) {
  const lines=specialLines(T,b);
  const height=lines.reduce((sum,l)=>sum+l.size*T.lineH,0)+(b.basisLines.length?3:0);
  const width=Math.max(0,...lines.map(l=>textWidth(l.text,l.size)));
  return {x:b.x+(b.w-width)/2,y:b.y+(b.h-height)/2,w:width,h:height};
}
function renderSpecial(L) {
  const {T}=L, marker='dhs'+(++svgSeq);
  let s=`<defs><marker id="${marker}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,1 L10,5 L0,9 z" fill="${T.line}"/></marker></defs>`;
  for(const shape of specialShapes(L)){
    const venn=L.doc.kind==='venn',root=L.doc.kind==='mindmap'&&shape.id===L.special.root;
    // 벤의 원은 옅은 먹을 겹쳐 칠한다 — 겹친 영역일수록 진해져 공통 영역이 면으로 읽힌다(흰 면은 겹침을 지웠다)
    const attrs=`fill="${venn?'#000000':root?T.head.fill:T.step.fill}" fill-opacity="${venn?.045:1}" stroke="${venn?T.line:root?T.head.stroke:T.step.stroke}" stroke-width="${venn?T.lineW:T.strokeW}"`;
    if(shape.type==='polygon')s+=`<polygon points="${shape.points.map(p=>p.map(r1).join(',')).join(' ')}" ${attrs}/>`;
    else if(shape.type==='ellipse')s+=`<ellipse cx="${r1(shape.cx)}" cy="${r1(shape.cy)}" rx="${r1(shape.rx)}" ry="${r1(shape.ry)}" ${attrs}/>`;
    else s+=`<rect x="${r1(shape.x)}" y="${r1(shape.y)}" width="${r1(shape.w)}" height="${r1(shape.h)}" rx="${T.radius}" ${attrs}/>`;
  }
  for(const axis of L.special.axes)s+=`<path d="M${axis.from.join(',')} L${axis.to.join(',')}" fill="none" stroke="${T.line}" stroke-width="${T.lineW}" marker-end="url(#${marker})"/>`;   // 낮음 → 높음 방향
  for(const edge of L.edges){
    const [a,z]=[edge.pts[0],edge.pts.at(-1)];
    const d=edge.arc?`M${a.map(r1).join(',')} A${r1(edge.arc.r)},${r1(edge.arc.r)} 0 0 1 ${z.map(r1).join(',')}`:edge.pts.map((p,i)=>(i?'L':'M')+p.map(r1).join(',')).join(' ');
    s+=`<path d="${d}" fill="none" stroke="${T.line}" stroke-width="${T.lineW}"${L.doc.kind==='cycle'?` marker-end="url(#${marker})"`:''}/>`;
  }
  for(const b of L.boxes.values())s+=specialText(T,b,L.doc.kind==='mindmap'&&b.id===L.special.root?'root':undefined);
  if(L.special.footer)s+=specialText(T,{...L.special.footer,textLines:[L.special.footer.text],basisLines:[]},'footer');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(L.W)}" height="${Math.ceil(L.H)}" viewBox="0 0 ${Math.ceil(L.W)} ${Math.ceil(L.H)}" font-family="${esc(T.font)}">${s}</svg>`;
}
function drawioSpecial(L) {
  const {T}=L;
  let cells='<mxCell id="0"/><mxCell id="1" parent="0"/>';
  const vertex=(id,value,style,x,y,w,h)=>{cells+=`<mxCell id="${esc(id)}" value="${esc(value)}" style="${style};fontFamily=NanumGothic;fontSize=${T.size};whiteSpace=wrap;html=0;" vertex="1" parent="1"><mxGeometry x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" as="geometry"/></mxCell>`};
  const graph=['cycle','mindmap'].includes(L.doc.kind);
  for(const shape of specialShapes(L)){
    let x=shape.x,y=shape.y,w=shape.w,h=shape.h,style=shape.type==='ellipse'?'ellipse':'rounded=1';
    if(shape.type==='ellipse'){x=shape.cx-shape.rx;y=shape.cy-shape.ry;w=2*shape.rx;h=2*shape.ry}
    if(shape.type==='polygon'){
      x=Math.min(...shape.points.map(p=>p[0]));y=Math.min(...shape.points.map(p=>p[1]));w=Math.max(...shape.points.map(p=>p[0]))-x;h=Math.max(...shape.points.map(p=>p[1]))-y;
      const top=shape.points[1][0]-shape.points[0][0],bottom=shape.points[2][0]-shape.points[3][0];style=`shape=trapezoid;direction=${top<bottom?'north':'south'};size=${Math.abs(top-bottom)/(2*w)}`;
    }
    const node=L.boxes.get(shape.id)?.node;
    vertex(graph?'n_'+shape.id:'shape_'+shape.id,graph?node.text+(node.basis?'\n'+node.basis:''):'',`${style};fillColor=${T.step.fill};strokeColor=${T.step.stroke};${L.doc.kind==='venn'?'fillOpacity=6;':''}`,x,y,w,h);
  }
  if(!graph)for(const b of L.boxes.values())vertex('n_'+b.id,b.node.text+(b.node.basis?'\n'+b.node.basis:''),'text;fillOpacity=0;strokeOpacity=0',b.x,b.y,b.w,b.h);
  const line=(id,pts,more='')=>{cells+=`<mxCell id="${id}" style="endArrow=${L.doc.kind==='cycle'?'block':'none'};strokeColor=${T.line};${more}" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${r1(pts[0][0])}" y="${r1(pts[0][1])}" as="sourcePoint"/><mxPoint x="${r1(pts.at(-1)[0])}" y="${r1(pts.at(-1)[1])}" as="targetPoint"/></mxGeometry></mxCell>`};
  L.special.axes.forEach((a,i)=>line('axis_'+i,[a.from,a.to]));
  L.edges.forEach((edge,i)=>{
    line('e'+i,edge.pts);
    cells=cells.replace(`id="e${i}" style=`,`id="e${i}" source="n_${esc(edge.e.from)}" target="n_${esc(edge.e.to)}" style=`);
  });
  if(L.special.footer){const f=L.special.footer;vertex('schematic_note',f.text,'text;fillOpacity=0;strokeOpacity=0',f.x,f.y,f.w,f.h)}
  return `<mxfile host="dohae"><diagram name="도해"><mxGraphModel dx="0" dy="0" grid="1" page="0"><root>${cells}</root></mxGraphModel></diagram></mxfile>`;
}

export function geometry(src, opt = {}) {
  const doc = typeof src === 'string' ? parse(src) : src;
  const L = fitLayout(doc, themeOf(doc, opt));
  if (doc.pro) return { kind: doc.kind, pro: doc.pro, W: L.W, H: L.H, X: L.X || [], Y: L.Y || [], colW: L.colW || [], rowH: L.rowH || [], nodes: [], edges: [], drawioMode: 'svg-wrapper', ...proEngine(doc).geometry(L, helpers()) };
  return { kind: doc.kind, placement: doc.placement, LR: L.LR, X: L.X, Y: L.Y, colW: L.colW, rowH: L.rowH, gapX: L.gapX, gapY: L.gapY, W: L.W, H: L.H,
    ...(L.timeline ? { axis: [[Math.min(...L.pts.map((p) => p.x)) - 30, L.axisY], [Math.max(...L.pts.map((p) => p.x)) + 36, L.axisY]], scale: L.real ? 'real' : 'schematic', breaks: L.breaks, leaders: L.leaders,
      events: L.pts.map((p) => ({ id: p.id, x: p.x, y: p.y, r: p.em ? 5 : 4, side: p.side, level: p.level, ...(p.tm ? { days: p.tm.t } : {}) })) } : {}),
    ...(L.special?{shapes:specialShapes(L),axes:L.special.axes,axisLabels:[...L.boxes.values()].filter(b=>b.id.startsWith('__')).map(b=>({id:b.id,text:b.node.text,x:b.x,y:b.y,w:b.w,h:b.h,textBounds:specialTextBounds(L.T,b)})),sets:L.special.sets,regions:L.special.regions,root:L.special.root,schematic:true}:{}),
    edges: L.edges.map((r) => ({ from: r.e.from, to: r.e.to, style: r.e.style, pts: r.pts, label: r.label })),
    nodes: [...L.boxes.values()].filter((b) => b.node.shape !== 'cluster' && !b.inner && !(L.special && b.id.startsWith('__'))).map((b) => ({ id: b.id, row: b.row, col: b.col, x: b.x, y: b.y, w: b.w, h: b.h })) };
}

// ───────────────────────── draw.io ─────────────────────────
// 배치 결과를 mxGraph XML 로 옮긴다. 연결선은 도형에 붙어(source/target) 있어 draw.io 에서 상자를 옮겨도 따라간다.
export function toDrawio(src, opt = {}) {
  const doc = typeof src === 'string' ? parse(src) : src;
  const L = fitLayout(doc, themeOf(doc, opt)), T = L.T;
  if (doc.pro === 'nest') return drawioNest(L, helpers());
  if (doc.pro === 'info') return drawioInfo(L, helpers());
  if (doc.pro) {
    const svg = proEngine(doc).render(L, helpers());
    const uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    return `<mxfile><diagram name="${doc.kind} (SVG wrapper)"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="diagram" value="" style="shape=image;image=${esc(uri)};aspect=fixed;" vertex="1" parent="1"><mxGeometry x="0" y="0" width="${L.W}" height="${L.H}" as="geometry"/></mxCell></root></mxGraphModel></diagram></mxfile>`;
  }
  if(L.special)return drawioSpecial(L);
  const font = 'NanumGothic';
  let cells = '<mxCell id="0"/><mxCell id="1" parent="0"/>';
  if (L.timeline) {
    cells += `<mxCell id="time_axis" style="endArrow=block;strokeColor=${T.line};" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${r1(Math.min(...L.pts.map((p) => p.x)) - 30)}" y="${r1(L.axisY)}" as="sourcePoint"/><mxPoint x="${r1(Math.max(...L.pts.map((p) => p.x)) + 36)}" y="${r1(L.axisY)}" as="targetPoint"/></mxGeometry></mxCell>`;
    L.leaders.forEach((ld, i) => { cells += `<mxCell id="leader_${i}" style="endArrow=none;strokeColor=${T.lineWeak};strokeWidth=0.6;" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${r1(ld.x)}" y="${r1(ld.y1)}" as="sourcePoint"/><mxPoint x="${r1(ld.x)}" y="${r1(ld.y2)}" as="targetPoint"/></mxGeometry></mxCell>`; });
    if (L.footer) cells += `<mxCell id="time_note" value="${esc(L.footer.lines.join(' '))}" style="text;align=left;fontSize=${T.subSize};fontColor=${T.sub};fontFamily=NanumGothic;" vertex="1" parent="1"><mxGeometry x="${r1(L.footer.x)}" y="${r1(L.footer.y - T.subSize)}" width="${r1(L.W - 20)}" height="${r1(T.subSize * 1.5)}" as="geometry"/></mxCell>`;
    for (const p of L.pts) { const r = p.em ? 5 : 4; cells += `<mxCell id="time_${esc(p.id)}" style="ellipse;fillColor=${p.em ? T.strong : T.bg};strokeColor=${T.line};" vertex="1" parent="1"><mxGeometry x="${r1(p.x-r)}" y="${r1(p.y-r)}" width="${r*2}" height="${r*2}" as="geometry"/></mxCell>`; }
  }
  // 열 머리띠·행 띠 머리칸·여백 표지도 싣는다 — draw.io 에서 고쳐도 책과 같은 모양이 남게
  const ox = 10 + (L.dx ?? 0), oy = 10 + (L.dy ?? 0), plain = `fontFamily=${font};html=1;`;
  if (L.laneSpans && !L.LR) L.laneSpans.forEach((ln, i) => {
    const a = ln.start, z = ln.start + ln.n - 1, x = L.X[a] - L.lanePad, x2 = L.X[z] + L.colW[z] + L.lanePad;
    cells += `<mxCell id="ln${i}" value="${esc(ln.label)}" style="rounded=0;fillColor=${T.lane.band};strokeColor=none;fontColor=${T.lane.text};fontStyle=1;fontSize=${T.size};${plain}" vertex="1" parent="1"><mxGeometry x="${r1(x)}" y="${r1(oy)}" width="${r1(x2 - x)}" height="${r1(L.laneHead)}" as="geometry"/></mxCell>`;
  });
  if (L.bandSpans) L.bandSpans.forEach((b, i) => {
    const y1 = L.Y[b.start] - L.rowPad, y2 = L.Y[b.start + b.n] - L.gapY + L.rowPad;
    cells += `<mxCell id="bd${i}" value="${esc(b.label)}" style="rounded=0;fillColor=${T.lane.band};strokeColor=none;fontColor=${T.lane.text};fontStyle=1;fontSize=${T.size};${plain}" vertex="1" parent="1"><mxGeometry x="${r1(ox)}" y="${r1(y1)}" width="${r1(L.bandW)}" height="${r1(y2 - y1)}" as="geometry"/></mxCell>`;
  });
  for (const b of L.boxes.values()) if (b.node.note) {
    const w = textWidth(b.node.note, T.labelSize) + 6;
    cells += `<mxCell id="nt_${esc(b.id)}" value="${esc(b.node.note)}" style="text;align=right;fontStyle=1;fontSize=${T.labelSize};fontColor=${T.ink};${plain}" vertex="1" parent="1"><mxGeometry x="${r1(b.x - 6 - w)}" y="${r1(b.y + 1)}" width="${r1(w)}" height="${r1(T.labelSize * 1.5)}" as="geometry"/></mxCell>`;
  }
  L.clusters.forEach((c, i) => {
    cells += `<mxCell id="g${i}" value="${esc(c.label)}" style="rounded=1;arcSize=3;dashed=1;fillColor=${T.group.fill};strokeColor=${T.group.stroke};fontColor=${T.group.text};fontFamily=${font};fontSize=${T.subSize};fontStyle=1;align=left;verticalAlign=top;spacingLeft=8;" vertex="1" parent="1"><mxGeometry x="${r1(c.x)}" y="${r1(c.y)}" width="${r1(c.w)}" height="${r1(c.h)}" as="geometry"/></mxCell>`;
  });
  for (const b of L.boxes.values()) {
    const n = b.node; if (n.shape === 'cluster') continue;
    const st = nodeStyle(T, n);
    const shape = L.timeline ? 'text;fillOpacity=0;strokeOpacity=0;' : n.shape === 'decision' ? 'shape=hexagon;perimeter=hexagonPerimeter2;size=0.06;' : n.shape === 'end' ? 'rounded=1;arcSize=50;' : 'rounded=1;arcSize=4;';
    const val = esc(n.text).replace(/\n/g, '<br>') + (n.basis ? `<br><font style="font-size:${T.subSize}px" color="${n.shape === 'head' ? st.text : T.sub}">${esc(n.basis)}</font>` : '');
    cells += `<mxCell id="n_${esc(n.id)}" value="${esc(val)}" style="${shape}whiteSpace=wrap;html=1;fillColor=${st.fill};strokeColor=${st.stroke === 'none' ? 'none' : st.stroke};fontColor=${st.text};fontFamily=${font};fontSize=${T.size};${n.shape === 'head' || n.em ? 'fontStyle=1;' : ''}" vertex="1" parent="1"><mxGeometry x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(b.h)}" as="geometry"/></mxCell>`;
  }
  L.edges.forEach((r, i) => {
    const st = r.e.style, col = st === 'dash' ? T.lineWeak : st === 'bold' ? T.strong : T.line;
    const pts = r.pts.slice(1, -1).map((p) => `<mxPoint x="${r1(p[0])}" y="${r1(p[1])}"/>`).join('');
    const ends = L.boxes.has(r.e.from) && L.boxes.has(r.e.to) ? ` source="n_${esc(r.e.from)}" target="n_${esc(r.e.to)}"` : '';
    cells += `<mxCell id="e${i}" value="${esc(r.e.label)}" style="edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;strokeColor=${col};strokeWidth=${st === 'bold' ? 2 : 1};${st === 'dash' ? 'dashed=1;' : ''}endArrow=${st === 'plain' ? 'none' : 'block'};endSize=5;fontFamily=${font};fontSize=${T.labelSize};fontColor=${r.e.deadline ? T.deadline.text : T.sub};${r.e.deadline ? 'labelBorderColor=' + T.deadline.stroke + ';fontStyle=1;' : ''}labelBackgroundColor=#ffffff;" edge="1" parent="1"${ends}><mxGeometry relative="1" as="geometry"><mxPoint x="${r1(r.pts[0][0])}" y="${r1(r.pts[0][1])}" as="sourcePoint"/><mxPoint x="${r1(r.pts.at(-1)[0])}" y="${r1(r.pts.at(-1)[1])}" as="targetPoint"/><Array as="points">${pts}</Array></mxGeometry></mxCell>`;
  });
  L.edges.forEach((r, i) => { if (r.e.style === 'both') cells = cells.replace(`id="e${i}" value="${esc(r.e.label)}" style="`, `id="e${i}" value="${esc(r.e.label)}" style="startArrow=block;startSize=5;`); });
  return `<mxfile host="dohae"><diagram name="도해"><mxGraphModel dx="0" dy="0" grid="1" gridSize="8" page="0"><root>${cells}</root></mxGraphModel></diagram></mxfile>`;
}

// ───────────────────────── 검사 ─────────────────────────
// 사람이 눈으로 보기 전에 결정론으로 잡는다: 상자를 관통하는 선, 서로 다른 선의 포개짐, 교차, 라벨이 상자·라벨을 덮는 경우.
export function check(src, opt = {}) {
  const doc = typeof src === 'string' ? parse(src) : src;
  const L = fitLayout(doc, themeOf(doc, opt)), T = L.T;
  if (doc.pro) {
    const detail = proEngine(doc).check(L, helpers());
    const fontTooSmall = (doc.theme === '발표' || opt.theme === '발표') ? 0 : L.subPt < (T.minPt ?? 7.5) ? 1 : 0;
    const pageOverflow = (T.maxWidth && L.W > T.maxWidth + .01 ? 1 : 0) + (T.maxHeight && L.H > T.maxHeight + .01 ? 1 : 0);
    return { kind: doc.kind, pro: doc.pro, nodes: L.boxes?.size || 0, edges: L.edges?.length || 0, throughNode: 0, overlaps: 0, crossings: 0, labelOverlap: 0, clipped: 0, ...detail, width: Math.ceil(L.W), height: Math.ceil(L.H), scale: L.scale, fontPt: L.fontPt, subPt: L.subPt, fontTooSmall, pageOverflow, defects: detail.defects + fontTooSmall + pageOverflow };
  }
  let crossings = 0, overlaps = 0;
  for (let a = 0; a < L.edges.length; a++) for (let b = a + 1; b < L.edges.length; b++) {
    const A = L.edges[a], B = L.edges[b];
    for (const s of segs(A.pts)) for (const t of segs(B.pts)) {
      if (crosses(s, t)) crossings++;
      const spanJunction = doc.kind === 'timeline' && A.pts[1][1] === B.pts[1][1] && [A.e.from, A.e.to].some((id) => id === B.e.from || id === B.e.to);
      const orgJunction = doc.kind === 'org' && A.e.from === B.e.from && !['dash', 'invisible'].includes(A.e.style) && !['dash', 'invisible'].includes(B.e.style);
      if (!spanJunction && !orgJunction && !mayShare(A.e, B.e) && overlapLen(s, t) > 4) overlaps++;
    }
  }
  const labels = L.edges.filter((r) => r.label).map((r) => r.label);
  let labelOverlap = 0;
  for (const lb of labels) for (const b of L.boxes.values()) if (b.node.shape !== 'cluster' && rectHit(lb, b)) labelOverlap++;
  for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) if (rectHit(labels[i], labels[j])) labelOverlap++;
  for (const nr of noteRects(L)) for (const r of L.edges) for (const [a, b] of segs(r.pts)) if (segHitsBox(a, b, nr, -0.5)) labelOverlap++;   // 선이 일수 표지를 지남
  for (const lb of labels) for (const nr of noteRects(L)) if (rectHit(lb, nr)) labelOverlap++;   // 라벨이 일수 표지를 가림
  // 라벨이 다른 선을 덮는가(바탕을 깔기 때문에 덮으면 선이 끊겨 보인다)
  for (const r of L.edges) if (r.label) for (const o of L.edges) if (o !== r) for (const [a, b] of segs(o.pts)) if (segHitsBox(a, b, r.label, 0)) labelOverlap++;
  const throughNode = L.edges.reduce((a, r) => a + (r.hits ?? 0), 0);
  // 잘림: 선·라벨·상자가 캔버스(0..W, 0..H) 밖으로 나간 수 — 3-2 되돌림 선이 왼쪽 밖으로 나가 잘린 일(실측)을 막는다
  let clipped = 0;
  const outside = (x, y) => x < 0 || y < 0 || x > L.W || y > L.H;
  for (const r of L.edges) { if (r.pts.some(([x, y]) => outside(x, y))) clipped++; if (r.label && (outside(r.label.x, r.label.y) || outside(r.label.x + r.label.w, r.label.y + r.label.h))) clipped++; }
  for (const b of L.boxes.values()) if (outside(b.x, b.y) || outside(b.x + b.w, b.y + b.h)) clipped++;
  const minPt = T.minPt ?? 7.5;
  const res = { kind: doc.kind, nodes: [...L.boxes.values()].filter((b) => b.node.shape !== 'cluster').length, edges: L.edges.length, throughNode, overlaps, crossings, labelOverlap, turned: !!L.turned,
    width: Math.round(L.W), height: Math.round(L.H), scale: +(L.scale ?? 1).toFixed(2), fontPt: L.fontPt ?? +(T.size * 0.75).toFixed(1), subPt: L.subPt ?? +(T.subSize * 0.75).toFixed(1) };
  // 결함 = 사람이 고쳐야 하는 것. 교차는 줄이되 결함으로 보지 않는다(구조상 피할 수 없는 경우가 있다).
  res.clipped = clipped;
  res.defects = throughNode + overlaps + labelOverlap + clipped + (opt.theme === '발표' ? 0 : res.subPt < minPt ? 1 : 0);
  // 논리 결함 — 판단 상자에 갈래가 하나뿐(「아니오」 길이 없다), 「모두」 요건도에서 일부 요건에만 결여 결과가 있다.
  // 깔끔하게 그려져도 독자는 빠진 길을 스스로 메워야 했다(외부 재비평 2026-11-06 그림 3-1·12-1). 길을 일부러 생략하면 결과 상자로 밝힌다.
  const outs = new Map();
  for (const e of doc.edges) outs.set(e.from, (outs.get(e.from) ?? 0) + 1);
  res.openBranch = [...doc.nodes.values()].filter((n) => n.shape === 'decision' && (outs.get(n.id) ?? 0) < 2).length
    + (doc.req?.mode === 'all' && doc.req.lacks.size && doc.req.lacks.size < doc.req.items.length ? 1 : 0);
  res.defects += res.openBranch;
  if (doc.kind !== 'flow') {
    const bs = [...L.boxes.values()]; let nodeOverlap = 0, textOverflow = 0;
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i];
      for (let j = i + 1; j < bs.length; j++) if (rectHit(b, bs[j])) nodeOverlap++;
      if (b.textLines.some((s) => textWidth(s, T.size) > b.w + .1) || b.basisLines.some((s) => textWidth(s, T.subSize) > b.w + .1)) textOverflow++;
      if (!L.timeline && b.textLines.length*T.size*T.lineH + b.basisLines.length*T.subSize*T.lineH + (b.basisLines.length ? 3 : 0) + (b.noPad ? 0 : 2*T.padY) > b.h + .1) textOverflow++;
    }
    res.nodeOverlap = nodeOverlap; res.textOverflow = textOverflow; res.defects += nodeOverlap + textOverflow;
    if (doc.placement === 'row') { res.fitOverflow = (L.W > (T.maxWidth || Infinity) || L.H > (T.maxHeight || Infinity)) ? 1 : 0; res.defects += res.fitOverflow; }
    if (L.special) {
      res.fitOverflow = (L.W*(L.scale??1) > (T.maxWidth || Infinity)+.1 || L.H*(L.scale??1) > (T.maxHeight || Infinity)+.1 || res.subPt < minPt) ? 1 : 0;
      res.defects += res.fitOverflow;
      res.intentionalShapeOverlaps = doc.kind === 'venn' ? L.special.sets.length*(L.special.sets.length-1)/2 : 0;
      let regionOverflow = 0;
      for (const region of L.special.regions) {
        const b=region.textBounds;
        for(const set of L.special.sets){
          const distance=(x,y)=>((x-set.cx)/set.rx)**2+((y-set.cy)/set.ry)**2;
          const member=region.members.includes(set.id);
          const corners=[[b.x,b.y],[b.x+b.w,b.y],[b.x,b.y+b.h],[b.x+b.w,b.y+b.h]];
          const closest=[Math.max(b.x,Math.min(set.cx,b.x+b.w)),Math.max(b.y,Math.min(set.cy,b.y+b.h))];
          if(member?corners.some(([x,y])=>distance(x,y)>1+1e-9):distance(...closest)<1-1e-9)regionOverflow++;
        }
      }
      res.regionOverflow=regionOverflow;res.defects+=regionOverflow;
      let axisLabelOverlap=0;
      for(const axis of L.special.axes)for(const b of L.boxes.values())if(segHitsBox(axis.from,axis.to,b,0)||segHitsBox(axis.from,axis.to,specialTextBounds(T,b),0))axisLabelOverlap++;
      res.axisLabelOverlap=axisLabelOverlap;res.defects+=axisLabelOverlap;
      const footer=L.special.footer;
      if(footer && (textWidth(footer.text,T.size)>footer.w+.1 || T.size*T.lineH>footer.h+.1)){res.textOverflow++;res.defects++}
    }
    if (L.timeline) {   // 지시선이 다른 점의 이름을 지나가면 어느 점 이름인지 흐려진다
      let leaderHits = 0;
      for (const ld of L.leaders) for (const b of L.boxes.values()) if (b.id !== ld.id && segHitsBox([ld.x, ld.y1], [ld.x, ld.y2], b, 0)) leaderHits++;
      res.labelOverlap += leaderHits; res.defects += leaderHits;
    }
  }
  const advice = adviseDoc(doc);
  if (advice.length) res.advice = advice;
  return res;
}
