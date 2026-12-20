# dohae — 글로 적는 한국어 도해 엔진

도표를 **글로 적으면** 책 판면에 맞춘 SVG로 그리고, 지면에 올리기 전에 결함을 기계로 검사합니다.
책 한 권 분량의 원고에서 도해 수백 장을 같은 문법·같은 무채색 체계로 굽기 위해 만들었습니다.

<p align="center"><img src="docs/images/showcase/01-flow-lanes.png" width="560" alt="주체별 열이 있는 흐름도"></p>

```dohae
도해 아래
열 경찰 사법경찰관
열 검사 검사
열 고소 고소인등
A[수사 종결] @경찰
B{혐의 인정?} @경찰
C[송치] @경찰
D[불송치] @경찰
R[송치 사건 수리] @검사
E([공소제기 여부 결정]) @검사
G[기록 검토] @검사
F[통지 수령] @고소
H[이의신청] @고소 !
A --> B
B --> C : 인정
B --> D : 불인정
C ==> R : 송치
R ==> E
D --> G : 90일 이내 반환
D --> F : 7일 이내
F --> H
H --> C : 지체 없이 송치
```

`열`은 행위 주체입니다. 누가 하는지가 도표의 뜻이라서 주체를 열로 세웁니다. 라벨이 「7일 이내」처럼 기한이면 기한 칩으로 바뀌고, `==>`는 굵은 주경로, `!`는 강조입니다.

## 무엇이 다른가

- **판면에 맞춰 그리고, 넘치면 막습니다.** 판면 폭과 높이를 주면 읽을 수 있는 글자 크기로 들어가는 배치를 찾습니다. 상자 관통, 선 포개짐, 라벨 겹침, 잘림, 보조 글자 7.5pt 미만 가운데 하나라도 있으면 `check`가 ✖로 막습니다. ✖가 나면 엔진을 덮지 않고 도표를 고칩니다. 라벨을 줄이거나, 둘로 나누거나, 표로 바꿉니다.
- **형태가 곧 뜻입니다.** 지원하는 형태는 43가지이고, 형태마다 한계를 함께 적어 두었습니다. 피라미드·깔때기·벤의 면적은 수량이 아니고, 사분면은 범주 분류이지 좌표가 아닙니다. 지원하지 않는 형태를 흐름도로 바꿔 그리지 않고 거절합니다.
- **수치는 대조합니다.** 막대 길이와 점 위치가 값에 비례하는지 검사가 다시 셉니다. 백분율의 합이 100이 아니면 「나머지」를 요구합니다.
- **색으로 꾸미지 않습니다.** 무광 무채색을 쓰고, 강조는 한 곳에만 둡니다. 흑백 인쇄에서도 계열이 갈리도록 농도와 무늬를 씁니다.
- **같은 원고면 언제나 같은 그림이 나옵니다.** SVG 외에 draw.io 파일과 실제 좌표(`geometry`)도 냅니다.

| | |
|:---:|:---:|
| <img src="docs/images/forms/info.png" width="400" alt="인포그래픽 판"> | <img src="docs/images/showcase/02-timeline-scaled.png" width="400" alt="축척 비례 시간선"> |
| `도해 인포` — 부품을 제목·요지·출처와 함께 한 판에 쌓음 | `도해 시간선` + `축척 비례` — 실제 간격대로 |

## 판서(pan) — 법률관계를 필기식으로

당사자·물건·등기·경과를 수업 판서처럼 그립니다. 연산자마다 법적 뜻이 정해져 있습니다. `->`는 청구권, `..>`는 등기·점유, `>>`는 이전·승계, `~>`는 침해입니다.

<p align="center"><img src="docs/images/pan/03-ijung-maemae.png" width="640" alt="부동산 이중매매 판서"></p>

```pan
관계도 부동산 이중매매
배치
  乙  .  甲  .  丙
  .   .  X   .  .
토지 X
甲 매도인
乙 제1매수인
丙 {적극가담} 제2매수인
甲 -- 乙 : ① 매매
甲 -- 丙 : ② 이중매매
甲 ..> X : ③ 丙 명의 등기
乙 => 丙 휨- : ④ 대위 말소청구 !
등기부 X : 甲 소유 / 丙 무효
결론 ★ 반사회적 이중매매로 무효
```

관계도·대비·표·시간·흐름·스케치의 6종을 그립니다. 민사·상사·형사·소송의 관계마다 그리는 법은 [판서 카탈로그](skills/dohae/references/panseo-catalog.md)에 견본 36개로 정리해 두었고, 견본은 모두 기계 검사를 통과합니다.

## 지원 형태 43종

| 갈래 | 형태 |
|---|---|
| 개념 | 흐름(열·행 띠) · 조직 · 관계 · 행렬 · 층위 · 시간선 · 순환 · 피라미드 · 깔때기 · 벤 · 사분면 · 마인드맵 · 요건-효과 · 포함 구조 |
| 인포그래픽 | 단계 · 핵심 숫자 · 구성비 · 단위(아이소타입) · 척도 · 신구 대조 · 전후 · 폭포 · 전환 · 트리맵 · 파레토 · 순위 · 추세표 · 레이더 · 불릿 · 히트맵 · 양방향 막대 · 상자 그림 · 생키 · 일정표 · 타일 지도 · 스몰 멀티플 · 판(인포) |
| 수량 차트 | 막대(누적·100%·롤리팝) · 꺾은선(면·계단) · 산점도(거품) |
| 지도·UML | GeoJSON 지도(equirectangular·Mercator) · 클래스 · 시퀀스 |

모든 형태의 견본은 [docs/images/forms](docs/images/forms)에 있고, 원문과 그림을 나란히 보려면 `docs/gallery.html`을 엽니다.

## AI 에이전트에서 쓰기

[skills/dohae](skills/dohae) 폴더가 에이전트 스킬입니다. `SKILL.md`와 참고 문서 넷(형태 고르기, 문법, 판서, 판서 견본)으로 되어 있습니다. 폴더를 그대로 복사하면 엔진은 `npx`로 바로 받아 실행하므로, 저장소를 따로 설치하지 않아도 됩니다.

```bash
# Claude Code: 모든 프로젝트에서
cp -r skills/dohae ~/.claude/skills/dohae
# 한 프로젝트에서만(Claude Code는 .claude/skills, 다른 에이전트는 각 도구의 스킬 폴더)
cp -r skills/dohae <프로젝트>/.claude/skills/dohae
```

SKILL.md 형식을 읽지 않는 에이전트도 이 저장소를 열면 `AGENTS.md`(Codex 등), `CLAUDE.md`, `GEMINI.md`를 통해 같은 스킬로 안내됩니다. 에이전트에게 「이 문단을 도해로 그려 줘」라고 하면, 독자가 답할 질문을 먼저 정하고 형태를 고른 다음, 그리고 검사하는 순서로 진행합니다.

## 쓰는 법

설치 없이 바로 실행:

```bash
npx -y github:miniminiminiminin/dohae render 그림.dohae -o 그림.svg
```

저장소를 받아서 실행:

```bash
npm install
node bin/dohae.mjs render 그림.dohae -o 그림.svg --width 506   # .md 를 주면 ```dohae 울타리를 찾는다
node bin/dohae.mjs check 원고.md --width 506                    # 결함이 있으면 1로 끝난다
node bin/dohae.mjs drawio 그림.dohae -o 그림.drawio
node bin/dohae.mjs types                                        # 지원 형태와 용도
node bin/dohae.mjs suggest 원고.md                              # 문단에서 도해 후보 찾기
node bin/dohae.mjs editor 편집기.html                           # 끌어서 고치면 원문에 남는 편집기(esbuild 필요)
node bin/dohae.mjs pan render 그림.pan [--board]                # 판서(Python 3 필요)
npm run samples -- --png                                        # 전체 견본 다시 그리기(PNG는 Chrome)
```

라이브러리로 쓸 때는 다음과 같이 씁니다.

```js
import { renderSVG, check } from './src/dohae.mjs';
const svg = renderSVG(src, { maxWidth: 506 });
const { defects } = check(src, { maxWidth: 506 });
```

문법 전체는 [grammar.md](skills/dohae/references/grammar.md)에 있고, 판서 문법은 [panseo.md](skills/dohae/references/panseo.md)에 있습니다.

## 요구 사항

- Node.js 20 이상. 의존성은 `d3-geo` 하나이고, 편집기를 쓸 때만 `esbuild`가 더 필요합니다.
- 판서를 그리려면 Python 3이 필요합니다. 표준 라이브러리만 씁니다.
- 글꼴은 시스템 글꼴을 씁니다. 나눔고딕이나 맑은 고딕, 판서 칠판 화풍에는 Gaegu나 나눔손글씨 펜이 필요합니다.
