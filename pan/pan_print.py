"""판서(pan) 출판 화풍 — 책 지면에 맞춘 그림.

pan.py 는 칠판 판서 화풍이다: 손글씨 글꼴, 떨리는 선, 형광펜 제목, 그림마다 범례.
책 지면에서는 그 화풍이 본문과 따로 논다. 이 모듈은 pan 을 불러 그리기 손만 바꾼다 — 문법·배치·검사는 원본 그대로.

  · 선: 떨림 없이 곧게(휨+/휨- 로 준 굽음만 남는다), 상자 모서리를 지나쳐 긋지 않는다
  · 제목: 그림 안에 찍지 않는다 — 원고의 〔그림 N-M 제목〕 캡션이 맡는다
  · 범례: 그림마다 붙이지 않는다 — 책 앞머리에 한 번(「관계도 읽는 법」)
  · 글꼴·색: --pan-* 변수로 책 CSS 를 따른다. 대체값은 책 본문 고딕과 무채색
"""
import pan

pan.INK = 1.0  # 필기 글꼴 보정을 끈다 — 책 고딕은 자리 계산(width) 그대로 맞는다

pan.STYLE = pan.STYLE.replace(
    "var(--pan-font,'Gaegu','Nanum Pen Script','Apple SD Gothic Neo','Malgun Gothic',sans-serif)",
    "var(--pan-font,'PretendardBook','Malgun Gothic',sans-serif)",
).replace(
    ".pan .nt{fill:var(--pan-paper,#fff);font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif}",
    ".pan .nt{fill:var(--pan-paper,#fff)}",
).replace("stroke-width:1.8;", "stroke-width:1.5;")


def _still(self, amount):
    return 0.0


def _rect(self, x, y, w, h, cls=""):
    self.out.append(f'<rect class="s {cls}" x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}"/>')


pan.Pen.j = _still
pan.Pen.box = _rect
pan.Pen.marker = lambda self, *a, **k: None
pan.draw_title = lambda pen, fig: 18
pan.draw_legend = lambda pen, fig, bottom, w: (bottom, w)
