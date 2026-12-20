# dohae — 에이전트 안내

도표·도해·차트·인포그래픽·시간선·판서(법률관계 그림)를 그리거나 고치는 일이면 먼저 [skills/dohae/SKILL.md](skills/dohae/SKILL.md)를 읽고 그 절차를 따른다.

- 이 저장소 안에서는 `dohae` 대신 `node bin/dohae.mjs` 를 쓴다(처음 한 번 `npm install`).
- 그림마다 독자가 답할 질문 한 줄을 먼저 쓰고, `node bin/dohae.mjs check` 가 ✖ 0 이 될 때까지 **도표를** 고친다. 엔진이나 검사를 고쳐 덮지 않는다.
- 엔진(`src/`·`pan/`)을 고쳤으면 `npm test` 로 견본 50장이 결함 0 인지 확인하고, 그림이 바뀌면 `npm run samples -- --png` 로 견본을 다시 그린다.
