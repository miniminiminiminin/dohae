// 책 도해 편집 디자인 토큰 — THEMES.책 에 덮어쓸 값만 둔다(dohae.mjs 의 키 이름 그대로).
// 원칙: 상자(개념)가 선(관계)보다 먼저 읽히게 상자 테두리를 진하게, 연결선은 가늘게. 회색 면은 판단·종결·강조에만.
// 글자 크기는 본문 9.4pt(12.5px)·보조 8.4pt(11.2px)를 그대로 둔다 — 더 줄이지 않는다.
// 시안·근거: build/viz-design-cc3/, .okf/cc3-viz-design-notes-20261019.md
export const EDITORIAL_BOOK_THEME = {
  size: 12.5, subSize: 11.2, labelSize: 11.2,
  padX: 13, padY: 9,                 // 글자와 테두리 사이 숨: 11·8 → 13·9
  colGap: 36, rowGap: 32,            // 상자 여백을 늘린 만큼 통로를 줄여 판면 폭(506px) 안에 둔다
  radius: 1,                         // 2px 둥근 모서리는 9pt 글자 옆에서 흐릿해 보인다 — 거의 각지게
  ink: '#1a1a1a', sub: '#4f4f4f',
  line: '#4a4a4a', lineWeak: '#7d7d7d', strong: '#1a1a1a',
  strokeW: 0.9, lineW: 0.75, boldW: 1.6,   // 상자 0.9 > 선 0.75: 개념이 앞, 관계가 뒤
  step: { fill: '#ffffff', stroke: '#2b2b2b', text: '#1a1a1a' },
  decision: { fill: '#f0f0f0', stroke: '#2b2b2b', text: '#1a1a1a' },
  end: { fill: '#d6d6d6', stroke: '#2b2b2b', text: '#111111', sw: 1.2 },
  head: { fill: '#2b2b2b', stroke: '#2b2b2b', text: '#ffffff' },
  em: { fill: '#e2e2e2', stroke: '#111111', text: '#111111', sw: 1.2 },
  deadline: { fill: '#ffffff', stroke: '#4a4a4a', text: '#1a1a1a' },
  lane: { band: '#ebebeb', text: '#111111', stripe: ['#ffffff', '#f7f7f7'], rule: '#1a1a1a' },
  group: { stroke: '#8c8c8c', text: '#333333', fill: '#ffffff' },
};
