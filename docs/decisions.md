# 결정과 근거

버전과 지원 여부는 **2026-12-28**에 npm 레지스트리와 각 패키지 파일을 직접 열어 확인했다. "시험함"은 실제로 실행한 것, "문서 확인"은 공식 문서만 본 것이다.

## 사용자가 정한 것

| 결정 | 내용 |
|---|---|
| 이름 | **solidh**. 2026-12-29에 사용자가 solidual에서 바꿨다. 그 전 이름 solidcn은 같은 이름의 공개 프로젝트가 있어 버렸다. |
| 지원 범위 | **Solid 2만.** 비어 있는 부분은 새 패키지를 만들어 채운다. |
| 주 사용자 | Solid로 에이전트 제품을 만드는 개발자 |
| UI 언어 | 영어 |
| 디자인 방향 | shadcn/ui와 AI Elements 계열의 익숙한 표준. 기준은 `DESIGN.md`와 `mockup/index.html` |

## 설계 결정

### 1. 컴포넌트는 레지스트리, 동작은 패키지

- 화면에 보이는 것은 shadcn 레지스트리로 배포한다. 사용자가 소스를 받아 고치는 것이 제품의 약속이다.
- 고쳐 쓸 일이 적고 틀리기 쉬운 것(SDK 어댑터, 스크롤 제어, 마크다운 해석)은 npm 패키지로 배포한다. 복사된 코드에는 버그 수정을 전할 방법이 없기 때문이다.
- 판단 기준: "사용자가 디자인을 바꾸려고 열어 볼 파일인가?" 그렇다면 레지스트리다.

### 2. 새 패키지는 다섯 개

`@solidh/core`, `primitives`, `markdown`, `ai-sdk`, `tanstack-ai`. 상세는 [packages.md](packages.md).

만들지 **않는** 것과 이유:

| 후보 | 만들지 않는 이유 |
|---|---|
| corvu 대체(Drawer, Resizable 등) | `@kobalte/core` 2.1.2가 Solid 2를 지원하고 필요한 것을 모두 가지고 있다. |
| 아이콘 패키지 | 프레임워크와 무관한 `lucide`가 아이콘을 배열 데이터로 내보낸다. 20줄짜리 `Icon` 컴포넌트면 된다([참고](reference/src/pattern.tsx)). |
| 토스트 | Kobalte에 있다. `solid-sonner` 1.0.0도 Solid 2를 지원하지만 실행해 보지는 않았다. |
| 가상 스크롤 | 대화 길이에서는 `content-visibility: auto`로 시작한다. 실제로 느려진다는 측정이 나오면 다시 본다. |
| 공용 AI SDK 대체 | 스트리밍, 재시도, 도구 실행은 `ai`와 `@tanstack/ai-client`의 핵심 코드가 이미 한다. 우리는 Solid 2에 연결만 한다. |

### 3. 모든 컴포넌트가 하나의 데이터 형식을 쓴다

`Step`과 여섯 상태가 공통 언어다. SDK 이름과 타입은 어댑터의 `toSteps()` 안에서만 쓴다. 그래서 SDK를 바꿔도 화면 코드는 그대로고, 직접 만든 백엔드도 같은 객체만 만들면 된다. 승인은 도구 단계의 `request`로 붙는다. 답한 뒤에도 지우지 않는다. "You approved" 같은 기록을 보여주기 위해서다.

### 4. 필요한 색만 더하고, 기본 색은 건드리지 않는다

레지스트리 항목 두 개로 나눈다.

- `@solidh/tokens`: `--waiting`, `--added`, `--wall`처럼 shadcn에 없는 토큰, 반지름, 움직임. 컴포넌트의 의존성으로 자동 설치된다.
- `@solidh/theme`: `--background`, `--foreground` 등 기본 색까지 목업과 같게 바꾼다. 사용자가 직접 고를 때만 설치된다.

시험함: `tokens`는 사용자가 정한 `--background`를 그대로 두고, `theme`은 덮어썼다.

WP2에서 실패 글자용 `--failure`를 추가했다. shadcn 기본 빨강은 실패 배경 위에서 본문 대비를 보장하지 않는다. 중립 배지는 테마가 없을 때만 기본 글자색을 10% 섞는다. 코드 강조는 문법에 따라 기본 글자색과 보조 글자색만 쓴다.

WP10c의 두 트리는 행이 사라져도 포커스를 잃지 않도록 루트에 포커스를 둔다. Agent Tree는 같은 id가 다른 가지에 있어도 구분하려고 내부에서만 조상 경로를 쓴다. File Tree는 경로가 선택 값이므로 중복 경로는 마지막 변경 하나만 보인다.

WP7c에서 승인 명령은 스크롤 없이 줄을 감아 전부 보인다. 잘린 부분을 놓치지 않게 하기 위해서다. 질문 하나에 바로 답할 때는 키보드와 보조 기술도 같은 동작을 하도록 글자 단축키와 클릭을 지원한다. ContextUsage에는 사용량 필드가 없어 Context Meter에서만 선택값 `used`를 받는다.

### 5. 문서 사이트는 SolidStart 없이 만든다

`@solidjs/start` 2.2.5는 `solid-js ^1.9.15`를 요구한다. Solid 2에서는 `@solidjs/vite-plugin` 3.0.1의 start 모드가 그 자리를 대신한다고 플러그인 README가 밝힌다. WP8에서 `@solidjs/router` 2.0.1의 `createRouter`로 시험했다. start 모드의 SSR 빌드가 내보낸 `handleRequest`를 경로마다 호출해 정적 HTML을 만든다. GitHub Pages에 올린다.

### 6. 단계를 나눈다

37개를 한꺼번에 만들지 않는다. P1의 14개만으로 "에이전트와 대화하고, 일하는 것을 보고, 승인한다"가 끝까지 되어야 한다. 순서는 [roadmap.md](roadmap.md).

### 7. AI SDK의 실험 기능 하나에 기댄다

`@solidh/ai-sdk`는 `experimental_queue`를 기본으로 켠다. 이름처럼 마이너 버전에서 바뀔 수 있다. 그래도 켜는 이유는, 끄면 실행 중에 보낸 메시지 때문에 멈출 수 없는 요청이 생기기 때문이다. `ai`를 올릴 때마다 줄 세우기 시험을 먼저 본다.

### 8. 변경과 계획의 비동기 동작

Diff의 결정과 Queue의 순서는 부모가 확정한다. 저장이 실패하거나 부모가 변경을 거부해도 화면이 앞서 바뀌지 않게 한다. 이동 중 항목의 ID나 순서가 바뀌면 잘못된 위치에 저장하지 않도록 취소하고, 내용만 바뀌면 최신 항목을 옮긴다.

## 바깥 패키지

### 쓴다

| 패키지 | 버전 | 용도 | 라이선스 | 확인 |
|---|---|---|---|---|
| `solid-js`, `@solidjs/web` | 2.0.6 | 기반. Node 22.12 이상 | MIT | 시험함 |
| `@solidjs/vite-plugin` | 3.0.1 | 컴파일. Vite 8 이상 | MIT | start 모드까지 시험함 |
| `@solidjs/router` | 2.0.1 | 문서 사이트 경로 매칭과 SSR | MIT | 시험함 |
| `@kobalte/core` | 2.1.2 | 대화상자, 메뉴, 선택 등의 동작 | MIT | P1과 WP10a 부품 시험함 |
| `ai` | 7.1.21 | `AbstractChat`, `ChatState` | Apache-2.0 | 시험함 |
| `@tanstack/ai-client` | 1.6.0 | `ChatClient` | MIT | 시험함(`@tanstack/ai` 1.16.0 서버와 함께) |
| `marked` | 18.4.4 | 마크다운을 토큰으로 나누기 | MIT | 시험함 |
| `shiki` | 4.8.2 | 코드 색칠 | MIT | TypeScript 시험함 |
| `lucide` | 1.96.0 | 아이콘 데이터 | ISC | 시험함 |
| `clsx`, `tailwind-merge` | 2.x, 3.7.3 | `cn()` | MIT | 시험함 |
| `class-variance-authority` | 0.7.1 | 버튼 등의 변형 | Apache-2.0 | 문서 확인 |
| `@solidjs/testing-library` | 1.0.0-rc.2 (`next`) | 시험. 아직 rc다 | MIT | 문서 확인 |
| `vitest`, `vite`, `typescript` | 5.1.2, 8.4.6, 7.1.2 | 개발 도구 | | 시험함 |
| `shadcn` CLI | 4.24.1 | 레지스트리 빌드와 설치 | MIT | 시험함 |

### 쓰지 않는다

| 패키지 | 이유 | 대신 |
|---|---|---|
| `@ai-sdk/solid` 1.2.13 | Solid 1, 오래된 AI SDK용. 원본 저장소에서도 빠졌다 | `@solidh/ai-sdk` |
| `@tanstack/ai-solid` 1.5.0 | `solid-js ^1.9.10` | `@solidh/tanstack-ai` |
| `corvu`, `@corvu/*` | `solid-js ^1.8` | `@kobalte/core` |
| `lucide-solid` 1.96.0 | `solid-js ^1.4.7` | `lucide`와 `Icon` |
| `solid-markdown` 2.1.1 | `solid-js ^1.6` | `@solidh/markdown` |
| `@tanstack/solid-virtual` 3.14.4 | `solid-js ^1.3` | 없음. 위 설명 참고 |
| `@shadcn/react` 0.3.1 | React 전용 | `@solidh/primitives` |
| `@solidjs/start` 2.2.5 | `solid-js ^1.9.15` | `@solidjs/vite-plugin` start 모드 |
| `vite-plugin-solid` 2.x | Solid 1용 | `@solidjs/vite-plugin` |

## 시험해서 안 사실

| 사실 | 근거 |
|---|---|
| Solid 2의 읽기는 다음 flush까지 옛 값을 준다. SDK 상태를 스토어에 바로 두면 **화면은 맞는데 모델에는 빈 목록이 전송된다.** | `reference/test/naive.ts`, `ai-sdk.test.ts` |
| 일반 필드를 원본으로 두고 복사본을 스토어에 내보내면 글자 단위로 갱신되고, 다른 메시지는 다시 계산되지 않는다. | `ai-sdk.test.ts` |
| AI SDK와 TanStack AI 모두 승인과 거절이 끝까지 된다. TanStack은 실제 `chat()` 서버 코드와 연결했고, 클라이언트가 도구 정의를 모를 때도 된다. | `ai-sdk.test.ts`, `tanstack.test.ts` |
| TanStack의 하위 에이전트 부분에는 `stop()` 함수가 있어 `structuredClone`이 오류를 낸다. | `tanstack.test.ts` |
| 글을 이어 붙여도 끝난 문단의 DOM은 다시 만들어지지 않는다. 무작위 문서 60개에서 나눠 그린 결과가 한 번에 그린 결과와 같았다. 단, 링크 정의(`[a]: 주소`)가 나중에 오면 앞 문단의 원문은 그대로여서, 정의도 함께 비교해야 한다. | `markdown.test.tsx` |
| AI SDK는 답이 오는 중에 다시 보내면 요청이 둘이 되고, `stop()`은 나중 것만 멈춘다. `experimental_queue`를 켜면 요청이 하나로 유지된다. | `ai-sdk.test.ts` |
| TanStack AI는 승인이 열려 있는 동안 `sendMessage`가 오류를 던진다. | `tanstack.test.ts` |
| 승인이 둘 이상이면 두 SDK 모두 **전부 답할 때까지** 실행을 이어 가지 않는다. | 두 어댑터 시험 |
| `tailwind-merge`는 우리 토큰 이름을 모른다. 가르치지 않으면 `rounded-card rounded-none`이 둘 다 남는다. | `pattern.test.tsx` |
| shadcn CLI는 React가 없는 Solid 2 프로젝트에 설치되고 React를 추가하지 않는다. | CLI 4.24.1로 빈 프로젝트에 설치 |
| 레지스트리 코드의 `~/registry/...` import는 그 파일이 **같은 설치에 포함될 때만** 바뀐다. 그래서 모든 import를 `registryDependencies`에 적는다. | 같은 시험에서 빠뜨린 `utils`가 그대로 남았다 |

### WP10a 입력과 선택

- Chromium에서 Kobalte 2.1.2의 Search와 Listbox에 같은 두 항목을 넣었다. Search는 처음에 옵션이 0개이고 아래 화살표로 열면 2개였다. Listbox는 처음부터 2개였다. Command는 대화상자를 열자마자 목록이 보여야 하고 Escape 한 번에 닫혀야 해서 별도 팝업이 없는 Listbox와 검색 입력을 조합했다.
- PromptInputAttach는 별도 레지스트리 항목이다. 가장 가까운 폼에서 파일을 받아 기존 Prompt Input을 단독 설치할 때 파일 처리 코드가 들어가지 않는다.

### WP11 블록 설치와 화면 구성

- Workspace와 Approval inbox는 각각 `registry:block`이다. 두 파일의 설치 대상을 `@components/blocks/<이름>/<이름>.tsx`와 `@components/blocks/<이름>/data.ts`로 지정한다. 두 블록을 같이 설치해도 예시 파일이 겹치지 않고 상대 경로 `./data`가 그대로 맞는다. 공통 레이아웃과 승인 카드는 `block-frame` 의존성으로 한 번만 설치한다.
- 목업의 가로 목록과 아래쪽 보조 영역을 컨테이너 쿼리로 배치한다. 폭에 따라 별도 트리를 만들면 같은 요청을 두 번 알리거나 입력창을 다시 만들 수 있다.

## 아직 확인하지 못한 것

- 실제 모델과 연결한 동작. 지금까지는 가짜 모델 응답으로 시험했다.
- TanStack 어댑터의 서버 렌더링과 hydration. AI SDK 어댑터, 마크다운, P1 부품은 확인했다.

- `@solidh/theme`이 설치된 실제 화면.

## 공개

2026-12-28에 사용자가 정했다.

- 저장소 전체를 `https://github.com/telicity-ai/solidh`에 공개한다. 처음에는 개인 계정에 두었다가 2026-12-29에 `telicity-ai` 조직으로 옮겼다.
- 문서 사이트와 레지스트리는 `https://telicity-ai.github.io/solidh/`에 둔다. `main`에 푸시하면 `.github/workflows/pages.yml`이 시험한 뒤 배포한다.
- 라이선스는 MIT다. 외부에서 가져온 코드는 아래 표를 따른다.
- npm 패키지는 `handlecusion` 계정이 소유하는 조직 `solidh`에 `@solidh/*`로 배포한다. 그 전에 SEO와 GEO(WP13)를 끝낸다(2026-12-29).

## 라이선스와 출처

가져온 코드는 다음을 지킨다. 파일 머리에 출처를 적고 저장소의 `THIRD_PARTY_NOTICES.md`에 고지 전문을 모은다.

| 출처 | 라이선스 | 해야 할 일 |
|---|---|---|
| shadcn/ui, `@shadcn/react` | MIT (Copyright 2023 shadcn) | 저작권과 허가 문구 유지 |
| AI Elements | Apache-2.0 (Copyright 2023 Vercel) | 라이선스 사본 포함, 고친 파일에 변경 사실 표시 |
| affectUI | MIT (Copyright 2026 Florian Höller) | 공개 코드만 고지 후 사용. **유료(Pro) 항목은 코드를 보거나 옮기지 않고 개념만 참고한다** |
| Kobalte | MIT | 의존성으로만 쓴다 |

## 열린 질문

답이 정해지면 위 표로 옮긴다.

| 질문 | 지금 가정 | 언제까지 필요한가 |
|---|---|---|
| npm 조직 `solidh`을 만들 수 있나 | 사용자가 2026-12-29에 `handlecusion` 계정의 `solidh`에 배포하기로 정했다. 그날 `@solidh/*`로 공개된 패키지는 없었다. **패키지 없이 조직만 선점됐는지는 만들어 봐야 안다** | 첫 배포 전 |
| 따로 쓸 도메인 | GitHub Pages 주소를 쓴다. 목업은 `example.com` 그대로다 | 급하지 않음. 바꾸면 설치 주소도 바뀐다 |
| 폴더 이름 | 아직 `solidcn`. T3 Code 프로젝트가 이 경로에 묶여 있어 바꾸지 않았다 | 급하지 않음 |
