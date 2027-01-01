# solidai 작업 안내

Solid 2로 에이전트 화면을 만드는 개발자를 위한 컴포넌트 라이브러리다. 소스는 shadcn CLI로 배포하고, 프레임워크 어댑터처럼 고쳐 쓸 일이 적은 코드는 npm 패키지로 배포한다.

**지금 상태(2026-12-28):** P1에서 P3까지(WP0에서 WP12) 구현과 자동 시험이 끝났다. 저장소와 [문서 사이트](https://telicity-ai.github.io/solidai/)는 `main`을 따라 공개된다. 진행은 [docs/roadmap.md](docs/roadmap.md)의 상태 표에 있다. 실제 모델과 VoiceOver 확인이 남았고, npm에는 아직 아무것도 배포하지 않았다.

## 읽는 순서

1. 이 파일.
2. [docs/decisions.md](docs/decisions.md): 이미 정한 것과 이유, 아직 안 정한 것.
3. [docs/solid-2.md](docs/solid-2.md): Solid 2에서 틀리기 쉬운 것. **코드를 쓰기 전에 반드시 읽는다.**
4. [docs/roadmap.md](docs/roadmap.md): 맡은 작업 묶음의 범위, 소유 파일, 완료 조건.
5. 맡은 일에 따라:
   - 패키지: [docs/packages.md](docs/packages.md)
   - 컴포넌트와 블록: [docs/components.md](docs/components.md)와 [DESIGN.md](DESIGN.md)
   - 저장소 구조, 레지스트리, 토큰, 테스트: [docs/architecture.md](docs/architecture.md)

## 무엇이 어디에 있나

| 경로 | 내용 | 고쳐도 되나 |
|---|---|---|
| `PRODUCT.md` | 누구를 위해 무엇을 만드는지 | 사용자가 정한 내용이 바뀔 때만 |
| `DESIGN.md` | 색, 글자, 간격, 모양, 움직임의 기준값 | 사용자 확인 후 |
| `mockup/index.html` | 화면의 기준. 브라우저로 바로 연다 | 요청받았을 때만 |
| `mockup/index-v1.html` | 버린 첫 시안. 이름도 옛 이름이다 | 보지 않아도 된다 |
| `docs/` | 구현 문서 | 구현하면서 틀린 점을 찾으면 고친다 |
| `docs/reference/` | 실행해서 확인한 참고 코드와 시험 | 옮긴 뒤에도 비교용으로 둔다 |
| `.impeccable/` | 디자인 도구의 작업 기록 | 손대지 않는다 |

문서끼리 어긋나면 `docs/decisions.md`, `PRODUCT.md`, `DESIGN.md`, 나머지 `docs/`, 목업 순으로 따른다. 어긋난 곳은 같은 변경에서 고친다.

## 어기면 안 되는 규칙

1. **Solid 2만 지원한다.** `solid-js` 2.x와 `@solidjs/web` 2.x만 쓴다. Solid 1용 분기, 호환 층, `^1` peer 범위를 넣지 않는다.
2. **Solid 1 전용 패키지를 쓰지 않는다.** `lucide-solid`, `corvu`와 `@corvu/*`, `@ai-sdk/solid`, `@tanstack/ai-solid`, `@tanstack/solid-virtual`, `solid-markdown`, `@solidjs/start`, `vite-plugin-solid` 2.x가 여기에 든다. 대신 쓸 것은 [decisions.md](docs/decisions.md#바깥-패키지)에 있다.
3. **React를 기억해서 쓰지 않는다.** props 구조 분해, `className`, `useEffect`식 코드, 조기 `return`으로 상태를 나누는 코드는 Solid에서 동작하지 않거나 갱신이 멈춘다.
4. **상태는 여섯 개뿐이다.** `queued running waiting done failed stopped`. 일곱 번째를 만들지 않는다. 글자가 항상 상태를 말하고, 색이나 아이콘에만 맡기지 않는다.
5. **색은 뜻이 있을 때만 쓴다.** 주황은 사람이 답할 차례, 빨강은 실패와 지운 줄, 초록은 추가한 줄. 완료는 초록이 아니다.
6. **컴포넌트는 데이터를 받고 이벤트를 내보낸다.** 직접 불러오거나 저장하지 않고, SDK 타입을 알지 못한다. SDK는 어댑터 패키지만 안다.
7. **모델이 쓴 글을 `innerHTML`에 넣지 않는다.** 링크는 `safeHref`를 통과해야 한다.
8. **UI 문구는 짧은 영어**, 문장형 대소문자. `README.md`는 모두 영어로 쓴다. 나머지 문서와 사용자에게 하는 보고는 한국어.
9. **지어내지 않는다.** 사용자 수, 후기, 성능 수치, 존재하지 않는 주소를 쓰지 않는다. 예시 데이터에는 예시라고 적는다.
10. **커밋, 푸시, npm 배포는 사용자가 요청할 때만** 한다. npm 배포는 되돌릴 수 없으니 이름과 버전을 확인받는다.

## 참고 코드 돌려 보기

```bash
cd docs/reference && npm install && npm test   # Node 22.12 이상, 타입 검사와 시험 34개
```

여기 있는 `test/naive.ts`는 **일부러 남긴 틀린 예**다. AI SDK의 Svelte 어댑터를 그대로 옮기면 화면은 멀쩡한데 모델에는 빈 메시지 목록이 간다. 같은 실수를 반복하지 않으려고 시험으로 묶어 두었다.

## 모르는 것이 나오면

- Solid 2 API: 설치된 패키지 안의 `node_modules/solid-js/CHEATSHEET.md`와 `node_modules/solid-js/skills/*/SKILL.md`가 가장 정확하다. 검색 결과에는 Solid 1 글이 섞인다.
- 버전과 지원 여부: 이 문서의 숫자는 2026-12-28에 확인했다. 의존성을 올리기 전에 `npm view <이름> peerDependencies`로 다시 본다.
- 정해지지 않은 제품 결정은 [열린 질문](docs/decisions.md#열린-질문)에 있다. 답이 필요하면 사용자에게 묻고, 답을 받으면 표에서 결정으로 옮긴다.
