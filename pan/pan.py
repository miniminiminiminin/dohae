"""판서(板書) — 강의자료·해설에 넣는 필기식 그림 마크업. 문법: docs/PANSEO.md · 법률관계별 그리는 법: docs/PANSEO_CATALOG.md

    python -I -X utf8 pan/pan.py check FILE      # 문법·배치 검사(선이 당사자를 지나가면 실패)
    python -I -X utf8 pan/pan.py render FILE     # SVG 를 표준출력으로
    python -I -X utf8 pan/pan.py catalog FILE.md # 문서 안의 ```pan 그림을 모두 검사
    python -I -X utf8 pan/pan.py gallery FILE.md OUT.html  # 문서 안의 그림을 한 페이지로 렌더
    python -I -X utf8 pan/pan.py excalidraw 그림.excalidraw [제목] > 그림.pan  # Excalidraw 그림을 스케치 원고로

여섯 가지 그림: 관계도(당사자·물건·권리·등기·경과), 대비(갈래), 표(제도 비교), 시간(선후), 흐름(단계별 판단), 스케치(좌표로 직접 그림).
같은 원고는 언제나 같은 그림이 된다(손떨림은 원고의 해시로 정한다).
"""
import html
import math
import random
import re
import sys
import zlib

KINDS = ("관계도", "대비", "표", "시간", "흐름", "스케치")
# 연산자 → 모양. head: 끝 모양, tail: 시작 모양, line: 선 모양, bold, color(""·"u"·"q")
OPS = {
    "--": dict(head="", line="solid", name="관계·계약"),
    "->": dict(head="open", line="solid", name="청구권·채권"),
    "=>": dict(head="open", line="solid", bold=1, name="소·권리 행사·집행"),
    "..": dict(head="", line="dash", color="u", name="등기·점유·처분"),
    "..>": dict(head="open", line="dash", color="u", name="등기·점유·처분"),
    "<->": dict(head="open", tail="open", line="solid", name="쌍무·동시이행"),
    ">>": dict(head="double", line="solid", name="이전·승계"),
    "-|>": dict(head="hollow", line="thin", name="종속·담보"),
    "-o>": dict(head="ring", line="solid", name="효과 귀속"),
    "~>": dict(head="open", line="zigzag", name="침해·범행"),
    "==": dict(head="", line="double", name="결합·공동"),
    "<=>": dict(head="open", tail="open", line="double", name="대립·상계"),
    "-?>": dict(head="open", line="dot", color="q", name="미완·조건부"),
}
CUT = {"-x-": "--", "-x>": "->", "=x>": "=>"}
OP_TOKENS = set(OPS) | set(CUT)
MODS = {"휨+", "휨-", "무효"}
STEP = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮"
OBJECTS = ("토지", "건물", "물건", "법인", "기관", "문서")
DEAD = ("무효", "말소", "실효", "소멸")
MARKS = ("O", "X", "△", "○", "×", "-")
LIMITS = {"cols": 6, "rows": 5, "nodes": 16, "edges": 26, "id": 4, "label": 20, "caption": 14, "branches": 6, "points": 7,
          "table_cols": 4, "table_rows": 8, "steps": 12, "notes": 4, "flow": 7, "badges": 3}
PAD = 22
INK = 1.18
STYLE = ("<style>.pan{font-family:var(--pan-font,'Gaegu','Nanum Pen Script','Apple SD Gothic Neo','Malgun Gothic',sans-serif)}"
         ".pan .s{fill:none;stroke:var(--pan-ink,#22304a);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}"
         ".pan .b{stroke-width:4.2}.pan .t{stroke-width:1.3}.pan .d{stroke-dasharray:7 6}.pan .o{stroke-dasharray:1.5 6}"
         ".pan .r{stroke:var(--pan-red,#c8402f)}.pan .u{stroke:var(--pan-blue,#2f62c8)}.pan .q{stroke:var(--pan-muted,#5b6577)}"
         ".pan .g{stroke:var(--pan-muted,#5b6577);stroke-width:1.2;stroke-dasharray:3 6}"
         ".pan text{fill:var(--pan-ink,#22304a)}.pan .m{fill:var(--pan-muted,#5b6577)}.pan .rt{fill:var(--pan-red,#c8402f)}.pan .ut{fill:var(--pan-blue,#2f62c8)}"
         ".pan .h{paint-order:stroke;stroke:var(--pan-paper,#fff);stroke-width:5;stroke-linejoin:round}"
         ".pan .mk{fill:var(--pan-marker,#ffd640);opacity:.55}.pan .sf{fill:var(--pan-soft,#edf1f7);stroke:none}"
         ".pan .pf{fill:var(--pan-paper,#fff)}.pan .nb{fill:var(--pan-ink,#22304a);stroke:none}.pan .nbr{fill:var(--pan-red,#c8402f);stroke:none}"
         ".pan .nbu{fill:var(--pan-blue,#2f62c8);stroke:none}.pan .nt{fill:var(--pan-paper,#fff);font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif}"
         ".pan .zone{fill:var(--pan-soft,#edf1f7);stroke:var(--pan-muted,#5b6577);stroke-width:1.1;opacity:.75}.pan .hc{stroke-width:1.1;opacity:.5}.pan .fh{stroke-width:2.3}</style>")


class PanError(ValueError):
    pass


def width(text, size):
    return sum(1.0 if ord(c) > 0x2E7F or c in STEP else 0.56 for c in text) * size


def wrap(text, limit):
    """한글 폭 기준으로 줄을 나눈다. 띄어쓴 자리에서만 끊는다."""
    lines, line = [], ""
    for word in text.split():
        if line and width(line + " " + word, 1) > limit:
            lines.append(line)
            line = word
        else:
            line = (line + " " + word).strip()
    return lines + [line] if line else lines


def parse(src):
    lines = [(n, l.rstrip()) for n, l in enumerate(src.split("\n"), 1) if l.strip() and not l.strip().startswith("#")]
    if not lines:
        raise PanError("빈 그림")
    n, head = lines[0]
    kind, _, title = head.strip().partition(" ")
    if kind not in KINDS or not title.strip():
        raise PanError(f"{n}행: 첫 줄은 '{'|'.join(KINDS)} 제목'")
    fig = {"kind": kind, "title": title.strip(), "notes": [], "end": None, "star": False}
    body = []
    for n, l in lines[1:]:
        s = l.strip()
        if s.startswith("결론 "):
            if fig["end"]:
                raise PanError(f"{n}행: 결론은 하나")
            fig["end"] = s[3:].strip().lstrip("★").strip()
            fig["star"] = s[3:].strip().startswith("★")
        elif s.startswith("메모 "):
            fig["notes"].append(s[3:].strip())
        else:
            body.append((n, l))
    if len(fig["notes"]) > LIMITS["notes"]:
        raise PanError(f"메모는 {LIMITS['notes']}줄까지")
    {"관계도": relation, "대비": branches, "표": table, "시간": timeline, "흐름": flow, "스케치": sketch}[kind](fig, body)
    return fig


def parse_edge(s, n):
    """'甲 -> 乙 [=> 丙] [휨+|휨-|무효] : 설명' 을 선 하나(또는 경유 선 둘)로 푼다. 선이 아니면 None."""
    head, _, label = s.partition(":")
    words = head.split()
    if len(words) < 3 or words[1] not in OP_TOKENS:
        return None
    hops = [words[0]]
    ops = []
    rest = words[1:]
    while len(rest) >= 2 and rest[0] in OP_TOKENS:
        ops.append(rest[0])
        hops.append(rest[1])
        rest = rest[2:]
    if len(ops) > 2:
        raise PanError(f"{n}행: 선은 한 번만 거쳐 갈 수 있다(甲 => 乙 => 丙)")
    bad = [w for w in rest if w not in MODS]
    if bad:
        raise PanError(f"{n}행: '{' '.join(bad)}' — 선 뒤에는 휨+ · 휨- · 무효 만 온다")
    label = label.strip()
    hot = label.endswith("!")
    label = label.rstrip("!").strip()
    bend = 1 if "휨+" in rest else -1 if "휨-" in rest else 0
    edges = []
    for i, op in enumerate(ops):
        last = i == len(ops) - 1
        edges.append({"a": hops[i], "b": hops[i + 1], "op": CUT.get(op, op), "cut": op in CUT or "무효" in rest, "hot": hot,
                      "label": label if last else "", "bend": bend if last else 0, "line": n,
                      "via": hops[1] if len(ops) == 2 else None, "leg": i if len(ops) == 2 else None})
    return edges


def relation(fig, body):
    fig.update(grid=[], nodes={}, edges=[], registers=[], groups=[], steps=[])
    block = None
    for n, l in body:
        s = l.strip()
        if s in ("배치", "경과"):
            block = s
            continue
        indented = l[:1] in " \t"
        if block == "배치" and indented and parse_edge(s, n) is None:
            fig["grid"].append(s.split())
            continue
        if block == "경과" and indented:
            if s[0] not in STEP:
                raise PanError(f"{n}행: 경과의 줄은 ①②③… 으로 시작한다")
            fig["steps"].append((s[0], s[1:].strip()))
            continue
        block = None
        edges = parse_edge(s, n)
        if edges:
            fig["edges"] += edges
        elif s.startswith("등기부 "):
            name, _, rows = s[4:].partition(":")
            entries = [e.strip().rsplit(" ", 1) for e in rows.split("/") if e.strip()]
            if not entries or any(len(e) != 2 for e in entries):
                raise PanError(f"{n}행: 등기부 물건 : 이름 상태 / 이름 상태")
            fig["registers"].append({"name": name.strip(), "rows": entries})
        elif s.startswith(("묶음 ", "영역 ")):
            name, _, members = s[3:].partition(":")
            fig["groups"].append({"name": name.strip(), "members": members.split(), "line": n, "zone": s.startswith("영역")})
        else:
            badges = [b.strip() for b in re.findall(r"\{([^{}]+)\}", s)]  # 배지는 띄어쓰기를 품을 수 있다
            words = re.sub(r"\{[^{}]+\}", " ", s).split()
            shape = "person"
            if words[0] in OBJECTS:
                shape = words.pop(0)
            if not words:
                raise PanError(f"{n}행: 이름이 없다")
            key = words.pop(0)
            if key.startswith("[") and key.endswith("]"):
                shape, key = "owner", key.strip("[]")
            flags = [w[1:] for w in words if w.startswith("!")]
            on = [w[1:] for w in words if w.startswith("@") and len(w) > 1]
            cap = " ".join(w for w in words if not w.startswith(("!", "@")))
            fig["nodes"][key] = {"cap": cap, "shape": shape, "flag": " ".join(flags), "badges": badges, "line": n,
                                 "on": on[0] if on else None}
    ids = [c for row in fig["grid"] for c in row if c != "."]
    if not ids:
        raise PanError("관계도에는 배치가 필요하다")
    if len(ids) != len(set(ids)):
        raise PanError("배치에 같은 이름이 두 번 나온다")
    if len(fig["grid"]) > LIMITS["rows"] or max(map(len, fig["grid"])) > LIMITS["cols"] or len(ids) > LIMITS["nodes"]:
        raise PanError(f"배치는 {LIMITS['cols']}칸×{LIMITS['rows']}줄, {LIMITS['nodes']}개까지. 넘으면 그림을 둘로 나눈다")
    for i in ids:
        if width(i, 1) > LIMITS["id"]:
            raise PanError(f"이름 '{i}' 이 길다(한글 {LIMITS['id']}자까지). 긴 설명은 이름표로")
        fig["nodes"].setdefault(i, {"cap": "", "shape": "person", "flag": "", "badges": [], "line": 0, "on": None})
    # 토지 위의 건물: 배치에 따로 칸을 두지 않고 그 땅 위에 세운다.
    fig["built"] = {}
    for k, v in fig["nodes"].items():
        if not v.get("on"):
            continue
        land = fig["nodes"].get(v["on"])
        if v["shape"] != "건물" or v["on"] not in ids or not land or land["shape"] != "토지":
            raise PanError(f"{v['line']}행: '@땅'은 '건물 이름 @배치에 있는 토지' 로 쓴다")
        if k in ids:
            raise PanError(f"{v['line']}행: 땅 위의 건물 '{k}' 은 배치에서 뺀다(땅 칸에 함께 그린다)")
        if v["on"] in fig["built"].values():
            raise PanError(f"{v['line']}행: 땅 하나에 건물은 하나만 세운다")
        fig["built"][k] = v["on"]
    ids += list(fig["built"])
    for k, v in fig["nodes"].items():
        if k not in ids:
            raise PanError(f"{v['line']}행: '{k}' 이 배치에 없다")
        if width(v["cap"], 1) > LIMITS["caption"]:
            raise PanError(f"{v['line']}행: 이름표가 길다({LIMITS['caption']}자까지)")
        if len(v["badges"]) > LIMITS["badges"] or width("".join(v["badges"]), 1) + 2 * len(v["badges"]) > LIMITS["caption"]:
            raise PanError(f"{v['line']}행: 배지가 많다({LIMITS['badges']}개, 합쳐 한글 {LIMITS['caption']}자 폭까지)")
    if not fig["edges"] or len(fig["edges"]) > LIMITS["edges"]:
        raise PanError(f"선은 1~{LIMITS['edges']}개")
    for e in fig["edges"]:
        if e["a"] not in ids or e["b"] not in ids or e["a"] == e["b"]:
            raise PanError(f"{e['line']}행: 선의 양끝이 배치에 없다")
        if width(e["label"], 1) > LIMITS["label"]:
            raise PanError(f"{e['line']}행: 선 설명이 길다({LIMITS['label']}자까지). 자세한 말은 경과나 메모로")
    for g in fig["groups"]:
        if len(g["members"]) < 2 or any(m not in ids for m in g["members"]):
            raise PanError(f"{g['line']}행: 묶음·영역 이름 : 배치에 있는 둘 이상")
    if len(fig["steps"]) > LIMITS["steps"]:
        raise PanError(f"경과는 {LIMITS['steps']}단계까지")
    if fig["steps"]:
        # 번호는 그림과 경과를 잇는 끈이다. 한쪽에만 있으면 독자가 길을 잃는다.
        told = [k for k, _ in fig["steps"]]
        drawn = {e["label"][0] for e in fig["edges"] if e["label"][:1] and e["label"][0] in STEP}
        if told != list(STEP[:len(told)]):
            raise PanError("경과의 번호는 ①부터 차례로")
        if drawn - set(told):
            raise PanError(f"선에만 있고 경과에 없는 번호: {''.join(sorted(drawn - set(told)))}")
        if set(told) - drawn:
            raise PanError(f"경과에만 있고 선에 없는 번호: {''.join(sorted(set(told) - drawn))}")


def branches(fig, body):
    fig["rows"] = []
    for n, l in body:
        key, sep, val = l.strip().partition(":")
        if not sep or not key.strip() or not val.strip():
            raise PanError(f"{n}행: '항목 : 내용 | 둘째 줄'")
        fig["rows"].append((key.strip(), [v.strip() for v in val.split("|") if v.strip()]))
    if not 2 <= len(fig["rows"]) <= LIMITS["branches"]:
        raise PanError(f"대비는 2~{LIMITS['branches']}갈래")


def table(fig, body):
    rows = [[c.strip() for c in l.strip().split("|")] for _, l in body]
    if len(rows) < 2 or not 2 <= len(rows[0]) <= LIMITS["table_cols"] or len(rows) - 1 > LIMITS["table_rows"]:
        raise PanError(f"표는 머리줄 + 1~{LIMITS['table_rows']}줄, 2~{LIMITS['table_cols']}칸")
    if any(len(r) != len(rows[0]) for r in rows):
        raise PanError("표의 줄마다 칸 수가 같아야 한다")
    fig["head"], fig["cells"] = rows[0], rows[1:]


def timeline(fig, body):
    fig["points"] = []
    for n, l in body:
        when, sep, what = l.strip().partition(":")
        if not sep or not when.strip() or not what.strip():
            raise PanError(f"{n}행: '시점 : 사건'")
        what = what.strip()
        fig["points"].append((when.strip(), what.rstrip("★").strip(), what.endswith("★")))
    if not 2 <= len(fig["points"]) <= LIMITS["points"]:
        raise PanError(f"시간은 2~{LIMITS['points']}시점")


def flow(fig, body):
    """'단계 : 판정 | 설명' — 판정은 O·X·△·- . X 에서 판단이 멈춘다."""
    fig["stages"] = []
    for n, l in body:
        key, sep, val = l.strip().partition(":")
        if not sep or not key.strip():
            raise PanError(f"{n}행: '단계 : 판정 | 설명'")
        segs = [v.strip() for v in val.split("|")]
        mark = segs[0] if segs and segs[0] in MARKS else ""
        notes = [v for v in (segs[1:] if mark or (segs and not segs[0]) else segs) if v]
        hot = bool(notes) and notes[-1].endswith("!")
        if hot:
            notes[-1] = notes[-1].rstrip("!").strip()
        if width(key.strip(), 1) > 9:
            raise PanError(f"{n}행: 단계 이름이 길다(한글 9자까지)")
        fig["stages"].append({"key": key.strip(), "mark": {"○": "O", "×": "X"}.get(mark, mark), "notes": notes, "hot": hot})
    if not 2 <= len(fig["stages"]) <= LIMITS["flow"]:
        raise PanError(f"흐름은 2~{LIMITS['flow']}단계")


# ── 그리기 ──────────────────────────────────────────────────────────────

import os
# Renderer helpers live in pan/pan_svg.py
_HERE = os.path.dirname(os.path.abspath(__file__))
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)
import pan_svg as _svg
from pan_svg import (
    Pen, draw_title, draw_tail, bezier, hits, quad, stroke, edge_class,
    draw_relation, draw_legend, draw_branches, draw_table, draw_timeline,
    draw_flow, rough, hachure, smooth, draw_sketch,
)
_svg.bind({
    "OPS": OPS, "CUT": CUT, "STEP": STEP, "DEAD": DEAD, "PAD": PAD,
    "INK": INK, "STYLE": STYLE, "PanError": PanError, "width": width, "wrap": wrap,
})


# ── 스케치: 좌표로 직접 그리는 판 ──────────────────────────────────────
# 관계도로 담기 어려운 모양(건물 배치도, 경계선, 통행로, 사고 현장)을 손으로 그리듯 적는다.
# 선은 Excalidraw 처럼 두 번 긋는다(rough.js 의 두 겹 획). 좌표는 판 왼쪽 위가 0 0, 단위 px.
SKETCH = {"크기": (2, 2), "땅": (3, 3), "집": (2, 4), "네모": (4, 4), "원": (3, 4), "선": (4, 80), "손": (6, 160), "글": (2, 2)}
SK_STYLE = {"빨강": "r", "파랑": "u", "점선": "d", "점점": "o", "굵게": "b", "가늘게": "t", "->": "->", "<->": "<->", "빗금": "fill", "닫기": "close"}
SK_LIMIT = 900


def sketch(fig, body):
    fig["items"], fig["size"] = [], None
    for n, l in body:
        head, _, label = l.strip().partition(":")
        words = head.split()
        kind = words[0] if words else ""
        if kind not in SKETCH:
            raise PanError(f"{n}행: 스케치의 줄은 {'·'.join(SKETCH)} 로 시작한다")
        nums, styles = [], []
        for w in words[1:]:
            try:
                nums.append(float(w))
            except ValueError:
                if w not in SK_STYLE:
                    raise PanError(f"{n}행: '{w}' — 모양 낱말은 {' '.join(SK_STYLE)}")
                styles.append(SK_STYLE[w])
        lo, hi = SKETCH[kind]
        if not lo <= len(nums) <= hi or (kind in ("선", "손") and len(nums) % 2):
            raise PanError(f"{n}행: {kind} 의 숫자 개수가 맞지 않다({lo}~{hi}개{', 짝수' if kind in ('선', '손') else ''})")
        if any(not -5 <= v <= SK_LIMIT for v in nums):
            raise PanError(f"{n}행: 좌표는 0~{SK_LIMIT}")
        label = label.strip()
        hot = label.endswith("!")
        label = label.rstrip("!").strip()
        if kind == "글" and not label:
            raise PanError(f"{n}행: 글 x y : 내용")
        if kind == "크기":
            fig["size"] = nums
            continue
        fig["items"].append({"kind": kind, "nums": nums, "styles": styles, "label": label, "hot": hot, "line": n})
    if not fig["items"]:
        raise PanError("스케치에 그린 것이 없다")
    if len(fig["items"]) > 80:
        raise PanError("스케치는 80줄까지. 넘으면 둘로 나눈다")




# ── Excalidraw 가져오기: .excalidraw(JSON) → 스케치 원고 ──────────────────

def from_excalidraw(data, title="스케치"):
    """Excalidraw 에서 그린 것을 판서 스케치 원고로 옮긴다. 원고는 글이라 교안·해설에 그대로 넣고 고칠 수 있다."""
    els = [e for e in data.get("elements", []) if not e.get("isDeleted")]
    if not els:
        raise PanError("Excalidraw 파일에 요소가 없다")
    bound = {e["containerId"]: e for e in els if e.get("type") == "text" and e.get("containerId")}

    def pts(e):
        return [(e["x"] + px, e["y"] + py) for px, py in (e.get("points") or [[0, 0]])]

    xs, ys = [], []
    for e in els:
        if e.get("type") in ("line", "arrow", "freedraw"):
            for x, y in pts(e):
                xs.append(x)
                ys.append(y)
        else:
            xs += [e["x"], e["x"] + e.get("width", 0)]
            ys += [e["y"], e["y"] + e.get("height", 0)]
    x0, y0 = min(xs), min(ys)
    k = min(1.0, 760 / max(max(xs) - x0, 1), 860 / max(max(ys) - y0, 1))  # 판 안으로 줄인다

    def X(x):
        return round((x - x0) * k + 10)

    def Y(y):
        return round((y - y0) * k + 10)

    def style(e):
        out = []
        col = (e.get("strokeColor") or "").lower()
        if col.startswith("#") and len(col) >= 7:
            r, g, b = int(col[1:3], 16), int(col[3:5], 16), int(col[5:7], 16)
            if r > 150 and g < 120 and b < 120:
                out.append("빨강")
            elif b > 150 and r < 120:
                out.append("파랑")
        if e.get("strokeStyle") == "dashed":
            out.append("점선")
        elif e.get("strokeStyle") == "dotted":
            out.append("점점")
        if (e.get("strokeWidth") or 1) >= 4:
            out.append("굵게")
        if e.get("fillStyle") in ("hachure", "cross-hatch") and (e.get("backgroundColor") or "transparent") != "transparent":
            out.append("빗금")
        return out

    def text_of(e):
        t = bound.get(e.get("id"))
        return " ".join((t.get("text") or t.get("originalText") or "").split()).replace(":", "·") if t else ""

    lines = [f"스케치 {title}"]
    for e in els:
        t = e.get("type")
        lab = text_of(e)
        tail = (" : " + lab) if lab else ""
        st = style(e)
        if t == "rectangle":
            lines.append(" ".join(["네모", str(X(e["x"])), str(Y(e["y"])), str(max(1, round(e["width"] * k))), str(max(1, round(e["height"] * k)))] + st) + tail)
        elif t == "ellipse":
            rx, ry = max(1, round(e["width"] * k / 2)), max(1, round(e["height"] * k / 2))
            lines.append(" ".join(["원", str(X(e["x"]) + rx), str(Y(e["y"]) + ry), str(rx), str(ry)] + st) + tail)
        elif t == "diamond":
            x, y, w, h = X(e["x"]), Y(e["y"]), round(e["width"] * k), round(e["height"] * k)
            lines.append(" ".join(["선", f"{x + w // 2} {y}", f"{x + w} {y + h // 2}", f"{x + w // 2} {y + h}", f"{x} {y + h // 2}", "닫기"] + st) + tail)
        elif t in ("line", "arrow"):
            p = pts(e)[:40]
            if len(p) < 2:
                continue
            end = e.get("endArrowhead", "arrow" if t == "arrow" else None)
            arrow = (["<->"] if e.get("startArrowhead") else ["->"]) if end else []
            lines.append(" ".join(["선"] + [f"{X(x)} {Y(y)}" for x, y in p] + arrow + st) + tail)
        elif t == "freedraw":
            p = pts(e)
            step = max(1, len(p) // 60)
            p = p[::step] + ([p[-1]] if (len(p) - 1) % step else [])
            if len(p) >= 3:
                lines.append(" ".join(["손"] + [f"{X(x)} {Y(y)}" for x, y in p] + st))
        elif t == "text" and not e.get("containerId"):
            body = " | ".join(l.strip() for l in (e.get("text") or "").split("\n") if l.strip()).replace(":", "·")
            if body:
                lines.append(f"글 {X(e['x'])} {Y(e['y']) + 16} : {body}")
    return "\n".join(lines) + "\n"


def describe(fig):
    """화면낭독기와 검색을 위한 글 설명."""
    if fig["kind"] == "관계도":
        parts = []
        for e in fig["edges"]:
            if e["leg"] == 0:
                continue
            a = f"{e['a']}이 {e['via']}을 거쳐" if e["leg"] == 1 else e["a"]
            parts.append(f"{a} {e['op']} {e['b']}({OPS[e['op']]['name']})" + (f" {e['label']}" if e["label"] else "")
                         + (" (효력 없음)" if e["cut"] else ""))
        parts += [f"{k} {t}" for k, t in fig["steps"]]
        parts += [f"등기부 {r['name']}: " + ", ".join(f"{a} {b}" for a, b in r["rows"]) for r in fig["registers"]]
    elif fig["kind"] == "대비":
        parts = [f"{k}: {' '.join(v)}" for k, v in fig["rows"]]
    elif fig["kind"] == "표":
        parts = [f"{r[0]} — " + ", ".join(f"{h} {c}" for h, c in zip(fig["head"][1:], r[1:])) for r in fig["cells"]]
    elif fig["kind"] == "스케치":
        parts = [it["label"] for it in fig["items"] if it["label"]]
    elif fig["kind"] == "흐름":
        parts = [f"{s['key']} {s['mark']} {' '.join(s['notes'])}".strip() for s in fig["stages"]]
    else:
        parts = [f"{w} {t}" for w, t, _ in fig["points"]]
    return "; ".join(parts + fig["notes"] + ([f"결론: {fig['end']}"] if fig["end"] else []))


def render(src):
    fig = parse(src)
    pen = Pen(src)
    top = draw_title(pen, fig)
    draw = {"관계도": draw_relation, "대비": draw_branches, "표": draw_table, "시간": draw_timeline, "흐름": draw_flow, "스케치": draw_sketch}[fig["kind"]]
    bottom, w = draw(pen, fig, top)
    bottom, w = draw_tail(pen, fig, bottom + 10, max(w, PAD * 2 + width(fig["title"], 19)))
    w, h = math.ceil(w), math.ceil(bottom + PAD - 8)
    # 좁은 화면에서 그림은 80%까지만 줄고(글씨 약 14px), 그 아래로는 틀 안에서 옆으로 민다.
    return (f'<svg class="pan" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" '
            f'style="max-width:100%;min-width:{min(w, int(w * 0.8))}px;height:auto" aria-label="{html.escape(fig["title"])}">'
            f'<title>{html.escape(fig["title"])}</title><desc>{html.escape(describe(fig))}</desc>{STYLE}{"".join(pen.out)}</svg>')


FENCE = re.compile(r"^```pan[ \t]*\n(.*?)^```", re.S | re.M)


def fenced(md):
    return [(md[:m.start()].count("\n") + 2, m.group(1)) for m in FENCE.finditer(md)]


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if not (cmd in ("check", "render", "catalog") and len(sys.argv) == 3 or cmd == "gallery" and len(sys.argv) == 4
            or cmd == "excalidraw" and len(sys.argv) in (3, 4)):
        sys.exit(__doc__)
    src = open(sys.argv[2], encoding="utf-8").read()
    if cmd == "excalidraw":
        import json
        try:
            out = from_excalidraw(json.loads(src), sys.argv[3] if len(sys.argv) == 4 else "스케치")
            render(out)  # 옮긴 원고가 판서 검사를 통과하는지까지 본다
        except PanError as e:
            sys.exit(f"✗ {e}")
        sys.stdout.write(out)
        return
    if cmd in ("catalog", "gallery"):
        figs, bad, out = fenced(src), 0, []
        for line, body in figs:
            try:
                svg = render(body)
                out.append(f"<figure>{svg}<figcaption>{line}행</figcaption></figure>")
            except PanError as e:
                bad += 1
                print(f"✗ {line}행 그림: {e}")
        if cmd == "gallery":
            open(sys.argv[3], "w", encoding="utf-8").write(
                "<!doctype html><meta charset=utf-8><title>판서 갤러리</title>"
                "<style>body{margin:0;padding:24px;background:#f6f4ef;display:flex;flex-wrap:wrap;gap:20px}"
                "figure{margin:0;background:#fff;border-radius:10px;padding:8px;box-shadow:0 1px 3px #0002}"
                "figcaption{font:12px sans-serif;color:#888}</style>" + "".join(out))
        print(f"{len(figs) - bad}/{len(figs)} 통과")
        sys.exit(1 if bad or not figs else 0)
    try:
        out = render(src)
        if cmd == "check":
            fig = parse(src)
            print(f"통과: {fig['kind']} · {fig['title']}")
        else:
            sys.stdout.write(out)
    except PanError as e:
        sys.exit(f"✗ {e}")


if __name__ == "__main__":
    main()
