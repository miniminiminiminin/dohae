// 형태 제안 — 그림이 고른 형태가 내용과 맞는지 원문 구조만으로 짚는다. 결함(defects)이 아니라 제안(advice)이다:
// 굽기를 막지 않고, viz check 가 「제안」으로 보여 준다. 판단은 쓰는 사람이 한다.
//
// 근거(2026-11-01, 현행 원고 도해 237개 실측): 흐름도가 212개(89%)였고 그중 25개는 분기·열·근거 없는 6칸 이하 일렬 사슬,
// 12개는 기한이 둘 이상 든 흐름도였다. 포함 구조를 화살표로 그린 그림(등기기록 구성)과 책 지도를 사슬로 그린 그림도 있었다.

const DEADLINE = /\d+\s*(일|개월|년|주|시간)/;

export function adviseDoc(doc) {
  const out = [];
  const say = (code, message) => out.push({ code, message });
  if (doc.kind === 'flow') {
    const nodes = [...doc.nodes.values()].filter((n) => n.shape !== 'cluster');
    const edges = doc.edges.filter((e) => e.style !== 'invisible');
    const outDeg = new Map(), inDeg = new Map();
    for (const e of edges) { outDeg.set(e.from, (outDeg.get(e.from) ?? 0) + 1); inDeg.set(e.to, (inDeg.get(e.to) ?? 0) + 1); }
    const branching = nodes.some((n) => n.shape === 'decision') || [...outDeg.values(), ...inDeg.values()].some((v) => v > 1);
    const carries = doc.lanes.length || doc.bands?.length || nodes.some((n) => n.basis || n.note) || edges.some((e) => e.label);
    if (nodes.length >= 2 && nodes.length <= 6 && !branching && !carries && !doc.groups.length)
      say('chain', `분기·열·근거·라벨이 없는 ${nodes.length}단계 일렬 사슬 — 단계마다 할 일을 한 줄씩 붙일 수 있으면 「도해 단계」, 아니면 번호 목록이나 한 문장이 더 빨리 이해된다. 흐름도로 남기려면 주체(열)·기한·근거 가운데 하나를 싣는다`);
    if (nodes.length > 1 && !edges.length && !doc.groups.length)
      say('no-edges', '선이 하나도 없는 흐름도 — 구성·소속이면 「도해 포함」, 두 기준의 교차면 「도해 행렬」, 층이면 「도해 층위」');
    const deadlines = edges.filter((e) => e.deadline).length + nodes.filter((n) => n.note && DEADLINE.test(n.note)).length;
    if (deadlines >= 3)
      say('deadlines', `기한 ${deadlines}개가 상자 사이에 흩어져 있다 — 기한의 길이와 겹침이 요점이면 「도해 시간선」 + 「축척 비례」(+7일·+3개월)로 실제 간격을 보인다`);
    // 등뼈 모양만: 판단마다 한 분기는 끝(나가는 선 없음)으로, 다른 분기는 다음 판단(마지막은 효과)으로 간다.
    // 분기가 다시 갈라지는 판단 나무는 흐름도가 맞다.
    const decisions = nodes.filter((n) => n.shape === 'decision');
    const succ = (id) => edges.filter((e) => e.from === id).map((e) => e.to);
    const sink = (id) => !(outDeg.get(id) ?? 0);
    const isDecision = (id) => decisions.some((d) => d.id === id);
    const spine = decisions.length >= 2 && decisions.every((d) => {
      const s = succ(d.id);
      return s.length === 2 && s.filter(sink).length >= 1 && s.filter((x) => isDecision(x)).length <= 1;
    }) && decisions.filter((d) => succ(d.id).some(isDecision)).length === decisions.length - 1;
    if (spine)
      say('requirements', `판단 ${decisions.length}개가 차례로 이어진다 — 요건을 하나씩 따져 효과에 이르는 구조면 「도해 요건」이 한눈에 든다`);
    if (nodes.length > 14) say('large', `상자 ${nodes.length}개 — 한 그림이 한 가지를 말하도록 둘로 나누는지 본다`);
  }
  if (doc.kind === 'timeline' && !doc.scale) {
    const dated = doc.events.filter((e) => /^\d{4}\s*[.\-/]\s*\d{1,2}\s*[.\-/]\s*\d{1,2}/.test(e.text));
    if (dated.length >= 3 && dated.length === doc.events.length)
      say('timeline-scale', '모든 점에 날짜가 있다 — 간격이 뜻을 가지면(몇 달 만에, 몇 년 뒤) 「축척 비례」로 실제 간격을 그린다');
  }
  return out;
}
