# 저장소 구조와 공통 규칙

WP0에서 만든 골격이다. 문서 사이트는 WP8에서 만든다([roadmap.md](roadmap.md)).

## 전체 모양

```text
packages/                 npm으로 배포한다
  core/                   타입과 순수 함수. 의존성 없음
  primitives/             스크롤과 질문지의 동작. 스타일 없음
  markdown/               스트리밍 마크다운
  ai-sdk/                 AI SDK 연결
  tanstack-ai/            TanStack AI 연결
registry/                 shadcn CLI로 배포한다. 사용자가 소스를 갖는다
  style/                  tokens와 theme. meta.json만 있다
  lib/                    cn.ts, now.ts 등
  ui/                     기본 부품 23개와 icon.tsx
  agent/                  에이전트 컴포넌트 37개
  blocks/                 블록 4개
registry.json             레지스트리 목록. shadcn build의 입력. 스크립트가 만든다
apps/www/                 문서 사이트. public/r/에 레지스트리 결과물을 둔다
docs/                     이 문서들
mockup/                   화면 기준
```

- 패키지 관리자는 pnpm, 작업 공간은 `packages/*`와 `apps/*`.
- 루트 `package.json`의 `devDependencies`에 레지스트리 코드가 쓰는 것을 모두 둔다. `registry/`는 작업 공간 패키지가 아니라 루트에서 찾기 때문이다: `solid-js`, `@solidjs/web`, `@kobalte/core`, `lucide`, `clsx`, `tailwind-merge`, `class-variance-authority`, `shiki`, 그리고 `@solidai/*`는 `workspace:*`로.
- `registry/`는 배포 패키지가 아니라 **소스 원본**이다. 문서 사이트가 이 파일을 그대로 불러와 예제를 그린다. 문서용 사본을 따로 만들지 않는다.
- 의존 방향은 한쪽이다. `registry/blocks` → `registry/agent` → `registry/ui` → `registry/lib` → `packages/*`. 패키지는 레지스트리를 모르고, `core`는 아무것도 모른다.
- 어댑터(`ai-sdk`, `tanstack-ai`)를 import하는 컴포넌트가 있으면 잘못된 것이다.

### 이름이 겹치지 않게

`@solidai/...`은 두 군데에서 쓴다. 헷갈리면 빌드가 엉뚱한 것을 설치한다.

| 쓰는 곳 | 뜻 | 예 |
|---|---|---|
| `npx shadcn add`, `registryDependencies` | 레지스트리 항목 | `@solidai/trace` |
| `import`, `dependencies` | npm 패키지 | `@solidai/core` |

규칙: **레지스트리 항목 이름으로 `core`, `primitives`, `markdown`, `ai-sdk`, `tanstack-ai`를 쓰지 않는다.**

## 패키지 공통 설정

- ESM만 낸다. `"type": "module"`, `"sideEffects": false`, `"engines": { "node": ">=22.12" }`.
- `solid-js`와 `@solidjs/web`은 `peerDependencies`에 `^2.0.6`으로 둔다. SDK도 peer다. 두 벌이 설치되면 context와 반응성이 끊긴다.
- JSX가 있는 패키지는 컴파일하지 않은 JSX를 `solid` 조건으로 함께 낸다. 서버와 브라우저에서 컴파일 결과가 달라야 하기 때문이다. `@kobalte/core` 2.1.2의 `exports`가 같은 모양이다.

```json
{
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "solid": "./dist/index.jsx",
      "default": "./dist/index.js"
    }
  },
  "files": ["dist", "README.md", "LICENSE"]
}
```

- JSX가 없는 패키지(`core`, 어댑터)는 `types`와 `default`만 둔다.
- 버전은 changesets로 관리하고 여섯 패키지의 번호를 맞춘다(fixed). 0.x 동안은 마이너에서 바뀔 수 있다고 README에 적는다.

### TypeScript

```json
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "@solidjs/web",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "target": "ESNext",
    "lib": ["ESNext", "DOM", "DOM.Iterable"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "skipLibCheck": true,
    "noEmit": true,
    "paths": { "~/*": ["./*"] }
  }
}
```

`paths`는 레지스트리가 `~/registry/...`로 서로를 부르기 위해 필요하다. 번들러 alias도 같게 맞춘다.

## 레지스트리

shadcn CLI 4.24.1과 Solid 2 프로젝트로 아래 내용을 시험했다. 설치할 때 React는 추가되지 않는다.

### 항목 쓰는 법

```json
{
  "$schema": "https://ui.shadcn.com/schema/registry.json",
  "name": "solidai",
  "homepage": "https://example.com",
  "items": [
    {
      "name": "cn",
      "description": "Combine conditional class names and resolve conflicting Tailwind utilities, including the custom radii used by solidai.",
      "type": "registry:lib",
      "dependencies": ["clsx", "tailwind-merge"],
      "files": [{ "path": "registry/lib/cn.ts", "type": "registry:lib" }]
    },
    {
      "name": "tokens",
      "description": "Add colors for waiting, failures and code changes along with radii, shadows and motion settings while keeping your base palette.",
      "type": "registry:style",
      "cssVars": {
        "theme": { "radius-card": "20px", "animate-shimmer": "shimmer 1.8s linear infinite" },
        "light": { "waiting": "#c2410c", "wall": "#f5f5f6" },
        "dark": { "waiting": "#ff9a5c", "wall": "#121215" }
      },
      "css": { "@keyframes shimmer": { "to": { "background-position": "-50% 0" } } }
    },
    {
      "name": "trace",
      "type": "registry:component",
      "title": "Trace",
      "description": "Follow an agent run step by step and expand individual rows to inspect details or nested activity.",
      "dependencies": ["clsx", "@solidai/core", "@kobalte/core"],
      "registryDependencies": ["@solidai/tokens", "@solidai/cn", "@solidai/icon", "@solidai/collapsible"],
      "files": [
        { "path": "registry/agent/trace.tsx", "type": "registry:component", "target": "@components/agent/trace.tsx" }
      ]
    }
  ]
}
```

항목 하나의 정보는 소스 옆 `<이름>.meta.json`에 두고(소스가 없는 둘은 `registry/style/{tokens,theme}.meta.json`), 스크립트가 모두 합쳐 `registry.json`을 만든다. 여러 에이전트가 한 파일을 동시에 고치지 않게 하려는 것이다. 합친 파일은 커밋하지 않는다.

### 지킬 것

1. **서로를 부를 때는 `~/registry/ui/button`처럼 쓴다.** 설치할 때 CLI가 `~/components/ui/button`으로 바꾼다.
2. **import한 레지스트리 파일은 빠짐없이 `registryDependencies`에 적는다.** 같은 설치에 포함된 파일만 경로가 바뀐다. `@solidai/cn`을 빠뜨리면 사용자 코드에 `~/registry/lib/cn`이 그대로 남아 깨진다. 이 검사는 스크립트로 만들어 CI에서 돌린다(WP0).
3. npm 패키지는 `dependencies`에 적는다. `solid-js`와 `@solidjs/web`은 적지 않는다. 사용자 프로젝트에 이미 있고, 적으면 설치할 때 버전이 바뀔 수 있다.
4. 에이전트 컴포넌트는 `target: "@components/agent/<이름>.tsx"`, 기본 부품은 `type: "registry:ui"`로 두고 target을 쓰지 않는다.
5. 한 컴포넌트는 한 파일이다. 파일 이름, 항목 이름, 문서 주소가 같은 kebab-case를 쓴다.
6. 색이나 움직임 토큰을 쓰면 `@solidai/tokens`를 의존성에 넣는다.
7. `description`은 검색 결과와 shadcn CLI, MCP에 쓰인다. 항목의 기능과 쓰임을 70~160자의 고유한 영어 문장으로 적는다. 화면의 짧은 설명은 `.doc.md` 첫 줄에 둔다. 검색 창은 두 설명을 모두 찾는다.

**`cn`을 `lib/utils.ts`에 두지 않는다.** shadcn을 쓰던 프로젝트에는 그 파일이 이미 있다. 덮어쓰면 사용자 코드를 잃고, 그대로 두면 우리 토큰을 모르는 `cn`이 쓰인다. 그래서 파일을 따로 둔다. `button`처럼 이름이 같은 기본 부품은 사용자 파일과 겹칠 수 있다. CLI가 덮어쓰기 전에 어떻게 묻는지 설치 시험에서 확인하고 설치 안내에 적는다.

빌드는 `npx shadcn build`이고 결과는 `apps/www/public/r/`에 둔다. `registry.json`도 같은 폴더에서 열려야 shadcn MCP가 목록을 읽는다.

사용자 쪽 설정은 이것뿐이다.

```json
{ "registries": { "@solidai": "https://example.com/r/{name}.json" } }
```

## 토큰

기준값은 [DESIGN.md](../DESIGN.md) 앞부분에 있다. 목업은 `light-dark()`를 쓰지만 배포하는 CSS는 shadcn 방식대로 `:root`와 `.dark`에 나눠 쓴다.

루트 Vite 설정의 `registryStyles()`가 CSS의 `@registry-styles;` 자리에 두 메타 파일의 변수를 넣는다. 데모와 문서 사이트는 이 플러그인을 Tailwind 앞에 둔다. 데모에서는 루트에 `.neutral`을 붙이면 기본 색은 shadcn neutral로 돌아간다.

### `@solidai/theme`: 기본 색을 바꾼다 (선택 설치)

| shadcn 변수 | DESIGN 토큰 | 밝은 화면 | 어두운 화면 |
|---|---|---|---|
| `background` | canvas | `#ffffff` | `#0c0c0e` |
| `foreground`, `card-foreground`, `popover-foreground`, `secondary-foreground`, `accent-foreground` | ink | `#111114` | `#f2f2f4` |
| `card`, `popover` | card | `#ffffff` | `#19191d` |
| `primary`, `ring` | ink | `#111114` | `#f2f2f4` |
| `primary-foreground` | canvas | `#ffffff` | `#0c0c0e` |
| `secondary`, `muted`, `accent` | fill | `#f3f3f5` | `#242429` |
| `muted-foreground` | ink-muted | `#62626b` | `#a2a2ac` |
| `border`, `input` | hairline | `rgb(17 17 20 / 0.09)` | `rgb(255 255 255 / 0.1)` |
| `badge-ink` | ink-muted | `var(--muted-foreground)` | `var(--muted-foreground)` |
| `destructive` | failure | `#c01c28` | `#ff8088` |

### `@solidai/tokens`: 없는 것만 더한다 (자동 설치)

| 변수 | DESIGN 토큰 | 밝은 화면 | 어두운 화면 | 쓰는 곳 |
|---|---|---|---|---|
| `waiting` | your-turn | `#c2410c` | `#ff9a5c` | 사람이 답할 차례 |
| `waiting-tint` | your-turn-tint | `#fff3ea` | `#33211a` | 그 배지의 바탕 |
| `failure` | failure | `#c01c28` | `#ff8088` | 테마 없이도 읽히는 실패 글자 |
| `ansi-black` 등 8개 | 없음 | `tokens.meta.json` | `tokens.meta.json` | Terminal의 ANSI 기본색 |
| `failure-tint` | failure-tint | `#fdeeef` | `#351c20` | 실패 배지, 지운 줄 |
| `added` | added | `#0a6640` | `#7fd6ab` | 추가한 줄의 글자 |
| `added-tint` | added-tint | `#e9f7ef` | `#16291f` | 추가한 줄의 바탕 |
| `wall` | wall | `#f5f5f6` | `#121215` | 카드를 올려 두는 면 |
| `fill-strong` | fill-strong | `#e9e9ec` | `#2e2e34` | 막대의 빈 부분, 선택 트랙 |
| `primary-hover` | ink-hover | `#33333a` | `#d6d6db` | primary 버튼에 올렸을 때 |
| `queued` | 상태 표의 값 | `#6a6a74` | `#92929c` | 시작 전 단계의 글 |
| `shade-soft`, `shade`, `shade-deep` | 그림자 | `rgb(17 17 20 / .04)`, `/ .05`, `/ .1` | 모두 `transparent` | 아래 그림자 |
| `shade-live` | 그림자 | `rgb(194 65 12 / .35)` | `transparent` | 답을 기다리는 카드 |

`cssVars.theme`에 넣을 것: `radius-option` 11px, `radius-bubble` 18px, `radius-card` 20px, `radius-frame` 24px, `ease-out-strong` `cubic-bezier(.23,1,.32,1)`, `animate-shimmer`, `animate-turn`, 그리고 그림자 넷. `rounded-card`, `text-waiting`, `bg-added-tint`처럼 쓴다.

```json
{
  "shadow-card": "0 0 0 1px var(--border), 0 1px 2px var(--shade-soft), 0 6px 16px -8px var(--shade-deep)",
  "shadow-control": "0 0 0 1px var(--border), 0 1px 2px var(--shade)",
  "shadow-live": "0 0 0 1.5px var(--waiting), 0 8px 20px -10px var(--shade-live)",
  "shadow-focus": "0 0 0 1px var(--foreground), 0 0 0 4px var(--border)",
  "animate-turn": "turn .8s linear infinite",
  "animate-shimmer": "shimmer 1.8s linear infinite"
}
```

`@keyframes turn`은 `to { transform: rotate(360deg) }`다. `shimmer`는 목업의 정의를 옮긴다. **토큰 이름을 더하면 `cn.ts`의 `extendTailwindMerge`에도 더한다.** 그러지 않으면 사용자의 `class`가 이기지 못한다.

사용자가 `theme`을 설치하지 않아도 모든 컴포넌트가 읽혀야 한다. 색은 위 변수로만 쓰고 색 값을 컴포넌트에 직접 적지 않는다.

## 컴포넌트 쓰는 법

기준 코드는 [reference/src/pattern.tsx](reference/src/pattern.tsx)다. 타입 검사와 시험을 통과했다.

```tsx
import { omit } from "solid-js"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import type { StepState } from "@solidai/core"
import { cn } from "~/registry/lib/cn"

export function TraceLine(props: ComponentProps<"div"> & { state?: StepState }) {
  const rest = omit(props, "class", "state")
  return (
    <div
      data-slot="trace-line"
      data-state={props.state ?? "done"}
      class={cn("flex items-center gap-2 text-sm", props.class as ClassValue)}
      {...rest}
    />
  )
}
```

- **작은 부분으로 나누고 합쳐 쓰게 한다.** `Trace`, `TraceLine`, `TraceTitle`처럼 이름을 붙인 함수로 각각 내보낸다. 점 표기 객체(`Trace.Line`)는 쓰지 않는다.
- 데이터만 넘겨도 되는 지름길을 함께 둔다. 예: `<Trace steps={steps()} />`. 지름길은 공개된 부분들로만 만든다. 그래야 사용자가 같은 것을 직접 조립할 수 있다.
- 모든 부분에 `data-slot`, 상태가 있으면 `data-state`를 단다. 스타일과 시험이 이것을 본다.
- `class`는 마지막에 합쳐 사용자가 이기게 한다. 나머지 속성은 그대로 넘긴다.
- 열림이나 선택 같은 상태는 `open`/`defaultOpen`/`onOpenChange`처럼 제어와 비제어를 둘 다 받는다. Kobalte가 받는 이름을 따른다.
- 다른 요소로 바꿔 그릴 때는 Kobalte의 `as`를 쓴다. `asChild`는 만들지 않는다.
- context는 기본값 없이 만든다. 바깥에서 쓰면 Solid가 알아서 오류를 낸다. 검사 코드를 덧붙이지 않는다.
- 문구를 바꿀 수 있게 한다. 상태를 말하는 기본 문구는 prop으로 덮어쓸 수 있어야 한다.
- 시간은 `createNow(active)` 하나를 쓴다. 필요할 때만 1초마다 갱신된다. 컴포넌트마다 `setInterval`을 만들지 않는다.
- 주석은 이유가 있을 때만 쓴다. 사용자가 읽을 파일이다.

## 접근성 공통

- 상태는 제목의 글자가 말한다. "Running tests", "Tests failed", "Stopped". 아이콘은 `aria-hidden`.
- 키보드만으로 모두 조작된다. 포커스 표시는 2px, 간격 2px.
- 버튼은 32px 높이여도 위아래 보이지 않는 6px로 44px 높이를 채운다.
- 대화 영역은 `role="region"`에 이름과 `tabindex="0"`, 안쪽 내용은 `role="log"`. 스트리밍 중에는 `aria-busy="true"`로 두어 글자마다 읽지 않게 한다.
- 승인이나 질문이 생겨도 포커스를 빼앗지 않는다. 대신 `role="status"` 영역에서 한 번 알린다.
- `prefers-reduced-motion`이면 회전, 반짝임, 이동, 크기 변화를 끈다. 투명도 변화는 남긴다.
- 색 대비는 본문 4.5:1 이상. 밝은 화면과 어두운 화면을 모두 잰다.

## 움직임

`DESIGN.md`의 Motion을 따른다. 반복되는 움직임은 진행 중 아이콘과 반짝임 둘뿐이고, 전환은 300ms를 넘지 않는다. `transform`과 `opacity`만 움직인다. **승인 카드는 상태가 바뀌어도 크기가 같아야 한다.** 두 면을 같은 grid 칸에 겹쳐 둔다. 이때 숨은 면에는 `inert`를 준다.

## 시험

| 무엇 | 도구 | 꼭 확인할 것 |
|---|---|---|
| `core`, `toSteps` | vitest | 상태 대응 전부. 빠진 상태는 타입 오류가 나야 한다 |
| 어댑터 | vitest와 가짜 전송 | 모델에 실제로 전달된 메시지, 승인과 거절, 중지, 정리 |
| 컴포넌트 | vitest와 jsdom | 상태별 렌더, 이벤트, 키보드, `aria-*` |
| 스크롤, 크기, 포커스 | vitest 브라우저 모드(Chromium) | jsdom에는 레이아웃이 없다. `message-scroller`는 여기서만 믿을 수 있다 |
| 레지스트리 | 빈 Solid 2 프로젝트에 설치. `@solidai/*` npm 패키지는 아직 배포되지 않았으니 로컬 npm 레지스트리(Verdaccio)에 올려 쓴다 | 설치, `tsc`, 빌드 통과. `~/registry` 문자열이 남지 않음 |
| 서버 렌더링 | `ssr: true` 빌드 | 오류 없이 그려지고 hydration 경고가 없음 |

시험 안에서는 값을 쓴 뒤 `flush()`를 부르고, owner가 필요한 코드는 `createRoot`로 감싼다. 시험을 통과했어도 화면은 목업 옆에 두고 눈으로 본다. 너비 1440, 768, 390, 320과 밝은 화면, 어두운 화면을 확인한다.

## 문서 사이트

`@solidjs/vite-plugin`의 start 모드와 `@solidjs/router` 2로 만든다. 화면 구성은 목업의 홈, Docs, Components, 상세, Blocks를 따른다.

- 컴포넌트 페이지: 살아 있는 예제, 설치 명령, 사용 예, 부분 목록, props, 접근성.
- 예제 코드와 화면은 같은 파일에서 나온다.
- 코딩 에이전트용으로 페이지별 Markdown, 설치 안내와 문서 목록(`/llms.txt`), 소스 전문을 뺀 통합 문서(`/llms-full.txt`), 레지스트리 목록(`/r/registry.json`)을 함께 낸다.
