# 작업 순서

여러 에이전트가 나눠 맡을 수 있도록 작업 묶음(WP)마다 소유 폴더를 정했다. **남의 폴더를 고쳐야 하면 고치지 말고 그 묶음의 담당에게 알리거나 사용자에게 묻는다.** 예외는 문서의 틀린 내용을 고치는 것이다.

끝낸 묶음은 아래 표의 상태를 `완료`로 바꾸고 날짜를 적는다.

## 순서

```mermaid
flowchart LR
  WP0[WP0 골격] --> WP1[WP1 core]
  WP0 --> WP2[WP2 토큰과 P1 부품]
  WP0 --> WP5[WP5 markdown]
  WP0 --> WP6[WP6 primitives]
  WP1 --> WP3[WP3 ai-sdk]
  WP1 --> WP4[WP4 tanstack-ai]
  WP1 --> WP7a[WP7a Trace 계열]
  WP2 --> WP7a
  WP2 --> WP7b[WP7b 대화]
  WP5 --> WP7b
  WP6 --> WP7b
  WP7a --> WP7c[WP7c 사람의 차례]
  WP6 --> WP7c
  WP2 --> WP8[WP8 문서 사이트와 레지스트리]
  WP3 --> WP9[WP9 P1 마무리]
  WP4 --> WP9
  WP7b --> WP9
  WP7c --> WP9
  WP8 --> WP9
  WP9 --> WP10[WP10 P2]
  WP10 --> WP11[WP11 P2 블록]
  WP10 --> WP12[WP12 P3와 블록]
  WP12 --> WP13[WP13 SEO와 GEO]
  WP13 --> WP14[WP14 npm 첫 배포]
```

동시에 할 수 있는 것: WP0이 끝나면 WP1, 2, 5, 6. WP1이 끝나면 WP3, 4. 가장 어렵고 오래 걸릴 것은 WP6이니 일찍 시작한다.

| 묶음 | 소유하는 곳 | 먼저 끝나야 할 것 | 상태 |
|---|---|---|---|
| WP0 골격 | 루트 설정, CI, 스크립트. 각 패키지의 `package.json`은 처음만 만들고 이후에는 그 패키지 담당에게 넘긴다 | 없음 | 완료 (2026-12-28) |
| WP1 core | `packages/core` | WP0 | 완료 (2026-12-28) |
| WP2 토큰과 P1 부품 | `registry/lib/{cn,now,highlight}.ts`, `registry/ui`, `registry/style`, `registry/agent/code-block.tsx` | WP0 | 완료 (2026-12-28) |
| WP3 ai-sdk | `packages/ai-sdk` | WP1 | 완료 (2026-12-28) |
| WP4 tanstack-ai | `packages/tanstack-ai` | WP1 | 완료 (2026-12-28) |
| WP5 markdown | `packages/markdown` | WP0 | 완료 (2026-12-28) |
| WP6 primitives | `packages/primitives` | WP0 | 완료 (2026-12-28) |
| WP7a Trace 계열 | `registry/agent/{state-icon,trace,reasoning,tool,terminal,subagent}.tsx`, `registry/lib/stick-to-bottom.ts` | WP1, 2 | 완료 (2026-12-28) |
| WP7b 대화 | `registry/agent/{message-scroller,message,stream-text,marker,prompt-input}.tsx` | WP2, 5, 6 | 완료 (2026-12-28) |
| WP7c 사람의 차례 | `registry/agent/{approval,question,context-meter}.tsx` | WP6, 7a | 완료 (2026-12-28) |
| WP8 사이트와 레지스트리 | `apps/www` | WP2 | 완료 (2026-12-28) |
| WP9 P1 마무리 | 고치는 곳은 각 담당에게 맡긴다 | WP3, 4, 7, 8 | 구현과 자동 시험 완료 (2026-12-28). 실제 모델과 VoiceOver 확인이 남았다 |
| WP10 P2 | P2 컴포넌트 15개와 남은 부품 | WP9 | 완료 |
| WP11 P2 블록 | `registry/blocks/{workspace,approval-inbox}` | WP10 | 완료 |
| WP12 P3와 블록 | P3 컴포넌트 8개, `registry/blocks/{mission-control,run-inspector}` | WP10 | 완료 |
| WP13 SEO와 GEO | `apps/www/{generate,render,seo}.mjs`, `*.meta.json`의 `description`, `README.md`, 패키지의 `package.json` 소개 항목과 README | WP12 | 진행 중 |
| WP14 npm 첫 배포 | `.changeset`, 패키지 버전, 사이트와 README의 "아직 배포하지 않음" 문구 | WP13 | 대기. 사용자의 npm 로그인과 버전 확인이 필요하다 |

`registry.json`은 모두가 고치는 파일이라 충돌하기 쉽다. **WP0에서 항목마다 `registry/**/<이름>.meta.json`을 두고 스크립트로 합치게 만든다.** 그러면 각자 자기 파일만 고친다. 합쳐진 `registry.json`은 커밋하지 않는다.

같은 이유로 컴포넌트의 문서와 예제도 소스 옆에 둔다: `<이름>.doc.md`와 `<이름>.demo.tsx`. **컴포넌트를 만든 묶음이 쓰고, WP8은 그것을 화면에 그리기만 한다.** 그래서 컴포넌트 담당은 WP8을 기다리지 않는다.

---

## WP0 골격

[architecture.md](architecture.md)의 모양대로 빈 저장소를 만든다.

- pnpm 작업 공간, TypeScript, vitest(jsdom과 브라우저 프로젝트), Vite 8, `@solidjs/vite-plugin`, lint와 format, changesets.
- `~/*` 경로가 `tsc`, Vite, vitest에서 모두 풀린다.
- 패키지 빌드가 `types`, `solid`, `default`를 만든다. JSX가 있는 시험용 패키지로 확인한다.
- 시험 중 Solid 개발 경고가 나오면 실패하게 한다.
- `docs/reference`의 시험을 CI에서도 돌린다.
- `meta.json`을 합치는 스크립트와 레지스트리 검사 스크립트: import한 `~/registry/...`가 모두 `registryDependencies`에 있는지, 이름이 npm 패키지와 겹치지 않는지, 설명이 있는지.
- **설치 시험 스크립트** `pnpm test:install <이름>`: 임시 폴더에 빈 Solid 2 프로젝트를 만들고, 레지스트리 JSON은 로컬 서버로, 아직 배포하지 않은 `@solidual/*` 패키지는 로컬 npm 레지스트리(Verdaccio)로 내보낸다. `.npmrc`의 `@solidual:registry`를 로컬 주소로 두면 진짜 npm에는 가지 않는다. 설치한 뒤 `tsc`와 빌드를 돌린다. `DISABLE_TELEMETRY=1`을 준다.
- 부품을 눈으로 볼 간단한 화면(`pnpm demo`). 모든 `*.demo.tsx`를 목록으로 보여준다.

**완료:** 새로 받은 저장소에서 `pnpm install && pnpm check`(타입, lint, 시험, 빌드)가 통과한다. 바깥으로 배포하는 작업은 넣지 않는다.

## WP1 core

[packages.md](packages.md#solidualcore)대로. 참고 코드를 옮긴다.

**완료:** 참고 시험을 옮기고 함수마다 경계값 시험(0, 음수, 단위가 바뀌는 지점). 의존성 0개. 빌드 결과에 Solid import가 없다.

## WP2 토큰과 P1 부품

`tokens`, `theme`, `cn`, `now`, `icon`, Code Block과 `highlight`, 그리고 P1 부품 11개(Button, Badge, Item, Kbd, Input Group, Textarea, Collapsible, Tooltip, Scroll Area, Skeleton, Checkbox).

**완료:** 부품마다 [완료 조건](#컴포넌트-하나의-완료-조건). `theme` 없이도 읽힌다. Button의 높이와 모서리가 목업과 1px 안에서 같다.

## WP3 ai-sdk, WP4 tanstack-ai

참고 코드와 시험을 옮기고 [packages.md](packages.md)의 "더 할 일"을 채운다.

**완료:**
- 전송 계층이 받은 메시지에 사용자의 글이 들어 있다는 시험이 있다. 이 시험은 지우지 않는다.
- 승인, 거절, **승인이 둘일 때**, 답이 오는 중에 보내고 멈추기, 연결 오류, 컴포넌트가 사라질 때의 정리를 시험한다.
- 스트리밍 비용을 재서 README에 측정 조건과 함께 적는다.
- 최소 예제가 README에 있고, 그 예제가 실제로 컴파일된다.

## WP5 markdown

**완료:** 참고 시험에 이미지와 링크 prop, 할 일 목록을 더한다. 공격 예시 시험을 `safeHref`가 아니라 **그려진 결과의 `href`** 기준으로도 한다. 나눠 넣은 결과가 한 번에 넣은 결과와 같다는 무작위 시험은 참고 코드에 60개가 있다. 문법 조각을 늘려 200개로 돌린다.

## WP6 primitives

**완료:** [아홉 가지 동작](packages.md#message-scroller)마다 Chromium 시험이 하나 이상. 메시지 500개에서 위로 올린 상태로 스트리밍해도 보던 줄이 1px도 움직이지 않는다. 질문지는 키보드만으로 처음부터 끝까지 답할 수 있다.

## WP7 P1 컴포넌트

14개 중 Code Block은 WP2에서 만들고 나머지 13개를 여기서 만든다. 7a는 Trace부터. 7c의 Approval은 목업 홈과 나란히 놓고 본다.

**완료:** 컴포넌트마다 아래 완료 조건.

## WP8 사이트와 레지스트리

- 홈, Docs, Components, 상세, Blocks 화면. 문구는 목업을 따르고, **코드 예제는 목업이 아니라 `docs/`와 실제 소스에서 가져온다.** 목업의 코드는 모양을 보이려는 것이다.
- 소스 옆의 `*.doc.md`와 `*.demo.tsx`를 그린다. 내용은 고치지 않는다.
- 모든 항목으로 설치 시험을 돌린다.
- `/llms.txt`, 페이지별 Markdown, `/r/registry.json`.

**완료:** 로컬에서 만든 주소로 `npx shadcn@latest add @solidual/trace`가 되고 코딩 에이전트가 MCP로 목록을 읽는다. 공개 배포는 도메인과 호스팅을 사용자가 정한 뒤에 한다.

## WP9 P1 마무리

**완료:** 빈 프로젝트에서 문서만 보고 다음이 된다.

1. 설치하고 메시지를 보낸다.
2. 도구가 실행되는 것을 본다.
3. 승인하거나 거절하고 이어진다.
4. 중간에 멈춘다.

AI SDK와 TanStack AI 각각으로, 실제 모델로 한 번씩 확인한다. API 키는 사용자에게 받는다. 화면 읽기 프로그램(VoiceOver)으로 승인까지 해 본다. 배포 전에 [열린 질문](decisions.md#열린-질문) 중 "첫 배포 전" 항목을 사용자에게 확인받는다.

## WP10에서 WP12

[components.md](components.md)의 P2, P3, 블록. P1을 만들며 배운 것으로 명세를 먼저 고친 뒤 시작한다. WP10은 다음 셋으로 나눠 동시에 한다.

| 묶음 | 소유 파일 |
|---|---|
| 10a 입력과 부품 | `registry/agent/{sources,attachment,suggestion,model-selector}`, Prompt Input에 넣는 `PromptInputAttach`, `registry/ui/{select,popover,dropdown-menu,command,combobox,dialog,sheet,tabs,switch,resizable,toast}` |
| 10b 변경과 계획 | `registry/agent/{diff,test-results,plan,plan-review,queue,checkpoint,autonomy}`, `registry/lib/{patch,reorder}`, `registry/ui/segmented-control` |
| 10c 여러 에이전트 | `registry/agent/{agent-inbox,run-card,agent-tree,file-tree}`, `registry/lib/tree` |

WP12는 12a와 12b를 동시에 하고, 둘을 합친 뒤 12c를 한다.

| 묶음 | 소유 파일 |
|---|---|
| 12a 기록과 결과 | `registry/agent/{ledger,handoff,recap,artifact,web-preview}` |
| 12b 시간과 비용 | `registry/agent/{lanes,waterfall,usage}`, `registry/lib/timeline` |
| 12c 블록 | `registry/blocks/{mission-control,run-inspector}` |

각자 자기 파일과 시험만 고친다. 상태 표는 리뷰하는 쪽이 고친다.

## WP13 SEO와 GEO

검색 엔진과 AI 답변 도구가 solidual을 찾고, 정확히 설명하고, 설치 명령까지 안내하게 한다. **npm 첫 배포보다 먼저 끝낸다.** npm 페이지는 배포한 시점의 README와 소개로 굳기 때문이다.

**지금 부족한 것(2026-12-29에 공개 사이트에서 확인):** 설명이 "Asks before it acts"처럼 짧은 문구뿐이고, canonical, 공유 이미지, 구조화 데이터, sitemap이 없다. `llms.txt`는 링크만 있고 설명이 없다.

### 설명 문장

- `*.meta.json`의 `description`을 **그것만 읽어도 무엇인지 아는 문장**으로 바꾼다. shadcn CLI와 MCP가 코딩 에이전트에게 보여 주는 문장이고, 검색 결과의 설명으로도 쓴다. 영어 70자에서 160자, 항목마다 달라야 한다. 무엇인지, 사용자가 무엇을 할 수 있는지를 소스에서 확인한 사실로 적는다. 예: "Approval card for Solid 2 that shows what an agent wants to do and lets a person allow or deny it." 같은 틀을 되풀이하지 않고, 꾸미는 말과 검색어 나열을 쓰지 않는다.
- **화면에 보이는 짧은 문구는 바꾸지 않는다.** 상세 화면과 갤러리는 `.doc.md`의 첫 줄을 쓴다. 지금은 두 값이 같으므로 `generate.mjs`에서 출처만 나눈다. 검색 창은 둘 다로 찾는다.

### 페이지마다

- `title`: 홈은 `solidual · Agent UI components for Solid 2`, 상세는 `Approval component for Solid 2 · solidual`(유틸리티는 utility, 블록은 block). 목록과 Docs도 무엇의 목록인지 말한다. 모두 다르다.
- `meta description`, 절대 주소 `canonical`(마지막 `/` 포함), Open Graph, Twitter `summary_large_image`, 절대 주소 Markdown `alternate`, `assets/icon.svg` 아이콘.
- `<meta charset>`은 앞 1024바이트 안에 둔다. 404는 `noindex`이고 canonical과 구조화 데이터가 없다.
- JSON-LD: 홈은 `WebSite`와 `SoftwareSourceCode`, 상세는 `TechArticle`과 `BreadcrumbList`. 화면이나 저장소에 있는 사실만 적는다. 평점, 사용자 수, 날짜를 지어내지 않는다. `<`를 이스케이프한다. `FAQPage`는 쓰지 않는다.
- 공유 이미지 `og.png`는 1200×630 한 장을 커밋한다. `DESIGN.md`의 글꼴, 색, 간격으로 그리고 실제 컴포넌트를 보여 준다. 다시 만드는 스크립트를 함께 둔다. 사이트 빌드는 이 스크립트를 돌리지 않는다.

### 사이트 전체

- `sitemap.xml`: 404를 뺀 모든 페이지의 canonical 주소. 정확한 수정일을 알 수 없으니 `lastmod`는 넣지 않는다.
- `robots.txt`는 만들지 않는다. 크롤러는 `https://handlecusion.github.io/robots.txt`만 읽고 `/solidual/robots.txt`는 읽지 않는다. 지금은 없으므로 모두 허용된다.
- `llms.txt`: [llmstxt.org](https://llmstxt.org) 형식. 한 줄 소개, 사실 목록(Solid 2 전용, 필요한 것, 지원 SDK, 배포 방식, 라이선스, 설치 명령), 이어서 Docs, Components, Blocks별 링크와 설명.
- `llms-full.txt`: 문서와 항목별 설명, 설치 명령, 사용법, props, 접근성. 소스 전문은 넣지 않는다.
- 페이지별 `.md`는 제목, 설명, canonical 주소로 시작한다.
- Docs 끝에 `Questions`를 둔다. Solid 1에서 되는지, React용 shadcn/ui나 AI Elements와 무엇이 다른지, 어떤 SDK를 쓰는지, npm 패키지인지 복사하는 소스인지, 코딩 에이전트가 어떻게 설치하는지(shadcn MCP). 답은 한두 문장으로 짧게 쓰고 `docs/`와 코드로 확인한다. **홈에는 글을 늘리지 않는다.**

### 저장소와 npm 소개

- `README.md`: 첫 화면에서 무엇인지, 어떻게 설치하는지, 무엇이 들어 있는지 영어로 답한다. 한국어 개발 안내는 그대로 둔다. npm에 아직 없다는 안내는 WP14에서 지운다.
- 패키지 다섯 개의 `package.json`에 서로 다른 `description`, `keywords`, `homepage`(그 패키지에 맞는 문서 주소), `bugs`를 넣는다. 사람 이름과 메일 주소는 넣지 않는다.
- 패키지 README는 npm에서 그것만 읽는 사람을 위한 글이다. 첫 문장에서 무엇인지 말하고 `npm install` 명령을 둔다. 상대 링크는 npm에서 깨지니 절대 주소로 바꾼다. 측정 조건과 고지는 지우지 않는다.

**완료:** `node apps/www/seo.test.mjs`가 빌드된 사이트에서 위 규칙을 모두 확인한다(모든 페이지의 제목과 설명이 다르고 길이가 맞음, canonical과 sitemap이 같음, JSON-LD가 파싱됨, `h1`이 하나, 공유 이미지가 1200×630, `llms.txt`와 화면의 내부 링크가 모두 열림, charset 위치). `pnpm test:site`에 넣어 CI와 Pages가 함께 돌린다. 화면은 Docs의 Questions 말고는 달라지지 않는다.

순위나 AI 답변에 나오는지는 약속할 수 없다. Google Search Console과 Bing Webmaster 등록은 사용자 계정이 필요하다.

## WP14 npm 첫 배포

npm 조직 `solidual`(소유자 `handlecusion`)에 `@solidual/{core,markdown,primitives,ai-sdk,tanstack-ai}`를 공개로 배포한다. 배포한 이름과 버전은 다시 쓸 수 없다.

1. 사용자가 npm에 로그인하고 조직을 만든다. 버전을 확인받는다.
2. 압축 파일을 열어 `dist`, README, LICENSE만 있는지, `workspace:*`가 실제 버전으로 바뀌었는지, 빈 프로젝트에 설치되는지 본다.
3. `core`부터 배포하고, 진짜 npm에서 설치해 확인한다.
4. 사이트, README, 빠른 시작에서 "아직 배포하지 않음"과 로컬 레지스트리 안내를 지운다. 공개 주소만으로 빠른 시작을 처음부터 해 본다.

---

## 컴포넌트 하나의 완료 조건

- [ ] 명세의 prop과 동작이 모두 있다. 다르게 했다면 명세를 고치고 이유를 적었다.
- [ ] 여섯 상태 중 해당하는 것을 모두 그려 보았다. 빈 값, 아주 긴 글, 280px 폭도.
- [ ] 키보드만으로 쓸 수 있고 포커스가 보인다.
- [ ] 이름, 역할, 상태가 화면 읽기 프로그램에 전달된다. axe 검사에서 오류가 없다.
- [ ] 밝은 화면과 어두운 화면, 움직임 줄이기 설정에서 확인했다.
- [ ] 목업 옆에 두고 눈으로 비교했다.
- [ ] 시험이 있다. Solid 개발 경고가 없다.
- [ ] `meta.json`의 의존성이 맞고 `pnpm test:install <이름>`이 통과한다.
- [ ] 소스 옆의 `.doc.md`와 `.demo.tsx`에 예제, props, 접근성이 있다.
- [ ] 옮겨 온 코드가 있으면 출처와 라이선스를 적었다.

## 끝났을 때 보고하는 법

무엇을 했는지, 어떤 명령으로 확인했는지, 확인하지 못한 것이 무엇인지 적는다. 시험이 실패했거나 건너뛴 것이 있으면 그대로 적는다. 명세와 다르게 한 결정은 `docs/decisions.md`에 한 줄 남긴다.
