"""판서(板書) SVG 렌더러 — pan.py 에서 분리한 그리기 부품."""
import html
import math
import random
import zlib

OPS = CUT = STEP = DEAD = PAD = INK = STYLE = PanError = width = wrap = None


def bind(ns):
    globals().update(ns)


class Pen:
    def __init__(self, src):
        self.rnd = random.Random(zlib.crc32(src.encode("utf-8")))
        self.out = []

    def j(self, amount):
        return self.rnd.uniform(-amount, amount)

    def line(self, p, q, cls="", bend=0.0):
        (x1, y1), (x2, y2) = p, q
        length = math.hypot(x2 - x1, y2 - y1) or 1
        nx, ny = -(y2 - y1) / length, (x2 - x1) / length
        k = bend + self.j(min(3.0, length * 0.02))
        cx, cy = (x1 + x2) / 2 + nx * k, (y1 + y2) / 2 + ny * k
        self.out.append(f'<path class="s {cls}" d="M{x1:.1f} {y1:.1f}Q{cx:.1f} {cy:.1f} {x2:.1f} {y2:.1f}"/>')
        return cx, cy

    def box(self, x, y, w, h, cls=""):
        o = 2.5  # 모서리를 조금 지나쳐 긋는다
        for p, q in (((x - o, y), (x + w + o, y)), ((x + w, y - o), (x + w, y + h + o)),
                     ((x + w + o, y + h), (x - o, y + h)), ((x, y + h + o), (x, y - o))):
            self.line((p[0] + self.j(.8), p[1] + self.j(.8)), (q[0] + self.j(.8), q[1] + self.j(.8)), cls)

    def head(self, tip, toward, big=False, cls=""):
        ang = math.atan2(tip[1] - toward[1], tip[0] - toward[0])
        size = 15 if big else 12
        for side in (0.42, -0.42):
            a = ang + math.pi + side + self.j(.05)
            self.line(tip, (tip[0] + math.cos(a) * size, tip[1] + math.sin(a) * size), cls)

    def tip(self, kind, tip, toward, big=False, cls=""):
        """선 끝 모양. open: 열린 촉, double: 겹촉(이전), hollow: 빈 삼각(종속), ring: 고리(귀속)."""
        ang = math.atan2(tip[1] - toward[1], tip[0] - toward[0])
        ux, uy = math.cos(ang), math.sin(ang)
        if kind == "open":
            self.head(tip, toward, big, cls)
        elif kind == "double":
            self.head(tip, toward, big, cls)
            self.head((tip[0] - ux * 8, tip[1] - uy * 8), toward, big, cls)
        elif kind == "hollow":
            s, w = 15, 0.45
            pts = [tip] + [(tip[0] - math.cos(ang + d) * s, tip[1] - math.sin(ang + d) * s) for d in (w, -w)]
            self.out.append('<path class="s pf {}" d="M{:.1f} {:.1f}L{:.1f} {:.1f}L{:.1f} {:.1f}Z"/>'.format(cls, *pts[0], *pts[1], *pts[2]))
        elif kind == "ring":
            self.out.append(f'<circle class="s pf {cls}" cx="{tip[0] - ux * 6:.1f}" cy="{tip[1] - uy * 6:.1f}" r="6"/>')

    def text(self, x, y, s, size, cls="", anchor="start", weight=400, halo=False):
        # 필기 글꼴은 같은 크기의 고딕보다 작게 보인다. 자리 계산은 그대로 두고 글자만 키운다.
        self.out.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size * INK:.1f}" font-weight="{weight}" text-anchor="{anchor}" '
                        f'class="{cls}{" h" if halo else ""}">{html.escape(s)}</text>')

    def badge(self, x, y, k, cls="nb"):
        """사건 번호를 동그라미 안 숫자로. ①은 필기 글꼴에서 작게 뭉개지므로 직접 그린다."""
        num = str(STEP.index(k) + 1)
        self.out.append(f'<circle class="{cls}" cx="{x:.1f}" cy="{y:.1f}" r="9.5"/>')
        self.out.append(f'<text x="{x:.1f}" y="{y + 4.4:.1f}" font-size="{12.5 if len(num) == 1 else 10.5}" font-weight="700" '
                        f'text-anchor="middle" class="nt">{num}</text>')

    def marker(self, x, y, w, h=11):
        self.out.append(f'<path class="mk" d="M{x - 3:.1f} {y + self.j(1.5):.1f}L{x + w + 4:.1f} {y + self.j(1.5):.1f}'
                        f'L{x + w + 2:.1f} {y + h:.1f}L{x - 1:.1f} {y + h + self.j(1.5):.1f}Z"/>')


def draw_title(pen, fig):
    pen.marker(PAD, 27, width(fig["title"], 19) * 0.86)
    pen.text(PAD, 36, fig["title"], 19, weight=700)
    return 62


def draw_tail(pen, fig, y, w):
    for note in fig["notes"]:
        pen.text(PAD + 4, y + 16, "· " + note, 15.5, "m")
        w = max(w, PAD * 2 + width("· " + note, 15.5) * INK)
        y += 24
    if fig["end"]:
        y += 8
        x = PAD + 4
        if fig["star"]:
            pen.text(x, y + 19, "★", 19, "rt")
            x += 24
        pen.line((x, y + 12), (x + 20, y + 12), "r")
        pen.head((x + 20, y + 12), (x, y + 12), cls="r")
        pen.text(x + 30, y + 18, fig["end"], 17.5, "rt", weight=700)
        w = max(w, x + 30 + width(fig["end"], 17.5) * INK + PAD)
        y += 32
    return y, w


def bezier(p, c, q, t):
    u = 1 - t
    return u * u * p[0] + 2 * u * t * c[0] + t * t * q[0], u * u * p[1] + 2 * u * t * c[1] + t * t * q[1]


def hits(box, other):
    return box[0] < other[2] and other[0] < box[2] and box[1] < other[3] and other[1] < box[3]


def quad(p, c, q):
    return f"M{p[0]:.1f} {p[1]:.1f}Q{c[0]:.1f} {c[1]:.1f} {q[0]:.1f} {q[1]:.1f}"


def stroke(pen, op, p, c, q, cls):
    """선 몸통. 모양은 OPS 의 line 값을 따른다."""
    kind = OPS[op]["line"]
    if kind == "zigzag":  # 침해·범행: 번개처럼 꺾인 선. 끝 18px 은 곧게 두어 촉이 또렷하다.
        n = max(6, int(math.hypot(q[0] - p[0], q[1] - p[1]) / 9))
        pts = []
        for i in range(n + 1):
            t = i / n
            x, y = bezier(p, c, q, t)
            if 0 < i < n - 1:
                dx, dy = bezier(p, c, q, min(1, t + 0.01))
                L = math.hypot(dx - x, dy - y) or 1
                amp = 4.5 * (1 if i % 2 else -1)
                x, y = x - (dy - y) / L * amp, y + (dx - x) / L * amp
            pts.append(f"{x:.1f} {y:.1f}")
        pen.out.append(f'<path class="s {cls}" d="M{"L".join(pts)}"/>')
    elif kind == "double":  # 결합·공동: 겹선
        L = math.hypot(q[0] - p[0], q[1] - p[1]) or 1
        nx, ny = -(q[1] - p[1]) / L * 2.6, (q[0] - p[0]) / L * 2.6
        for s in (1, -1):
            pen.out.append(f'<path class="s t {cls}" d="{quad((p[0] + nx * s, p[1] + ny * s), (c[0] + nx * s, c[1] + ny * s), (q[0] + nx * s, q[1] + ny * s))}"/>')
    else:
        extra = {"dash": "d", "dot": "o", "thin": "t"}.get(kind, "")
        pen.out.append(f'<path class="s {extra} {cls}" d="{quad(p, (c[0] + pen.j(2), c[1] + pen.j(2)), q)}"/>')


def edge_class(e):
    spec = OPS[e["op"]]
    color = "r" if e["hot"] else spec.get("color", "")
    return " ".join(filter(None, ("b" if spec.get("bold") else "", color)))


def draw_relation(pen, fig, top):
    start = len(pen.out)
    cols = max(map(len, fig["grid"]))
    cw, ch = (190, 128) if cols <= 4 else (164, 132)
    size = 27 if cols <= 4 else 24
    pos = {c: (PAD + ci * cw + cw / 2, top + ri * ch + 40) for ri, row in enumerate(fig["grid"]) for ci, c in enumerate(row) if c != "."}
    built = fig["built"]
    for house, land in built.items():  # 집의 바닥(중심+18)이 땅 선(중심+4)에 닿게
        pos[house] = (pos[land][0], pos[land][1] - 14)
    twin = {**built, **{v: k for k, v in built.items()}}
    zones = [g for g in fig["groups"] if g["zone"]]
    ext = {}  # 이름 → (반폭, 위 반높이, 아래 반높이)
    node_out = []
    main = pen.out
    pen.out = node_out  # 당사자는 영역 바탕보다 위에 그린다
    for key, (x, y) in pos.items():
        node = fig["nodes"][key]
        shape, tw = node["shape"], width(key, size)
        if shape == "토지" and key in twin:  # 건물이 선 땅: 이름은 왼쪽 끝으로 비켜 쓴다
            hw, up = max(78, width(key, 18) + 52), 50
            pen.text(x - hw + 4, y - 5, key, 18, weight=700)
            pen.line((x - hw, y + 4), (x + hw, y + 4), "b")
            for k in range(int(hw * 2 // 16)):
                pen.line((x - hw + 8 + k * 16, y + 9), (x - hw + 2 + k * 16, y + 16), "g")
            down = 18
        elif shape == "건물" and node.get("on"):  # 땅 위의 집: 이름표는 지붕 위로
            hw, up, down = max(26, width(key, 17) / 2 + 9), 34, 18
            pen.out.append(f'<rect class="pf" x="{x - hw:.1f}" y="{y - 12:.1f}" width="{hw * 2:.1f}" height="30"/>')
            pen.box(x - hw, y - 12, hw * 2, 30)
            pen.line((x - hw - 7, y - 10), (x, y - 32))
            pen.line((x, y - 32), (x + hw + 7, y - 10))
            pen.text(x, y + 11, key, 17, anchor="middle", weight=700)
            if node["cap"]:
                pen.text(x, y - 40, node["cap"], 14.5, "m", anchor="middle")
                hw, up = max(hw, width(node["cap"], 14.5) / 2 + 2), 56
            node = {**node, "cap": ""}
        elif shape == "토지":
            hw, up = max(58, width(key, 18) / 2 + 12), 22
            pen.text(x, y - 5, key, 18, anchor="middle", weight=700)
            pen.line((x - hw, y + 4), (x + hw, y + 4), "b")
            for k in range(int(hw * 2 // 16)):  # 땅의 빗금
                pen.line((x - hw + 8 + k * 16, y + 9), (x - hw + 2 + k * 16, y + 16), "g")
            down = 18
        elif shape == "건물":
            hw, up, down = max(26, width(key, 17) / 2 + 9), 34, 20
            pen.box(x - hw, y - 12, hw * 2, 30)
            pen.line((x - hw - 7, y - 10), (x, y - 32))
            pen.line((x, y - 32), (x + hw + 7, y - 10))
            pen.text(x, y + 11, key, 17, anchor="middle", weight=700)
        elif shape == "물건":
            hw, up, down = width(key, 18) / 2 + 13, 18, 18
            pen.out.append(f'<rect class="s" x="{x - hw:.1f}" y="{y - 17:.1f}" width="{hw * 2:.1f}" height="33" rx="16"/>')
            pen.text(x, y + 6, key, 18, anchor="middle", weight=700)
        elif shape == "법인":  # 겹테두리 둥근 네모: 사람이 아닌 권리주체
            hw, up, down = width(key, 19) / 2 + 16, 22, 22
            for k in (0, 4):
                pen.out.append(f'<rect class="s{" t" if k else ""}" x="{x - hw + k:.1f}" y="{y - 20 + k:.1f}" width="{hw * 2 - 2 * k:.1f}" '
                               f'height="{40 - 2 * k}" rx="{9 - k}"/>')
            pen.text(x, y + 7, key, 19, anchor="middle", weight=700)
        elif shape == "기관":  # 지붕과 받침: 국가·법원·검사·행정청
            hw, up, down = max(30, width(key, 17) / 2 + 12), 30, 22
            pen.box(x - hw, y - 15, hw * 2, 33)
            pen.line((x - hw - 6, y - 15), (x, y - 28))
            pen.line((x, y - 28), (x + hw + 6, y - 15))
            pen.line((x - hw - 6, y + 18), (x + hw + 6, y + 18), "b")
            pen.text(x, y + 8, key, 17, anchor="middle", weight=700)
        elif shape == "문서":  # 귀접힌 종이: 어음·수표·증권·계약서·처분서
            hw, up, down = width(key, 17) / 2 + 15, 20, 20
            pen.out.append(f'<path class="s pf" d="M{x - hw:.1f} {y - 19:.1f}L{x + hw - 10:.1f} {y - 19:.1f}L{x + hw:.1f} {y - 9:.1f}'
                           f'L{x + hw:.1f} {y + 18:.1f}L{x - hw:.1f} {y + 18:.1f}Z"/>')
            pen.line((x + hw - 10, y - 19), (x + hw - 10, y - 9), "t")
            pen.line((x + hw - 10, y - 9), (x + hw, y - 9), "t")
            pen.text(x, y + 6, key, 17, anchor="middle", weight=700)
        else:
            hw, up, down = tw / 2 + 12, 24, 20
            if shape == "owner":
                pen.box(x - tw / 2 - 9, y - 21, tw + 18, 40)
            else:  # 사람 뒤에 옅은 바탕: 글자만 떠 있지 않게
                pen.out.append(f'<ellipse class="sf" cx="{x:.1f}" cy="{y:.1f}" rx="{tw / 2 + 13:.1f}" ry="21"/>')
            pen.text(x, y + 9, key, size, anchor="middle", weight=700)
        if node["cap"]:
            pen.text(x, y + down + 18, node["cap"], 14.5, "m", anchor="middle")
            hw, down = max(hw, width(node["cap"], 14.5) / 2 + 2), down + 22
        if node["badges"]:
            ws = [width(b, 12.5) + 14 for b in node["badges"]]
            bx = x - (sum(ws) + 5 * (len(ws) - 1)) / 2
            for b, bw in zip(node["badges"], ws):
                pen.out.append(f'<rect class="s t pf" x="{bx:.1f}" y="{y + down + 5:.1f}" width="{bw:.1f}" height="19" rx="9.5"/>')
                pen.text(bx + bw / 2, y + down + 19, b, 12.5, anchor="middle", weight=700)
                bx += bw + 5
            hw, down = max(hw, (sum(ws) + 5 * (len(ws) - 1)) / 2 + 2), down + 25
        if node["flag"]:
            pen.text(x, y + down + 16, node["flag"], 13.5, "rt", anchor="middle", weight=700)
            down += 18
        ext[key] = (hw, up, down)
    pen.out = main
    taken = [(x - ext[k][0], y - ext[k][1], x + ext[k][0], y + ext[k][2]) for k, (x, y) in pos.items()]

    def edge_point(key, toward):
        x, y = pos[key]
        dx, dy = toward[0] - x, toward[1] - y
        hw, up, down = ext[key]
        rx, ry = hw + 5, (down + 11 if dy > 0 else up + 5)
        t = 1 / math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2)
        return x + dx * t, y + dy * t

    # 1) 선의 자리부터 모두 정한다. 그래야 설명 글이 다른 선을 피해 앉는다.
    pairs, shapes = {}, []
    for e in fig["edges"]:
        pairs.setdefault(frozenset((e["a"], e["b"])), []).append(e)
    for group in pairs.values():
        first, second = sorted(group[0][k] for k in ("a", "b"))
        (ax, ay), (bx, by) = pos[first], pos[second]
        length = math.hypot(bx - ax, by - ay)
        ux, uy = -(by - ay) / length, (bx - ax) / length  # 쌍마다 고정된 수직 방향
        for i, e in enumerate(group):
            off = (i - (len(group) - 1) / 2) * 34
            shift = (ux * off * 0.55, uy * off * 0.55)
            a = (pos[e["a"]][0] + shift[0], pos[e["a"]][1] + shift[1])
            b = (pos[e["b"]][0] + shift[0], pos[e["b"]][1] + shift[1])
            p, q = edge_point(e["a"], b), edge_point(e["b"], a)
            p, q = (p[0] + shift[0], p[1] + shift[1]), (q[0] + shift[0], q[1] + shift[1])
            forward = 1 if e["a"] == first else -1
            bow = off * 0.5 + e["bend"] * 52 * forward  # 쌍의 고정 방향 기준
            c = ((p[0] + q[0]) / 2 + ux * bow * 2, (p[1] + q[1]) / 2 + uy * bow * 2)
            samples = [bezier(p, c, q, t / 16) for t in range(17)]
            for k, box in zip(pos, taken):
                if k in (e["a"], e["b"]) or twin.get(k) in (e["a"], e["b"]):
                    continue
                if any(box[0] + 4 < sx < box[2] - 4 and box[1] + 4 < sy < box[3] - 4 for sx, sy in samples[2:-2]):
                    raise PanError(f"{e['line']}행: 선 {e['a']}→{e['b']} 이 '{k}' 을 지나간다. 배치를 바꾸거나 '휨+'·'휨-' 로 돌린다")
            shapes.append({"e": e, "p": p, "q": q, "c": c, "samples": samples, "u": (ux, uy), "off": off, "bow": bow * forward})

    dots = [(s, id(sh)) for sh in shapes for s in sh["samples"]]
    # 영역(법인·국가·회사 안)은 옅은 바탕을 맨 아래에 깐다.
    for g in fig["groups"]:
        boxes = [taken[list(pos).index(m)] for m in g["members"]]
        x1, y1 = min(b[0] for b in boxes) - 14, min(b[1] for b in boxes) - 14
        x2, y2 = max(b[2] for b in boxes) + 14, max(b[3] for b in boxes) + 10
        cls = "zone" if g["zone"] else "s g"
        pen.out.append(f'<rect class="{cls}" x="{x1:.1f}" y="{y1:.1f}" width="{x2 - x1:.1f}" height="{y2 - y1:.1f}" rx="14"/>')
        g["rect"] = (x1, y1, x2, y2)
    pen.out += node_out
    for g in fig["groups"]:
        x1, y1, x2, y2 = g["rect"]
        tw = width(g["name"], 13.5)
        # 이름은 네 귀퉁이 가운데 선과 글이 가장 덜 지나는 곳에 붙인다.
        spots = [(x1 + 8, y1 - 5), (x2 - 8 - tw, y1 - 5), (x1 + 8, y2 + 15), (x2 - 8 - tw, y2 + 15)]
        cost = lambda x, y: sum(3 for (sx, sy), _ in dots if x - 3 < sx < x + tw + 3 and y - 14 < sy < y + 4) + sum(12 for o in taken if hits((x, y - 13, x + tw, y + 3), o))
        x, y = min(spots, key=lambda sp: cost(*sp))
        pen.text(x, y, g["name"], 13.5, "m", halo=True, weight=700 if g["zone"] else 400)
        taken.append((x, y - 13, x + tw, y + 3))
    gx = sum(x for x, _ in pos.values()) / len(pos)
    gy = sum(y for _, y in pos.values()) / len(pos)
    # 2) 긋는다.
    for sh in shapes:
        e, p, q, c = sh["e"], sh["p"], sh["q"], sh["c"]
        spec, cls = OPS[e["op"]], edge_class(e)
        stroke(pen, e["op"], p, c, q, cls)
        big = bool(spec.get("bold"))
        if spec.get("head") and e["leg"] != 0:
            pen.tip(spec["head"], q, c, big, cls)
        if spec.get("tail"):
            pen.tip(spec["tail"], p, c, big, cls)
        if e["leg"] == 0:  # 거쳐 가는 자리: 작은 고리로 '이 사람을 통해'를 보인다
            pen.out.append(f'<circle class="s pf {cls}" cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="4.5"/>')
        if e["cut"]:
            m1, m2 = bezier(p, c, q, 0.27), bezier(p, c, q, 0.33)
            length = math.hypot(m2[0] - m1[0], m2[1] - m1[1]) or 1
            tx, ty = (m2[0] - m1[0]) / length, (m2[1] - m1[1]) / length
            for k in (-4, 4):
                cx, cy = m1[0] + tx * k, m1[1] + ty * k
                pen.line((cx - ty * 9 + tx * 5, cy + tx * 9 + ty * 5), (cx + ty * 9 - tx * 5, cy - tx * 9 - ty * 5), "r")
    # 3) 설명 글. 당사자·다른 글·다른 선과 가장 덜 겹치는 자리를 고른다. 사건 번호는 동그라미 배지로.
    for sh in shapes:
        e = sh["e"]
        if not e["label"]:
            continue
        step = e["label"][0] if e["label"][0] in STEP else ""
        text = e["label"][1:].strip() if step else e["label"]
        lead = 23 if step else 0
        ux, uy = sh["u"]
        mid = bezier(sh["p"], sh["c"], sh["q"], 0.5)
        away = (mid[0] - gx) * ux + (mid[1] - gy) * uy
        prefer = 1 if sh["off"] > 0 or sh["bow"] > 0 else -1 if sh["off"] < 0 or sh["bow"] < 0 else \
            (1 if away > 6 else -1 if away < -6 else (1 if (uy < -0.01 or (abs(uy) < 0.01 and ux > 0)) else -1))
        tw, best = width(text, 15.5) + lead, None
        for rank, (side, t) in enumerate((s, t) for t in (0.5, 0.38, 0.62, 0.27, 0.73) for s in (prefer, -prefer)):
            at = bezier(sh["p"], sh["c"], sh["q"], t)
            lx, ly = ux * side, uy * side
            x, y = at[0] + lx * 14, at[1] + ly * 14 + (0 if ly < -0.3 else 13 if ly > 0.3 else 5)
            left = x - tw / 2 if abs(lx) < 0.5 else x if lx > 0 else x - tw
            box = (left - 3, y - 15, left + tw + 3, y + 5)
            cost = rank * 0.4 + sum(12 for o in taken if hits(box, o)) + (40 if box[0] < 2 else 0)
            cost += sum(3 for (sx, sy), owner in dots if owner != id(sh) and box[0] < sx < box[2] and box[1] < sy < box[3])
            cost += sum(1.5 for (sx, sy), owner in dots if owner == id(sh) and box[0] + 2 < sx < box[2] - 2 and box[1] + 2 < sy < box[3] - 2)
            if best is None or cost < best[0]:
                best = (cost, left, y, box)
        _, left, y, box = best
        taken.append(box)
        red = e["cut"] or e["hot"]
        blue = OPS[e["op"]].get("color") == "u"
        if step:
            pen.badge(left + 9.5, y - 5, step, "nbr" if red else "nbu" if blue else "nb")
        if text:
            pen.text(left + lead, y, text, 15.5, "rt" if red else "ut" if blue else "", halo=True, weight=700 if e["hot"] else 400)

    # 크게 휜 선과 그 설명이 판 밖(제목 쪽·오른쪽)으로 나가면 판을 넓힌다.
    ys = [b[1] for b in taken] + [y for sh in shapes for _, y in sh["samples"]]
    w = max(PAD * 2 + cols * cw, max(b[2] for b in taken) + PAD, max(x for sh in shapes for x, _ in sh["samples"]) + PAD)
    bottom = max(b[3] for b in taken) + 6
    ry = top + 6
    for reg in fig["registers"]:
        rows = reg["rows"]
        bw = max(124, max(width(f"{a}  {b}", 16) for a, b in rows) + 50, width("등기부 " + reg["name"], 14) + 24)
        x, bh = max(PAD * 2 + cols * cw - 4, max(b[2] for b in taken) + 14), 30 + len(rows) * 30
        pen.text(x + 2, ry + 10, "등기부 " + reg["name"], 14, "m", weight=700)
        pen.out.append(f'<rect class="sf" x="{x:.1f}" y="{ry + 18:.1f}" width="{bw:.1f}" height="{bh - 22:.1f}"/>')
        pen.box(x, ry + 18, bw, bh - 22)
        for i, (name, state) in enumerate(rows):
            yy = ry + 46 + i * 30
            dead = state in DEAD
            if i:
                pen.line((x + 8, yy - 23), (x + bw - 8, yy - 23), "g")
            pen.text(x + 14, yy, name, 17, weight=700)
            nw = width(name, 17)
            if dead:
                pen.line((x + 10, yy - 6), (x + 18 + nw, yy - 7), "r")
            pen.line((x + 22 + nw, yy - 6), (x + 36 + nw, yy - 6))
            pen.text(x + 42 + nw, yy, state, 15.5, "rt" if dead else "")
        w = max(w, x + bw + PAD)
        ry += bh + 22
    bottom = max(bottom, ry - 16 if fig["registers"] else 0)
    if fig["steps"]:
        y = bottom + 14
        pen.line((PAD, y), (min(w, 420) - PAD, y), "g")
        half = (len(fig["steps"]) + 1) // 2 if len(fig["steps"]) > 4 else len(fig["steps"])
        colw = max(width(t, 15.5) for _, t in fig["steps"]) * INK + 40
        hot = {e["label"][0] for e in fig["edges"] if e["label"][:1] and e["label"][0] in STEP and (e["hot"] or e["cut"])}
        for i, (k, text) in enumerate(fig["steps"]):
            cx, cy = PAD + 4 + (i // half) * colw, y + 27 + (i % half) * 27
            pen.badge(cx + 9.5, cy - 5, k, "nbr" if k in hot else "nb")
            pen.text(cx + 26, cy, text, 15.5)
        w = max(w, PAD * 2 + colw * (2 if half < len(fig["steps"]) else 1))
        bottom = y + 16 + half * 27
    bottom, w = draw_legend(pen, fig, bottom, w)
    dy = max(0, top - 2 - min(ys))
    if dy:
        pen.out.insert(start, f'<g transform="translate(0 {dy:.1f})">')
        pen.out.append("</g>")
    return bottom + dy, w


def draw_legend(pen, fig, bottom, w):
    """선 종류가 셋 이상이면 실제 선 모양으로 읽는 법을 붙인다. 쓴 것만, 쓴 순서대로."""
    seen = []
    for e in fig["edges"]:
        key = OPS[e["op"]]["name"]
        if key not in [k for k, _ in seen]:
            seen.append((key, e["op"]))
    if any(e["cut"] for e in fig["edges"]):
        seen.append(("효력 없음", "cut"))
    if len(seen) < 3:
        return bottom, w
    x, y = PAD + 4, bottom + 22
    limit = max(w, 560) - PAD
    for name, op in seen:
        item = 40 + width(name, 13) + 20
        if x + item > limit and x > PAD + 4:
            x, y = PAD + 4, y + 24
        p, q = (x, y - 4), (x + 30, y - 4)
        c = ((p[0] + q[0]) / 2, p[1])
        if op == "cut":
            pen.out.append(f'<path class="s" d="{quad(p, c, q)}"/>')
            for k in (-3, 3):
                pen.line((x + 15 + k - 3, y + 3), (x + 15 + k + 3, y - 11), "r")
        else:
            spec = OPS[op]
            cls = " ".join(filter(None, ("b" if spec.get("bold") else "", spec.get("color", ""))))
            stroke(pen, op, p, c, q, cls)
            if spec.get("head"):
                pen.tip(spec["head"], q, p, False, cls)
            if spec.get("tail"):
                pen.tip(spec["tail"], p, q, False, cls)
        pen.text(x + 38, y + 1, name, 13, "m")
        x += item
        w = max(w, x + PAD)
    return y + 12, w


def draw_branches(pen, fig, top):
    kw = max(width(k, 17) for k, _ in fig["rows"]) * INK  # 굵은 글자는 폭을 더 먹는다
    x0, xk = PAD + 6, PAD + 44
    xv = xk + kw + 30
    y, anchors, w = top, [], 0
    for key, vals in fig["rows"]:
        lines = [seg for v in vals for seg in wrap(v, 30)]
        cy = y + 16
        anchors.append(cy - 6)
        pen.text(xk, cy, key, 17, weight=700)
        pen.text(xk + kw + 10, cy, ":", 17, "m")
        for i, line in enumerate(lines):
            pen.text(xv, cy + i * 25, line, 16.5)
            w = max(w, xv + width(line, 16.5) + PAD)
        y += max(1, len(lines)) * 25 + 16
    apex = (x0, (anchors[0] + anchors[-1]) / 2)
    for ay in anchors:  # 필기의 갈래 괄호: 한 점에서 갈래마다 선을 뻗는다
        pen.line(apex, (xk - 9, ay))
    return y - 8, w


def draw_table(pen, fig, top):
    rows = [fig["head"]] + fig["cells"]
    wrapped = [[wrap(c, 16 if i else 9) or [""] for i, c in enumerate(r)] for r in rows]
    colw = [max(width(line, 16) for r in wrapped for line in r[i]) + 26 for i in range(len(fig["head"]))]
    xs = [PAD + 4 + sum(colw[:i]) for i in range(len(colw) + 1)]
    y = top
    for ri, r in enumerate(wrapped):
        hgt = max(len(c) for c in r) * 23 + 14
        if ri == 0:  # 머리줄에 옅은 바탕
            pen.out.append(f'<rect class="sf" x="{xs[0]:.1f}" y="{y:.1f}" width="{xs[-1] - xs[0]:.1f}" height="{hgt:.1f}"/>')
        for ci, cell in enumerate(r):
            for li, line in enumerate(cell):
                mark = line in ("O", "X", "△", "○", "×")
                pen.text(xs[ci] + 12, y + 24 + li * 23, line, 20 if mark else 16, "rt" if line in ("X", "×") else "m" if ri == 0 and ci == 0 else "",
                         weight=700 if ri == 0 or ci == 0 or mark else 400)
        y += hgt
        if ri == 0:
            pen.line((xs[0], y), (xs[-1], y), "b")
        elif ri < len(wrapped) - 1:
            pen.line((xs[0], y), (xs[-1], y), "g")
    for x in xs[1:-1]:
        pen.line((x, top + 4), (x, y - 2))
    return y + 4, xs[-1] + PAD


def draw_timeline(pen, fig, top):
    step = 168
    y = top + 44
    x0 = PAD + 30
    xs = [x0 + i * step + 30 for i in range(len(fig["points"]))]
    end = (xs[-1] + 96, y)
    pen.line((x0 - 18, y), end)
    pen.head(end, (x0, y))
    deepest = 0
    for x, (when, what, star) in zip(xs, fig["points"]):
        pen.line((x, y - 7), (x, y + 7), "b r" if star else "b")
        pen.text(x, y - 17, when, 15.5, "rt" if star else "m", anchor="middle", weight=700)
        if star:
            pen.text(x + width(when, 15.5) / 2 + 6, y - 17, "★", 14, "rt")
        lines = wrap(what, 9)
        for i, line in enumerate(lines):
            pen.text(x, y + 30 + i * 22, line, 16, anchor="middle", weight=700 if star else 400)
        deepest = max(deepest, len(lines))
    return y + 20 + deepest * 22, end[0] + PAD


def draw_flow(pen, fig, top):
    """단계별 판단(범죄체계·소송요건·심사 순서). X 를 만나면 그 뒤는 흐리게: 판단이 거기서 끝난다."""
    kw = max(width(s["key"], 17) for s in fig["stages"]) + 30
    x, y, w, stopped = PAD + 4, top + 4, 0, False
    for i, st in enumerate(fig["stages"]):
        lines = [seg for v in st["notes"] for seg in wrap(v, 26)] or [""]
        hgt = max(42, len(lines) * 23 + 16)
        red = st["mark"] == "X" and not stopped
        cls = "r" if red else "g" if stopped else ""
        if not stopped:
            pen.out.append(f'<rect class="sf" x="{x:.1f}" y="{y:.1f}" width="{kw:.1f}" height="{hgt:.1f}" rx="8"/>')
        pen.box(x, y, kw, hgt, cls)
        pen.text(x + kw / 2, y + hgt / 2 + 6, st["key"], 17, "m" if stopped else "rt" if red else "", anchor="middle", weight=700)
        mx = x + kw + 28
        if st["mark"] and not stopped:
            mc = "rt" if st["mark"] == "X" else "ut" if st["mark"] == "O" else "m"
            pen.text(mx, y + hgt / 2 + 8, st["mark"], 23, mc, anchor="middle", weight=700)
        elif stopped:
            pen.text(mx, y + hgt / 2 + 6, "·", 20, "m", anchor="middle")
        for li, line in enumerate(lines):
            pen.text(mx + 26, y + hgt / 2 + 6 - (len(lines) - 1) * 11.5 + li * 23, line, 15.5,
                     "m" if stopped else "rt" if st["hot"] else "", weight=700 if st["hot"] else 400)
            w = max(w, mx + 26 + width(line, 15.5) + PAD)
        if red:
            stopped = True
        y += hgt
        if i < len(fig["stages"]) - 1:
            pen.line((x + kw / 2, y + 4), (x + kw / 2, y + 22), "g" if stopped else "")
            if not stopped:
                pen.head((x + kw / 2, y + 22), (x + kw / 2, y + 4))
            y += 26
    return y + 4, max(w, x + kw + 80)


def rough(pen, pts, cls="", closed=False):
    """두 겹 획: 같은 길을 조금 어긋나게 두 번 긋는다. 둘째 획은 가늘게."""
    if closed:
        pts = pts + pts[:1]
    for k, extra in ((0, ""), (1, " t")):
        jit = 0.9 if k == 0 else 1.6
        for p, q in zip(pts, pts[1:]):
            pen.line((p[0] + pen.j(jit), p[1] + pen.j(jit)), (q[0] + pen.j(jit), q[1] + pen.j(jit)), cls + extra)


def hachure(pen, inside, box, cls):
    """빗금 칠: 45° 평행선을 모양 안쪽만 남긴다(Excalidraw 의 hachure)."""
    x1, y1, x2, y2 = box
    c = x1 + y1
    while c < x2 + y2:
        run = []
        for t in range(0, 102):
            x = x1 + (x2 - x1) * t / 100
            y = c - x
            if t <= 100 and y1 <= y <= y2 and inside(x, y):
                run.append((x, y))
            else:
                if len(run) > 1:
                    pen.line(run[0], run[-1], "hc " + cls)
                run = []
        c += 9


def smooth(pts):
    """Catmull-Rom 을 3차 베지어로: 손으로 그은 선을 부드럽게."""
    d = f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    for i in range(len(pts) - 1):
        p0, p1, p2 = pts[max(0, i - 1)], pts[i], pts[i + 1]
        p3 = pts[min(len(pts) - 1, i + 2)]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"
    return d


def draw_sketch(pen, fig, top):
    ox, oy = PAD, top
    right, bottom = 0, 0
    labels = []

    def P(x, y):
        return ox + x, oy + y

    for it in fig["items"]:
        k, v, st = it["kind"], it["nums"], it["styles"]
        color = "r" if (it["hot"] or "r" in st) else "u" if "u" in st else ""
        cls = " ".join(f for f in (color, "d" if "d" in st else "", "o" if "o" in st else "", "b" if "b" in st else "", "t" if "t" in st else "") if f)
        tcls = "rt" if color == "r" else "ut" if color == "u" else ""
        lab = it["label"]
        if k == "땅":  # 땅 x y 너비 : 이름 — 굵은 지표선과 빗금
            x, y, w = v
            a, b = P(x, y), P(x + w, y)
            pen.line(a, b, "b " + color)
            for i in range(int(w // 16)):
                pen.line((a[0] + 8 + i * 16, a[1] + 5), (a[0] + 2 + i * 16, a[1] + 12), "g")
            if lab:
                labels.append((a[0] + 4, a[1] + 30, lab, "start", tcls or "m"))
            right, bottom = max(right, b[0]), max(bottom, a[1] + 34)
        elif k == "집":  # 집 x(가운데) y(바닥) [너비 높이] : 이름
            x, y = v[:2]
            w, h = (v[2], v[3]) if len(v) == 4 else (64, 44)
            bx, by = P(x - w / 2, y - h)
            pen.out.append(f'<rect class="pf" x="{bx:.1f}" y="{by:.1f}" width="{w:.1f}" height="{h:.1f}"/>')
            rough(pen, [(bx, by), (bx + w, by), (bx + w, by + h), (bx, by + h)], cls, closed=True)
            rough(pen, [(bx - 8, by + 2), (bx + w / 2, by - h * 0.55), (bx + w + 8, by + 2)], cls)
            if lab:
                labels.append((bx + w / 2, by + h / 2 + 7, lab, "middle", tcls))
            right, bottom = max(right, bx + w + 8), max(bottom, by + h)
        elif k == "네모":
            x, y, w, h = v
            bx, by = P(x, y)
            if "fill" in st:
                hachure(pen, lambda px, py: True, (bx + 2, by + 2, bx + w - 2, by + h - 2), color)
            rough(pen, [(bx, by), (bx + w, by), (bx + w, by + h), (bx, by + h)], cls, closed=True)
            rows = wrap(lab, max(2, w / 17)) if lab else []
            for i, line in enumerate(rows):
                labels.append((bx + w / 2, by + h / 2 + 6 + i * 21 - (len(rows) - 1) * 10.5, line, "middle", tcls))
            right, bottom = max(right, bx + w), max(bottom, by + h)
        elif k == "원":
            x, y, rx = v[:3]
            ry = v[3] if len(v) == 4 else rx
            cx, cy = P(x, y)
            if "fill" in st:
                hachure(pen, lambda px, py: ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 < 0.92, (cx - rx, cy - ry, cx + rx, cy + ry), color)
            for extra in ("", " t"):
                pts = [(cx + (rx + pen.j(1.5)) * math.cos(t / 18 * math.pi), cy + (ry + pen.j(1.5)) * math.sin(t / 18 * math.pi)) for t in range(37)]
                pen.out.append(f'<path class="s {cls}{extra}" d="{smooth(pts)}"/>')
            if lab:
                labels.append((cx, cy + 6, lab, "middle", tcls))
            right, bottom = max(right, cx + rx), max(bottom, cy + ry)
        elif k in ("선", "손"):
            pts = [P(v[i], v[i + 1]) for i in range(0, len(v), 2)]
            if k == "손":
                pen.out.append(f'<path class="s fh {cls}" d="{smooth(pts + (pts[:1] if "close" in st else []))}"/>')
            else:
                rough(pen, pts, cls, closed="close" in st)
            if "->" in st or "<->" in st:
                pen.head(pts[-1], pts[-2], "b" in st, cls)
            if "<->" in st:
                pen.head(pts[0], pts[1], "b" in st, cls)
            if lab:
                i = (len(pts) - 1) // 2
                (x1, y1), (x2, y2) = pts[i], pts[i + 1]
                L = math.hypot(x2 - x1, y2 - y1) or 1
                nx, ny = -(y2 - y1) / L, (x2 - x1) / L
                if ny > 0:
                    nx, ny = -nx, -ny
                mx, my = (x1 + x2) / 2 + nx * 12, (y1 + y2) / 2 + ny * 12
                labels.append((mx, my, lab, "middle" if abs(nx) < 0.5 else "start" if nx > 0 else "end", tcls))
            right = max([right] + [x for x, _ in pts])
            bottom = max([bottom] + [y for _, y in pts])
        elif k == "글":
            x, y = P(*v)
            for i, line in enumerate(lab.split(" | ")):
                labels.append((x, y + i * 22, line, "start", tcls))
    for x, y, text, anchor, tc in labels:  # 글은 맨 위에, 흰 테두리로
        pen.text(x, y, text, 15.5, tc, anchor=anchor, halo=True, weight=700 if tc == "rt" else 400)
        tw = width(text, 15.5)
        right = max(right, x + (tw if anchor == "start" else tw / 2 if anchor == "middle" else 0))
        bottom = max(bottom, y + 6)
    if fig["size"]:
        right, bottom = max(right, ox + fig["size"][0]), max(bottom, oy + fig["size"][1])
    return bottom + 6, right + PAD

