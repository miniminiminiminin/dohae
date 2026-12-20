// 도해를 그 책의 판면에 맞추는 값. 굽는 도구(build-html)와 검사(check·viz)가 같은 값을 써야
// 「검사는 통과했는데 지면에서 넘쳤다」가 안 생긴다.
//
// 실무서(kind: manual)는 도해 엔진의 기본 판면(194×263mm 법원 발간물, 574×739px)을 그대로 쓴다.
// 공방 판형은 book.json 의 paper_mm 에서 본문 틀을 뺀다. 본문 틀은 templates/book/book.css 의
// @page 여백(좌우 24+24mm, 위아래 22+24mm)이다 — 책이 여백을 바꾸면 book.json "textBlock_mm": [폭, 높이].

import path from 'node:path';

const PX_PER_MM = 96 / 25.4;

export function diagramFit(config) {
  if (config.kind === 'manual') return {};
  const [pw, ph] = config.paper_mm ?? [182, 257];
  const [tw, th] = config.textBlock_mm ?? [pw - 48, ph - 46];
  // 높이는 본문 틀의 85% — 도표 위아래 여백과 그림 제목 자리를 남긴다.
  return { maxWidth: Math.floor(tw * PX_PER_MM), maxHeight: Math.floor(th * PX_PER_MM * 0.85) };
}

/** 원고 폴더: 공방 책은 manuscript/, 실무서 키트 책은 원고/. */
export const sourceDir = (bookDir, config) => path.resolve(bookDir, config.sourceDir || config.src || (config.kind === 'manual' ? '원고' : 'manuscript'));

/** 원고 한 편의 도표 블록들: [{ lang, src, line }] — line 은 1부터. */
export function diagramsIn(text) {
  const out = [];
  for (const m of text.matchAll(/^```(mermaid|dohae)[^\S\r\n]*\r?\n([\s\S]*?)^```/gm)) {
    out.push({ lang: m[1], src: m[2], line: text.slice(0, m.index).split('\n').length });
  }
  return out;
}
