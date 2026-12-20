// 도해 기회 찾기 — 원고 문단에서 「그림이면 더 빨리 읽힐」 신호를 찾아 형태 후보와 근거 문장을 낸다.
// 할당량이 아니다: 후보는 쓰는 사람이 「독자가 이 그림으로 답할 질문」을 한 줄로 쓸 수 있을 때만 그림이 된다
// (skill/references/diagram-planning.md). 신호는 문장 표면만 본다 — 내용의 참·거짓은 보지 않는다.

const SIGNALS = [
  { form: '시간선 + 축척 비례', why: '기한·기간이 셋 이상 — 길이와 겹침을 실제 간격으로', test: (p) => (p.match(/\d+\s*(?:일|개월|년|주)\s*(?:이내|안에|내에|이후|후|전|부터|까지|동안|이 지나)/g) ?? []).length >= 3 },
  { form: '요건', why: '요건을 차례로 갖추면 효과가 생기는 구조', test: (p) => /(요건|조건)/.test(p) && /(모두|모든|갖추|충족|해당하면|인정된다|성립한다)/.test(p) && ((p.match(/[①-⑳]/g) ?? []).length >= 2 || /첫째[^]*둘째/.test(p)) },
  { form: '대조(~ 바뀜 · + 신설 · - 삭제)', why: '개정 전후·신구 제도를 같은 기준으로 대조하고 바뀐 곳을 표시', test: (p) => /(개정 전|종전|구법|구 ?제도)/.test(p) && /(개정 후|현행|신법|새 ?제도|바뀐)/.test(p) },
  { form: '단위', why: '「열 명 중 셋」처럼 셀 수 있는 비율', test: (p) => /\d+\s*(?:명|건|곳|개)\s*(?:중|가운데)\s*\d+\s*(?:명|건|곳|개)|(?:열|스무|백)\s*(?:명|건|곳)\s*(?:중|가운데)\s*(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉)/.test(p) },
  { form: '비율', why: '전체를 이루는 비율(백분율 셋 이상) — 원그래프 대신 한 줄 막대', test: (p) => (p.match(/(?<![\d.])\d+(?:\.\d+)?\s*%(?!p)/g) ?? []).length >= 3 && /(응답|비율|차지|나머지|가운데|중)/.test(p) },
  { form: '단계', why: '번호 붙은 단계마다 할 일 — 첫째·둘째·셋째, 1단계·2단계', test: (p) => /첫째[^]*둘째[^]*셋째|1\s*단계[^]*2\s*단계[^]*3\s*단계|먼저[^]*다음으로[^]*마지막으로/.test(p) && !/(요건|조건)/.test(p) },
  // 수량 단위가 붙은 수만 센다 — 조문 번호(제2조 제1항)·날짜(2026. 10. 2.)·법률 번호는 수량이 아니다
  { form: '막대', why: '수량 셋 이상을 비교 — 길이로 보이는 값', test: (p) => new Set(p.replace(/제\s*\d+[^\s]*|\d{4}\.\s*\d{1,2}\.\s*\d{1,2}\./g, '').match(/(?<![\d.])\d[\d,]*(?:\.\d+)?\s*(?:%p|%|퍼센트|배|(?:만|억|조)?\s*(?:원|명|건|달러))(?![가-힣])/g) ?? []).size >= 3 },
  { form: '포함', why: '무엇이 무엇 안에 드는지(구성·소속·포섭)', test: (p) => /(으로|로) (구성된다|이루어진다|나뉜다)|(?:안|속)에는 .+(?:이|가) 있다|를 포함한다|의 하위/.test(p) },
  { form: '행렬', why: '대상 여럿을 같은 기준으로 대조', test: (p) => (p.match(/(반면|과 달리|와 달리|과 다르게|와 다르게)/g) ?? []).length >= 2 },
  { form: '흐름(열)', why: '주체가 바뀌며 넘기는 절차', test: (p) => (p.match(/(?:이|가|은|는) .{0,20}(?:에게|으로|로) (?:송부|통지|제출|넘기|보내|이첩|회부|송치)/g) ?? []).length >= 2 },
];

/** 원고 한 편에서 도해 후보를 찾는다. 이미 근처(앞뒤 2문단)에 도해가 있으면 near 를 단다. */
export function suggestFigures(text) {
  const out = [];
  for (const p of paragraphsOf(text)) {
    if (p.text.length < 60) continue;
    for (const s of SIGNALS) if (s.test(p.text)) out.push({ line: p.line, form: s.form, why: s.why, near: p.near, excerpt: p.excerpt });
  }
  return out;
}

/** 문단(울타리·제목·표·인용 밖)마다 줄 번호·본문·근처 도해 여부. 의미 추천(recommend.mjs)도 같은 문단을 본다. */
export function paragraphsOf(text) {
  const lines = text.replace(/\r/g, '').split('\n');
  const paras = []; let buf = [], start = 0, fence = false;
  // 링크 주소·각주 정의는 걷는다 — 법령 주소의 %EB%B2… 가 「퍼센트」 수량으로 세어졌다
  const bare = (s) => s.replace(/\]\([^)]*\)/g, ']').replace(/https?:\/\/\S+/g, '').replace(/^\[\^[^\]]+\]:.*$/, '');
  const flush = (i) => { if (buf.length) paras.push({ line: start + 1, text: bare(buf.join(' ')), fig: false }); buf = []; start = i + 1; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^```/.test(l)) {
      if (!fence && /^```(dohae|mermaid)/.test(l)) { flush(i); paras.push({ line: i + 1, text: '', fig: true }); }
      fence = !fence; start = i + 1; continue;
    }
    if (fence) continue;
    if (!l.trim() || /^(#|>|\||!\[|<!--)/.test(l.trim())) { flush(i); continue; }
    if (!buf.length) start = i;
    buf.push(l.trim());
  }
  flush(lines.length);
  return paras.flatMap((p, k) => (p.fig ? [] : [{ line: p.line, text: p.text, near: paras.slice(Math.max(0, k - 2), k + 3).some((q) => q.fig), excerpt: p.text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').slice(0, 70) }]));
}
