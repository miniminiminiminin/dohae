"""판서(pan) 여러 장을 한 번에 — node(pan.mjs)가 부르는 입구.

pan.py 는 칠판 판서 화풍(손글씨 글꼴, 떨리는 선, 형광펜 제목, 범례)이다.
pan_print.py 를 함께 들이면 책 지면 화풍(곧은 선, 책 글꼴·색, 제목·범례는 지면이 맡는다)으로 바뀐다.

    python -I -X utf8 pan_batch.py < 입력.json      # 입력: ["원고", …] → 출력: [{"svg": …} | {"error": …}, …]
    python -I -X utf8 pan_batch.py check 글.md        # 글 속 ```pan 펜스 전부 검사(pan.py catalog 와 같다)
    python -I -X utf8 pan_batch.py gallery 글.md 판.html
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # -I 는 스크립트 폴더를 경로에 넣지 않는다

import pan  # noqa: E402
import pan_print  # noqa: E402,F401 — 책 지면 화풍으로 그리기 손을 바꾼다(pan_print.py 머리)


def main():
    if len(sys.argv) > 1:
        cmd = {"check": "catalog", "gallery": "gallery"}.get(sys.argv[1])
        if not cmd:
            sys.exit(__doc__)
        sys.argv = [sys.argv[0], cmd, *sys.argv[2:]]
        return pan.main()
    out = []
    for src in json.load(sys.stdin):
        try:
            out.append({"svg": pan.render(src)})
        except pan.PanError as e:
            out.append({"error": str(e)})
    sys.stdout.write(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    main()
