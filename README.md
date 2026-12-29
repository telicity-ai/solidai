<img src="assets/icon.svg" width="64" height="64" alt="">

# solidh

solidh is a library of agent UI components for Solid 2. Build chat, review tool calls and approve changes with editable components or start from a [complete screen](https://handlecusion.github.io/solidh/blocks/). Adapters connect AI SDK and TanStack AI to the same six step states.

**What is inside:** Message Scroller, Prompt Input, Stream Text, Trace, Tool, Approval, Question, Plan Review, Diff, Terminal, Agent Inbox, Waterfall, [and more](https://handlecusion.github.io/solidh/components/), plus the primitives they are built on.

In a Solid 2 project with Tailwind CSS, merge this registry into `components.json` and keep your aliases and CSS path.

```json
{
  "registries": {
    "@solidh": "https://handlecusion.github.io/solidh/r/{name}.json"
  }
}
```

Copy [Code Block](https://handlecusion.github.io/solidh/components/code-block/) into your project with the shadcn CLI.

```sh
npx shadcn@4.24.1 add @solidh/code-block
```

> The `@solidh` npm packages are not published yet. Components that use them and the SDK examples need a [local package registry](https://handlecusion.github.io/solidh/docs/#ai-sdk-manual-setup).

- **See it:** https://handlecusion.github.io/solidh/
- **Run it here:** `npx -y pnpm@12.31.0 install`, then `npx -y pnpm@12.31.0 build` and `npx -y pnpm@12.31.0 site`. The page is at http://localhost:4173.
- **Build it:** start with [AGENTS.md](AGENTS.md). The documentation is in Korean.

| | |
|---|---|
| [PRODUCT.md](PRODUCT.md) | Who it is for and what it does |
| [DESIGN.md](DESIGN.md) | Color, type, spacing, shape and motion |
| [docs/decisions.md](docs/decisions.md) | What is decided, why, and what is still open |
| [docs/architecture.md](docs/architecture.md) | Repository, registry, tokens and tests |
| [docs/solid-2.md](docs/solid-2.md) | Rules for writing Solid 2 code here |
| [docs/packages.md](docs/packages.md) | The five npm packages |
| [docs/components.md](docs/components.md) | 23 primitives, 37 components, 4 blocks |
| [docs/roadmap.md](docs/roadmap.md) | Work packages, order and definition of done |
| [docs/reference](docs/reference) | Code that was run and tested |

MIT. Notices for ported code are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## 개발

Node 24와 pnpm 12.31.0에서 `pnpm install`을 실행한다. pnpm이 없으면 명령마다 `pnpm` 대신 `npx -y pnpm@12.31.0`을 쓴다. Chromium이 없으면 `pnpm exec playwright install --no-shell chromium`으로 준비한다.

- `pnpm check`는 패키지와 예제 빌드, 타입, Biome, Vitest, 레지스트리 검사와 참고 코드 시험을 돌린다. 참고 코드 의존성은 npm으로 따로 설치한다.
- `pnpm demo`는 `registry/**/*.demo.tsx`의 기본 내보내기를 그린다. 설명은 같은 이름의 `.doc.md`에 둔다.
- `pnpm registry`는 `.meta.json`을 모아 `registry.json`을 만든다. `pnpm registry:check`로 이름, 설명, 의존성을 확인한다.
- `pnpm test:install cn`은 임시 프로젝트에 소스를 설치한다. `cn` 대신 `probe`를 주면 로컬 npm 패키지와 경로 치환도 시험한다. 외부 의존성을 받으려면 인터넷 연결이 필요하다.
- `*.browser.test.tsx`는 Chromium에서, 일반 `*.test.tsx`는 jsdom에서 실행한다. 경고가 예상되면 시험 안에서 `~/test/setup`의 `expectWarning(/경고 코드/)`을 한 번 호출한다.

다섯 패키지는 버전을 함께 올린다. 0.x에서는 마이너 버전에서도 공개 API가 바뀔 수 있다.
