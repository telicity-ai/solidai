# 컴포넌트 명세

기본 부품 23개, 에이전트 컴포넌트 37개, 블록 4개. 이름과 한 줄 설명은 목업의 Components 화면과 같다.

이 문서는 **무엇을 만족해야 하는지**를 정한다. 모양은 [DESIGN.md](../DESIGN.md)와 목업, 쓰는 방식은 [architecture.md](architecture.md#컴포넌트-쓰는-법)를 따른다. 데이터 타입은 모두 `@solidual/core`에서 온다([정의](reference/src/core.ts)).

표기: **S** shadcn/ui, **E** AI Elements, **A** affectUI. 구조를 참고할 곳이다. 원본은 React이므로 동작과 접근성을 읽고 코드는 새로 쓴다. A의 유료 항목은 개념만 참고한다.

## 모든 컴포넌트에 해당하는 것

- 데이터를 prop으로 받고 이벤트를 밖으로 보낸다. 불러오기, 저장, 전송은 하지 않는다.
- 아래 `interface`는 주된 prop만 적었다. 모두 `class`와 해당 요소의 나머지 속성을 받는다.
- 배열 prop은 매번 새로 만들어져 들어온다고 가정한다. 목록은 `<For keyed={(x) => x.id}>`로 그린다. 그래야 단계 하나가 바뀔 때 열린 행이 닫히지 않는다.
- 비어 있음, 오류, 아주 긴 글(제목 200자, 띄어쓰기 없는 경로), 좁은 폭(280px)에서 깨지지 않는다.
- 완료 조건은 [roadmap.md](roadmap.md#컴포넌트-하나의-완료-조건)에 있다.

### P1을 만들며 배운 것

P1 리뷰에서 실제로 나온 문제다. P2부터는 처음부터 지킨다.

- **실패하면 다시 할 수 있다.** 사람의 행동을 받는 콜백은 `void | Promise<void>`를 돌려준다. 기다리는 동안 두 번 눌리지 않고, 실패하면 고른 것과 쓴 글을 살려 다시 연다. 늦게 온 옛 결과가 새 요청을 건드리지 않는다.
- **한 행동에 콜백 하나.** 건너뛰기나 취소에 두 콜백을 함께 부르면 서버에 답이 두 번 간다.
- **id가 바뀌면 새로 시작한다.** 같은 자리에서 다른 요청을 받아도 앞의 잠금, 오류, 선택이 남지 않는다. 배열이 새로 만들어졌다는 이유로는 초기화하지 않는다.
- **되돌리기 어려운 일은 버튼을 눌러야만 일어난다.** 빈 입력창의 Enter나 두 번 누르기로 멈추거나 지우지 않는다.
- **사라질 버튼에 있던 포커스는 카드로 옮긴다.** `body`로 떨어뜨리지 않는다. 포커스가 없었다면 빼앗지 않는다.
- **답하기 전후의 크기가 같다.** 고르지 않은 선택지도 남긴다. 다만 오류처럼 꼭 읽어야 하는 글은 자르지 않고 카드를 늘린다.
- **옆으로 넘치는 영역은 키보드로도 넘긴다**(`tabindex="0"`). 이름과 단어는 중간에서 끊지 않는다.
- **넘겨받은 `on...` 처리기를 먼저 부르고** `defaultPrevented`를 따른다.
- **수는 `formatTokens`, 시간은 `formatDuration`으로 적는다.** 한도와 비교하는 수는 내림한다. 다 차지 않았는데 다 찬 것처럼 보이면 안 된다.
- 색은 토큰 변수만 쓴다. 사용자 앱에 `color-scheme`이 없을 수 있어 `light-dark()`를 쓰지 않는다.
- 숨길 요소가 자기 자신일 때는 `inert:` 대신 `[&[inert]]:`를 쓴다. Tailwind의 `inert:`는 바깥 요소가 비활성일 때도 걸려서, 대화상자 뒤에 있는 컴포넌트의 내용이 사라진다.
- 고를 수 있는 목록은 Tab으로 한 줄에만 들어가고 화살표로 옮긴다. 고른 줄은 배경이 어두워지므로 그 안의 회색 글자를 본문색으로 바꾼다.
- 모든 `*.demo.tsx`는 서버에서 그리고 hydrate해도 경고가 없다(`test/ssr`가 자동으로 확인한다). 스스로 카드인 컴포넌트는 가장 바깥에 `rounded-card`를 준다. 사이트가 카드를 한 번 더 씌우지 않는다.
- `.doc.md`는 첫 줄 설명(`meta.json`의 설명과 같은 글), 예제 코드, `## Parts`, `## Props` 표, `## Accessibility` 순서다. 예제의 import는 설치된 뒤의 경로(`~/components/...`)다.

---

## 기본 부품 23개

`registry/ui/`. 이름과 부분 구성은 shadcn/ui를 따른다. 사용자가 이미 아는 이름이기 때문이다. 동작은 Kobalte에서 가져온다.

| 부품 | Kobalte 경로 | 단계 | 메모 |
|---|---|---|---|
| Button | `button` | P1 | 변형 `default outline soft ghost`, 크기 `default(32) lg(40) icon(32)`. 눌릴 때 0.97배 |
| Badge | `badge` | P1 | `neutral waiting failed` |
| Item | 직접 | P1 | 아이콘, 제목, 설명, 오른쪽 자리로 된 한 줄 |
| Kbd | 직접 | P1 | `<kbd>` |
| Input Group | 직접 | P1 | 입력과 버튼을 한 테두리로 묶는다. Prompt Input이 쓴다 |
| Textarea | `text-field` | P1 | 높이는 `field-sizing: content`. 터치 화면은 16px 글자 |
| Collapsible | `collapsible` | P1 | Trace의 펼침 |
| Tooltip | `tooltip` | P1 | |
| Scroll Area | 직접(CSS) | P1 | `scrollbar-width: thin`과 가장자리 흐림. 스크롤을 흉내 내지 않는다 |
| Skeleton | `skeleton` | P1 | |
| Checkbox | `checkbox` | P1 | Question이 쓴다 |
| Segmented Control | `segmented-control` | P2 | Autonomy |
| Select | `select` | P2 | |
| Popover | `popover` | P2 | |
| Dropdown Menu | `dropdown-menu` | P2 | |
| Command | `listbox`와 검색 입력 | P2 | [Search와 비교한 결과](decisions.md#wp10a-입력과-선택) |
| Combobox | `combobox` | P2 | |
| Dialog | `dialog` | P2 | |
| Sheet | `drawer`나 `dialog` | P2 | 좁은 화면의 Agent Inbox |
| Tabs | `tabs` | P2 | |
| Switch | `switch` | P2 | |
| Resizable | `resizable` | P2 | Workspace |
| Toast | `toast` | P2 | |

그 밖에 `registry/ui/icon.tsx`(lucide 데이터를 그림), `registry/lib/cn.ts`(`cn`), `registry/lib/now.ts`(`createNow`)가 있다. 셋 다 [pattern.tsx](reference/src/pattern.tsx)에 시험한 코드가 있다. Kobalte 경로는 2.1.2 패키지에서 확인했다. P1 부품은 Chromium에서 실행했다.

상태 아이콘은 `registry/agent/state-icon.tsx`에 둔다. 여섯 모양의 path는 목업 `index.html`의 `I` 객체에 있다. 모든 컴포넌트가 이것만 쓴다.

---

# P1: 대화하고, 보고, 승인한다 (14개)

## Conversation

### Message Scroller · `message-scroller` · S
Follows the reply, keeps your place

`@solidual/primitives/message-scroller`에 모양을 입힌다. 부분 이름은 `MessageScrollerProvider`, `MessageScroller`, `MessageScrollerViewport`, `MessageScrollerContent`, `MessageScrollerItem`, `MessageScrollerButton`.

- 동작은 [packages.md](packages.md#message-scroller)의 아홉 가지. 여기서 다시 구현하지 않는다.
- `MessageScrollerContent`에 `messages`를 주면 `anchor={(m) => m.role === "user"}`로 방금 보낸 글을 화면에 올린다. 읽던 위치가 위쪽이어도 자기가 보낸 글은 보여야 한다.
- 버튼은 아래로 갈 때 "Latest" 글자와 화살표가 있는 알약 모양이다. 갈 곳이 없으면 사라지고 자리를 차지하지 않는다.
- 항목에 `content-visibility: auto`와 `contain-intrinsic-size: auto 120px`를 준다. 이 상태에서 위치 유지가 깨지지 않는지 브라우저 시험으로 확인한다.

### Message · `message` · S E
One turn from either side

```ts
interface MessageProps { from: "user" | "assistant" }
```

부분: `Message`, `MessageContent`, `MessageActions`. 사용자는 오른쪽 말풍선(최대 폭 85%), 에이전트는 바탕 없는 글이다. 동작 버튼은 포인터가 없는 기기에서 항상 보이고, 있는 기기에서는 올리거나 포커스가 들어올 때 나타난다. 나타나도 줄 높이는 그대로다. 보낸 사람은 `sr-only` 글자로도 알린다("You said", "Agent said").

### Stream Text · `stream-text` · E
Markdown that renders as it arrives

```ts
interface StreamTextProps { text: string; streaming?: boolean }
```

`@solidual/markdown`에 글자 모양을 입히고 `code`에 Code Block을 넣는다. `streaming`이면 글 끝에 커서를 붙이고 `aria-busy="true"`를 준다. 커서는 마지막 블록의 마지막 글자 뒤에 온다. 표와 코드는 가로로 스크롤되고 바깥 폭을 넓히지 않는다. 글자를 하나씩 늦춰 보이는 효과는 넣지 않는다. 받은 것은 바로 보인다.

### Marker · `marker` · S
A note between turns

대화 사이의 한 줄 알림. "Conversation summarized", "Switched to Opus 5.6". `variant: "plain" | "separator"`. 줄은 장식이라 읽히지 않는다.

### Prompt Input · `prompt-input` · E
Write, attach, stop

```ts
interface PromptInputProps {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  status?: "ready" | "submitted" | "streaming" | "error"
  onSubmit: (text: string) => void | Promise<unknown>
  onStop?: () => void
  disabled?: boolean
}
```

부분: `PromptInput`(form), `PromptInputTextarea`, `PromptInputActions`, `PromptInputSubmit`. 첨부와 모델 선택은 P2에서 `PromptInputActions` 안에 넣는다.

- Enter로 보내고 Shift+Enter로 줄을 바꾼다. **한글 조합 중 Enter는 무시한다**(`event.isComposing`).
- 빈 글(공백만 있는 글 포함)은 보낼 수 없고 버튼이 비활성이다.
- 실행 중이고 글이 비어 있으면 보내기 버튼이 Stop으로 바뀐다. 글이 있으면 보내기로 남고, 어댑터의 `queue()`에 들어간다. 줄을 보여주는 Queue는 P2라서 P1에서는 입력창 위에 "1 queued"만 적는다. 보낼 수 없는 상태(TanStack의 `blocked()`)는 `disabled`로 받는다. 이때도 글은 쓸 수 있고 보내기만 막힌다.
- 보내기와 Stop은 같은 버튼 자리를 쓰되, Stop으로 바뀐 직후 300ms 동안은 누름을 무시한다. 보내려고 두 번 누르다 멈추는 일을 막는다. 빈 입력창의 Enter는 실행을 멈추지 않는다.
- 보낸 뒤 입력을 비우고 포커스를 유지한다. 제어 모드에서는 부모가 반영한 값을 따른다.
- `onSubmit`이 오류를 던지거나 Promise가 거부되면 빈 입력창에 원문을 복원한다. 새 초안이 있거나 부모가 복원을 반영하지 않으면 실패한 원문을 따로 보여 주고, Restore를 누르면 초안 앞에 붙인다. `onSubmitError(error, text)`로 실패를 알린다.
- 기본 form 이벤트는 `onFormSubmit`으로 받는다. 여기서 `preventDefault()`를 부르면 보내기와 중지를 모두 취소한다.
- Escape는 아무 일도 하지 않는다. 쓰던 글을 잃지 않게 한다.

### Code Block · `code-block` · S
Code you can copy

```ts
interface CodeBlockProps { code: string; lang?: string; title?: string; highlight?: (code: string, lang: string) => Promise<HighlightedLine[]> }
```

- 색칠이 없어도 완전한 컴포넌트다. `HighlightedLine`은 `{ content: string; muted?: boolean }[]`이다. 색칠은 나중에 붙는 덤이고, 붙을 때 크기가 바뀌지 않는다.
- `shiki`는 따로 `registry/lib/highlight.ts`에 두고 필요한 언어만 늦게 불러온다. 결과는 **토큰 배열**로 받아 `<span>`으로 그린다. `codeToHtml`의 문자열을 `innerHTML`에 넣지 않는다.
- 스트리밍 중에는 색칠하지 않고, 글이 150ms 멈추면 한다. 늦게 끝난 옛 결과는 버린다. 이미 색칠한 줄은 글이 바뀌지 않는 한 색을 유지한다.
- 복사하면 아이콘이 체크로 바뀌고 1.6초 뒤 돌아온다. 실패하면 바꾸지 않는다. "Copied"를 `role="status"`로 알린다.

## Activity

### Trace · `trace` · S
The line every step is built on

**가장 먼저 만든다.** Reasoning, Tool, Terminal, Subagent, Plan, Agent Inbox가 모두 이 줄을 쓴다.

```ts
interface TraceProps { steps?: Step[]; children?: Element; renderStep?: (step: () => Step) => Element }
interface TraceLineProps { state?: StepState; children: Element }
```

부분: `Trace`(목록), `TraceItem`(펼쳐지는 묶음), `TraceTrigger`, `TraceLine`, `TraceIcon`, `TraceTitle`, `TraceDetail`, `TraceContent`. `children`과 `steps` 중 하나를 준다. 둘 다 있으면 `children`이 이긴다.

- `steps`를 주면 `kind`에 맞는 컴포넌트로 그린다. 여기서 Reasoning과 Tool을 직접 import하면 Trace 하나를 설치해도 전부 딸려 온다. **기본 행은 제목을 보이고, 펼치면 `error`(글자 그대로)와 `steps`가 나온다. 종류별 모양은 `renderStep`으로 받는다.** 기본 행에서는 승인에 답할 수 없으니, 문서의 첫 예제에 `waiting` 단계를 Approval로 그리는 `renderStep`을 넣는다.
- 상태와 모양은 `DESIGN.md`의 상태 표를 그대로 따른다. 반짝임은 `running` 제목에만.
- 보여줄 내용이 없으면 버튼이 아니라 글로 그린다. Tab이 멈추지 않는다.
- 펼친 상태는 단계가 갱신되어도 유지된다. `id`가 같으면 같은 행이다.
- `failed`와 `waiting` 행은 처음에 펼쳐 둔다. 사용자가 한 번이라도 손대면 그 뒤로는 자동으로 여닫지 않는다.
- 들여쓰기는 두 단계까지만 하고 그 아래는 같은 깊이로 둔다. 좁은 화면에서 글이 남는다.
- 숫자는 `tabular-nums`. 초가 올라가도 옆이 흔들리지 않는다.

### Reasoning · `reasoning` · E
How long it thought, and about what

```ts
interface ReasoningProps { state: StepState; text?: string; startedAt?: number; endedAt?: number; open?: boolean; onOpenChange?: (open: boolean) => void }
```

`running`이면 "Thinking"과 초, 끝나면 "Thought for 12s". 시간을 모르면 "Thought"만 쓴다. 지어내지 않는다. 기본은 접힘이다. 펼치면 흐린 글로 내용이 나오고, 진행 중에는 높이를 제한해 끝부분이 보이게 한다. 글이 없으면 펼칠 수 없다.

### Tool · `tool` · E A
A call, its result or its error

```ts
interface ToolProps { step: Step; children?: Element }
```

부분: `Tool`, `ToolInput`, `ToolOutput`, `ToolError`. 접으면 Trace 한 줄이고 펼치면 입력과 결과가 나온다.

- 입력이 객체면 짧은 값은 이름과 값의 목록, 나머지는 JSON 코드로 보인다. 결과가 글이면 글로, 객체면 JSON으로 보인다. 10KB를 넘으면 앞부분과 "Show all"을 둔다.
- 오류는 `failed` 제목 아래 **무엇을 할 수 있는지**와 함께 보인다. 버튼은 `children`으로 받는다. 목업의 "Reconnect GitHub"가 그 예다.
- 결과의 HTML은 글자로 보인다.

### Terminal · `terminal` · E
A command and its live output

```ts
interface TerminalProps { command: string; output: string; state: StepState; exitCode?: number; cwd?: string }
```

- 출력은 `role="log"`로 두되 실행 중에는 `aria-busy`. 끝나면 결과 한 문장만 알린다.
- 맨 아래를 보고 있으면 따라가고, 위로 올리면 멈춘다. `message-scroller`는 쓰지 않는다. 질문 고정이나 위쪽 추가가 필요 없어 `registry/lib/stick-to-bottom.ts`의 작은 함수로 충분하다. Reasoning도 같은 함수를 쓴다.
- ANSI 색은 기본 8색과 굵게만 해석하고 나머지 제어 문자는 지운다. 파서는 순수 함수로 떼어 시험한다. 캐리지 리턴(`\r`)은 그 줄을 덮어쓴다(진행 막대).
- 줄이 많으면 마지막 1,000줄만 그리고 위에 "Show earlier output"을 둔다.
- `failed`면 종료 코드를 글로 적는다. "Exited with 1".

### Subagent · `subagent` · E
Work handed to another agent

```ts
interface SubagentProps { step: Step; onOpen?: (id: string) => void; renderStep?: TraceProps["renderStep"] }
```

제목은 이름과 하는 일("Researcher is reading docs"), 옆에 걸린 시간. 펼치면 `step.steps`가 Trace로 나온다. 안쪽 단계가 `waiting`이면 바깥도 `waiting`으로 보인다(`summarize`). 접혀 있어도 사람이 필요한 것을 놓치지 않게 한다. `renderStep`은 안쪽 Trace로 넘긴다. 하위 에이전트의 승인에 답하려면 필요하다.

## Your turn

### Approval · `approval` · E A
Asks before it acts

**대표 컴포넌트다.** 목업 홈의 가운데 카드가 기준이다.

```ts
interface ApprovalProps {
  state: StepState
  onRespond: (approved: boolean) => void | Promise<void>
  request?: StepRequest
  onAskAgain?: () => void
  children: Element
}
```

부분: `Approval`, `ApprovalTitle`(질문), `ApprovalPreview`(실제로 실행할 내용), `ApprovalNote`(영향), `ApprovalActions`, `ApprovalResult`(답한 뒤의 면. `title`, `note`, `children`).

```tsx
<Approval state={step.state} request={step.request} onRespond={(ok) => void chat.respond(step.request!.id, ok)}>
  <ApprovalTitle>Run the migration on staging?</ApprovalTitle>
  <ApprovalPreview>pnpm db:migrate --env staging</ApprovalPreview>
  <ApprovalNote>Adds 1 table</ApprovalNote>
  <ApprovalResult title={step.title} note={step.detail} />
</Approval>
```

답할 때 쓰는 id는 `step.request.id`다. `step.id`는 도구 호출의 id라서 아무 일도 일어나지 않는다.

- **실행될 것을 그대로 보여준다.** 명령을 줄이거나 바꿔 쓰지 않는다. 길면 줄을 감아 전부 보인다. 제어 문자나 방향 제어 문자, 폭 없는 문자, 앞뒤 공백이 있으면 원문과 함께 JSON 이스케이프 표기도 보인다.
- Deny는 outline, Approve는 primary. 순서는 Deny, Approve. 빨강을 쓰지 않는다.
- `waiting`일 때만 주황 테두리가 있다. 답하는 순간 사라진다.
- 누르면 두 버튼을 바로 비활성으로 만들고 `state`가 바뀔 때까지 기다린다. 두 번 답할 수 없다. **시간이 지났다고 다시 열지 않는다.** 느린 서버에 승인과 거절이 모두 갈 수 있다. `onRespond`가 돌려준 Promise가 실패했을 때만 다시 누를 수 있게 하고 "Could not send. Try again"을 보인다.
- 답한 뒤 카드 크기가 같다. "Running…", "Ran the migration · You approved", "You denied the migration · Nothing was changed".
- "Nothing was changed"는 거절한 경우에만 쓴다. 실행하다 멈춘 경우에는 사실이 아닐 수 있다.
- `queued`면 "Approved. Waiting for the other requests"를 보인다.
- 자동으로 승인된 요청(`request.automatic`)은 "Approved automatically"로 적는다. "You approved"라고 쓰지 않는다.
- 처음에는 포커스를 옮기지 않고 `role="status"`로 질문을 한 번 알린다. 포커스가 있는 버튼으로 답하면 카드에 포커스를 둔다. **Enter나 단축키 하나로 승인되는 전역 글쇠를 넣지 않는다.** 입력 중 실수로 승인하는 일을 막는다.

### Question · `question` · S E A
Asks when it needs a choice

```ts
interface QuestionProps {
  questions: Question[]
  state: StepState
  answers?: Record<string, string[]>
  onSubmit: (answers: Record<string, string[]>) => void | Promise<void>
  onSkip?: () => void
}
```

`@solidual/primitives/questionnaire`를 쓴다. 질문이 하나이고 하나만 고르며 직접 입력이 없으면 **누르는 즉시 제출한다.** 그 밖에는 Next와 Submit이 나온다. 고른 답은 바탕이 ink로 바뀌고 나머지는 50%로 흐려진다. 답한 뒤에도 선택지가 그대로 남고 무엇을 골랐는지 보인다. `onSubmit`이 실패하면 고른 답을 살려 다시 연다. 질문의 id가 바뀌거나 다시 `waiting`이 되면 새로 시작한다. 전부 건너뛰면 `onSubmit` 대신 `onSkip`만 부른다. `allowOther`면 "Something else" 입력이 붙는다. 여기에는 이름표가 있어야 한다.

즉시 제출은 클릭(보조 기술 포함), Enter와 글자 단축키에 적용한다. 진짜 radio는 화살표로 움직이기만 해도 선택되므로, 화살표로 바뀐 것을 제출하면 안 된다.

## Insight

### Context Meter · `context-meter` · E A
What fills the context window

```ts
interface ContextMeterProps { usage: ContextUsage; compact?: boolean }
```

"124k of 200k"와 8px 막대. 구간은 ink와 회색으로만 나눈다. `role="meter"`, 값은 글로도 읽힌다("124k of 200k tokens used"). 90%를 넘으면 숫자 옆에 "Almost full"을 적는다. 주황을 쓰지 않는다. 사람이 답할 일이 아니다. `limit`을 넘거나 0이어도 깨지지 않는다. `compact`는 Prompt Input 옆에 두는 작은 원이다. P2의 Popover가 생기기 전까지는 읽기 전용이다. 사용량은 구간 합계가 기본이며, 별도 집계가 있으면 `usage.used`를 우선한다.

---

# P2: 계획하고, 고치고, 여러 일을 본다 (15개)

## Conversation

### Sources · `sources` · E
What the answer is based on

`{ sources: Source[] }`. "3 sources"를 펼치면 목록이 나온다. 링크는 `safeHref`를 거치고 새 탭으로 열며 `sr-only`로 "(opens in a new tab)"을 붙인다. 바깥 사이트의 아이콘을 불러오지 않는다. 무엇을 읽는지 제3자에게 알려지기 때문이다.

### Attachment · `attachment` · S
Files sent with a message

`{ attachment: Attachment; onRemove?: (id: string) => void; onRetry?: (id: string) => void }`. 이름, 크기, 상태. `uploading`이면 진행률(모르면 회전 아이콘), `failed`면 이유와 Retry. 긴 이름은 **가운데를** 줄여 확장자가 보이게 한다. 그림은 미리 보기를 넣고 크기를 먼저 잡아 둔다. 파일 고르기, 끌어 놓기, 붙여넣기는 `PromptInputAttach`가 받아 `onFiles(files)`로 넘긴다. 올리기는 사용자 코드가 한다. `prompt-input-attach`를 따로 설치하고 폼 안에 하나만 둔다. 로컬 그림은 Attachment에 `file?: File`로 넘기면 미리 보기 URL을 교체하거나 해제할 때 반납한다.

### Suggestion · `suggestion` · E
A next step, one tap away

`{ suggestions: string[]; onSelect: (text: string) => void }`. 알약 버튼들. 넘치면 줄을 바꾸고, `scroll`이면 한 줄로 옆으로 넘긴다. 누르면 바로 보낼지 입력창에 채울지는 사용자 코드가 정한다.

### Model Selector · `model-selector` · E A
Pick a model and effort

`{ models: ModelOption[]; value: string; onValueChange: (id: string) => void; effort?: string; efforts?: ModelOption[]; onEffortChange?: (id: string) => void }`. 8개 이하면 Dropdown Menu, 넘으면 검색이 있는 Command. 힌트는 "Slower", "Fastest"처럼 짧게. 특정 회사의 모델 목록을 코드에 넣지 않는다. `onEffortChange`를 주면 강도를 선택한다. 기본값은 low, medium, high이고 `efforts`로 바꿀 수 있다.

## Activity

### Diff · `diff` · S A
Changed lines to accept or reject

`{ file: FileChange; onDecide?: (hunkId: string, decision: "accepted" | "rejected" | undefined) => void | Promise<void> }`. 결정은 부모가 `hunk.decision`에 반영한다. 줄마다 앞에 `+`, `-`를 넣어 색 없이도 구분된다. 줄 번호는 선택되지 않게 해서 복사하면 코드만 나온다. `onDecide`가 있으면 묶음마다 Reject, Accept가 나온다. 결정한 뒤 Undo를 누르면 `undefined`로 알린다. 500줄이 넘으면 접어 둔다. unified diff 글을 `FileChange`로 바꾸는 `parsePatch()`를 `registry/lib/patch.ts`에 두고 이름 변경, 새 파일, 끝 줄바꿈 없음까지 시험한다.

### Test Results · `test-results` · E
What passed and what did not

`{ report: TestReport; onOpen?: (id: string) => void | Promise<void> }`. 실패를 먼저, 통과는 접어서 "14 passed". 실패를 펼치면 오류가 나온다. 합계는 `cases`에서 센다. 따로 받지 않는다. 어긋날 수 있기 때문이다.

### Plan · `plan` · E A
The steps, and how far along

`{ steps: Step[] }`. Trace를 쓴다. 제목 옆에 "2 of 4". 실행하면서 단계가 추가되면 목록이 자연스럽게 늘어난다. 끝난 단계를 숨기지 않는다.

## Your turn

### Plan Review · `plan-review` · A(개념)
Edit the plan before it starts

`{ steps: Step[]; onChange: (steps: Step[]) => void | Promise<void>; onStart: () => void | Promise<void>; onReject?: () => void | Promise<void> }`. 순서 바꾸기, 고치기, 지우기, 추가. 끌기는 포인터로, 키보드는 손잡이에서 Space로 집고 화살표로 옮긴다. 옮긴 위치를 글로 알린다("Moved to 2 of 3"). 지운 단계는 바로 되돌릴 수 있다. 비어 있거나 제목이 공백뿐이면 시작할 수 없다. 시작에 성공한 뒤에는 Plan으로 바뀐다.

### Autonomy · `autonomy` · A(개념)
How far it can go alone

`{ value: string; levels: { value: string; label: string; description: string; confirm?: boolean }[]; onValueChange: (value: string) => void | Promise<void> }`. Segmented Control 아래에 지금 설정이 뜻하는 바를 한 줄로 적는다("Commands still need approval"). `confirm`이 켜진 단계로 바꿀 때는 한 번 더 묻는다. 이 컴포넌트는 표시만 한다. **실제 제한은 서버가 해야 한다고 문서에 적는다.**

### Queue · `queue` · E A
Messages waiting their turn

`{ items: QueueItem[]; onReorder: (items: QueueItem[]) => void | Promise<void>; onRemove: (id: string) => void | Promise<void>; onEdit?: (id: string, text: string) => void | Promise<void>; onSendNow?: (id: string) => void | Promise<void> }`. 첫 항목에 "Next". 순서 바꾸기는 Plan Review와 같은 코드(`registry/lib/reorder.ts`)를 쓴다. 삭제는 같은 자리에서 확인하고 Escape로 취소한다. 비면 아무것도 그리지 않는다.

### Checkpoint · `checkpoint` · E A
A point you can go back to

`{ checkpoint: Checkpoint; onRestore: (id: string) => void | Promise<void> }`. 대화 사이의 점선과 이름. Restore를 누르면 무엇이 사라지는지 말하고 확인받는다("Later changes will be removed"). 확인은 같은 자리에서 버튼이 바뀌는 방식이다.

## Many agents

### Agent Inbox · `agent-inbox` · A(개념)
Every task, yours first

`{ runs: Run[]; value?: string; onValueChange?: (id: string) => void }`. `byAttention`으로 정렬한다. 위에 "1 needs you"(`needsYou`의 합). 포인터나 포커스가 목록 안에 있는 동안에는 순서를 바꾸지 않는다. 누르려던 줄이 도망가지 않게 한다. 지금 보는 줄은 `aria-current="true"`. 위아래 화살표와 Home, End로 포커스만 옮긴다. Enter나 Space로 선택한다. 순서가 고정된 동안 새 작업은 끝에 붙이고 사라진 작업은 뺀다.

### Run Card · `run-card` · A
One run at a glance

`{ run: Run; actions?: Element }`. 제목, 상태, 지금 하는 일, 시간, 비용. 비용을 모르면 자리를 비운다. `$0.00`으로 적지 않는다.

### Agent Tree · `agent-tree` · A
Who started whom

`{ run: Run; value?: string; onValueChange?: … }`. `role="tree"`와 화살표 글쇠. 접힌 부모는 `summarize`로 아래 상태를 보인다. 좌우 화살표로 접고 편다. 두 트리는 루트에 포커스를 두고 `aria-activedescendant`로 행을 가리킨다. 접어도 하위 선택은 유지한다. 서로 다른 가지에서 같은 id를 쓸 수 있다. 외부 값만으로 구분할 수 없으면 처음 만난 행을 선택한다.

## Output

### File Tree · `file-tree` · E
Files it made or changed

`{ files: FileChange[]; value?: string; onValueChange?: … }`. 경로 목록에서 폴더를 만든다. 하위가 하나뿐인 폴더는 `src/lib`처럼 합친다. 지운 파일은 취소선과 "Deleted". 바뀐 줄 수를 `+18 −4`로 보인다. 고친 파일은 줄 수만 보이고 "Modified"는 화면 읽기 프로그램에만 알린다. Agent Tree와 글쇠 동작을 공유한다(`registry/lib/tree.ts`). 경로 구분자를 통일한 뒤 같은 경로가 여러 번 나오면 마지막 변경을 쓴다. 선택 값은 원래 경로다.

---

# P3: 돌아보고, 분석하고, 결과를 연다 (8개)

P2를 리뷰하며 배운 것에 맞춰 2026-12-28에 자세히 고쳤다. 사람의 행동을 받는 콜백은 모두 `void | Promise<void>`다.

## 기록과 넘겨주기

### Ledger · `ledger` · A(개념)
What it changed, with undo

`{ entries: LedgerEntry[]; onUndo: (id: string) => void | Promise<void> }`. 받은 순서대로 그린다. 상태는 부모가 `entry.undo`로 정한다.

- `available`은 Undo 버튼, `running`은 "Undoing…", `done`은 "Undone", `impossible`은 "Can't be undone". 되돌릴 수 없다는 말은 숨기거나 툴팁에 넣지 않는다.
- 버튼 이름은 무엇을 되돌리는지까지 읽힌다("Undo: Closed 3 issues").
- 항목마다 따로 잠그고 따로 실패한다. 실패하면 "Could not undo. Try again."과 함께 다시 누를 수 있다. 하나를 되돌리는 동안 다른 항목은 쓸 수 있다.
- 버튼이 사라지면 포커스는 그 줄에 남는다. 줄 높이는 네 상태에서 같다.
- 비면 "No changes yet".

### Handoff · `handoff` · A(개념)
What was passed on, what was not

`{ handoff: Handoff }`. 제목은 "Researcher → Writer"이고 화살표는 "handed off to"로 읽힌다. "Passed on"과 "Left out" 두 목록을 같은 크기와 같은 글자색으로 보인다. 빠진 것을 접거나 흐리게 하지 않는다. `reason`은 제목 아래에 적는다. 목록이 비면 "Nothing"이라고 적는다. 상태 아이콘은 쓰지 않는다. 빠진 것은 멈춘 단계가 아니다.

### Recap · `recap` · A(개념)
What happened while you were away

`{ runs: Run[]; since: number; onOpen?: (state: "waiting" | "failed" | "done" | "stopped") => void }`. 필요한 것, 실패, 완료, 멈춤 순으로 0보다 큰 것만 보인다.

- **필요한 것**은 `needsYou`의 합이고 `since`와 관계없다. 오래전 요청도 아직 답을 기다린다. "2 things need you".
- 나머지는 맨 위 실행만 세고 `endedAt`이 `since`보다 뒤인 것만 넣는다. `endedAt`을 모르면 넣는다. 실패를 놓치는 것보다 낫다. "1 run failed", "6 runs finished".
- 모두 0이면 "Nothing new". `onOpen`이 없으면 버튼이 아니라 글이다.

## 시간과 비용

세로줄이 같은 시각을 뜻하는 계산은 `registry/lib/timeline.ts`에 순수 함수로 두고 Lanes와 Waterfall이 함께 쓴다. 끝나지 않은 막대는 `now`까지 자란다. `now`를 안 주면 끝나지 않은 것이 있을 때만 `createNow`를 켠다. 서버에서 그릴 때는 시각을 모르므로 끝나지 않은 막대는 시작점에 최소 폭으로 둔다. 끝이 시작보다 앞서거나 값이 유한하지 않아도 화면이 깨지지 않는다. 막대 색은 완료와 대기, 멈춤이 회색, 실행 중이 ink, 사람을 기다리면 주황, 실패가 빨강이다. 상태는 글로도 읽힌다.

### Lanes · `lanes` · A(개념)
Who worked when

`{ lanes: { id: string; title: string; spans: Span[]; level?: number; state?: StepState; note?: string }[]; now?: number }`. 모든 줄이 같은 시간축을 쓴다. 축의 양 끝에 "0s"와 전체 시간을 적는다. 막대의 최소 폭은 2px이고 오른쪽 끝에서도 밖으로 나가지 않는다. 한 줄 안에서 겹치는 막대는 줄을 나눠 모두 보인다. 같은 내용을 화면 읽기 프로그램은 표(누가, 무엇을, 상태, 시작, 걸린 시간)로 읽는다. 막대에는 Tab이 멈추지 않는다. 폭이 좁으면 이름이 막대 위로 간다. 단, 깊이, 상태, 메모 중 하나라도 주면 좁을 때도 한 줄에 정렬한다. 깊이는 0부터 세고 들여쓰기는 두 단계까지다. 표에는 자르지 않은 깊이를 1부터 세어 적는다("Level 2").

### Waterfall · `waterfall` · A
Where the time went

`{ spans: Span[]; now?: number; value?: string; defaultValue?: string; onValueChange?: (id: string) => void | Promise<void> }`. 이름, 막대, 걸린 시간의 세 칸이다. 비용이 하나라도 있으면 비용 칸이 붙고 모르는 값은 비운다. 제목과 시간은 막대 안에 넣지 않는다.

- 중첩과 글쇠는 `registry/lib/tree.ts`를 쓴다. 처음에는 모두 펼친다.
- "Slowest"는 **자기 시간**이 가장 긴 단계에 글로 붙인다. 자기 시간은 걸린 시간에서 하위 단계들이 차지한 시간의 합집합을 뺀 것이다. 그냥 걸린 시간으로 고르면 늘 맨 위 단계가 뽑힌다. 단계가 하나뿐이거나 모두 0이면 붙이지 않는다. 같으면 먼저 시작한 것 하나다. 접힌 부모 안에 있으면 보이는 가장 가까운 부모에 "Slowest inside"라고 붙인다.
- 단계 1,000개에서 글쇠를 누르고 있어도 밀리지 않는다. 시험에 잰 값과 조건을 남긴다.

### Usage · `usage` · A
Tokens and cost against a budget

`{ cost?: number; budget?: number; usage?: TokenUsage; format?: (cost: number) => string }`. "$1.84"와 "of $5.00", 8px 막대. 기본 표기는 `formatCost`다.

- 예산이 없으면 막대도 없다. 비용을 모르면 "Cost unknown"이고 막대는 없다. 0은 모르는 값이 아니다.
- 예산을 넘으면 막대가 다 차고 "Over budget"과 넘은 금액을 적는다. 주황과 빨강을 쓰지 않는다. 예산이 0이어도 깨지지 않는다. 비용이 예산보다 적은데 반올림으로 같아 보이면 안 된다.
- 토큰은 "112k in"과 "4.1k out". `cached`는 입력의 일부이고 `reasoning`은 출력의 일부라서 합계에 더하지 않고 "80k cached"처럼 딸린 값으로 적는다.

## 결과

### Artifact · `artifact` · E
A document beside the chat

`{ title: string; versions?: { id: string; label: string }[]; version?: string; onVersionChange?: (id: string) => void; children: Element | ((version: string | undefined) => Element); actions?: Element; onClose?: () => void }`. `versions`는 오래된 것부터다. 화면 옆에 놓는 영역이고 대화상자가 아니다.

- 처음에는 가장 새 판을 연다. **새 판이 와도 보던 판을 유지하고** "New version" 버튼으로만 알린다. 누르면 가장 새 판으로 간다. 보던 판이 목록에서 사라지면 가장 새 판을 보이고 그렇게 말한다.
- 같은 판의 내용이 갱신되면 바로 보인다. 읽던 위치는 그대로다.
- 판이 둘 이상일 때만 고르는 칸이 나온다. 지난 판을 볼 때는 지난 판이라고 적는다.
- `onClose`가 있을 때만 Close 버튼이 있다. Escape로 닫지 않는다. 안쪽 글을 고치던 중일 수 있다.

### Web Preview · `web-preview` · E
The page it just built, running

`{ url: string; title?: string; sandbox?: string; onNavigate?: (url: string) => void | Promise<void>; onReload?: () => void; onClose?: () => void }`. 주소 줄과 `iframe`. `onNavigate`가 있으면 주소를 고쳐 Enter로 보내고, 없으면 글로만 보인다. 부모가 `url`을 바꿔야 이동한다.

- `iframe`의 기본 `sandbox`는 `allow-scripts allow-forms`다. `allow-same-origin`은 기본으로 주지 않는다. `referrerpolicy="no-referrer"`를 준다.
- 앱과 같은 출처의 페이지에 `allow-scripts`와 `allow-same-origin`을 함께 주면 격리가 풀린다. 이때는 **페이지를 열지 않고** 다른 출처에서 내보내라고 말한다. 서버는 출처를 모르므로 이 조합은 브라우저에서 확인한 뒤에 연다. 다른 출처로 시작해 앱 출처로 넘어오는 경우는 막지 못한다고 문서에 적는다.
- `http`와 `https`만 연다. 그 밖의 주소와 잘못된 주소는 이유를 글로 보이고 `iframe`을 만들지 않는다. 주소에 사용자 이름과 비밀번호가 있으면 열지 않는다.
- 다시 불러오기는 `iframe`을 새로 만든다. 다른 출처의 문서에는 `reload()`를 부를 수 없다.
- 안에서 일어난 이동과 오류는 알 수 없다. `load`는 오류 페이지에서도 오므로 "Loaded"나 "Failed"라고 단정하지 않는다. 주소 줄은 부모가 준 주소라고 문서에 적는다.
- "Open in new tab" 링크를 둔다. `rel="noopener noreferrer"`다.

---

# 블록 4개

`registry/blocks/`. 컴포넌트를 조립한 한 화면이다. 데이터는 `data.ts`의 예시로 두고 prop으로 바꿀 수 있게 한다. 창이 아니라 **자기 폭**에 맞춰 바뀐다(container query 980, 860, 680, 560px). 모양은 목업의 Blocks 화면이 기준이다.

| 블록 | 설명 | 쓰는 컴포넌트 | 언제 |
|---|---|---|---|
| **Workspace** `workspace` | One agent, its plan and its changes. | agent-inbox, message-scroller, message, stream-text, reasoning, tool, subagent, approval, prompt-input, plan, file-tree, diff, context-meter | P2 뒤 |
| **Approval inbox** `approval-inbox` | Every open request, with the reason beside it. | agent-inbox, approval, diff, trace | P2 뒤 |
| **Mission control** `mission-control` | Several agents on one task, and what needs you. | lanes, approval, question | P3 뒤 |
| **Run inspector** `run-inspector` | Where a finished run spent its time and money. | waterfall, usage, context-meter | P3 뒤 |

좁은 폭에서 가장 먼저 남는 것은 사람이 답할 것이다. Workspace는 대화와 승인을, Mission control은 "Needs you"를 위로 올린다.

### Workspace와 Approval inbox

두 블록은 `value`로 선택한 항목을 받고 `onAction(action): void | Promise<void>` 하나로 동작을 알린다. 선택을 바꾸거나 결과를 데이터에 반영하는 일은 부모가 맡는다. 목록을 생략하면 예시가 나오고 빈 배열이면 빈 화면 안내가 나온다. 높이를 정하면 각 영역이 따로 스크롤된다. 980px 이하에서 목록은 가로로 놓이고 680px 이하에서 보조 영역은 아래로 간다. 860px과 560px에서는 안쪽 여백이 줄어든다.

- Workspace는 실행 id별로 대화와 입력창을 새로 만든다. 같은 실행에서 파일 선택과 스트리밍은 초안을 유지한다. `runs`의 각 항목은 메시지와 계획, 파일, 선택한 경로, 선택적 문맥 사용량을 갖는다. 메시지의 승인은 요청 id로 답한다.
- Approval inbox의 `requests`는 실행별이 아니라 요청별 한 행이다. 요청 id는 목록 전체에서 고유해야 한다. 같은 실행의 여러 요청을 구분하도록 선택과 응답에 요청 id와 실행 id를 모두 보낸다. 부모는 답한 항목을 지우지 않고 `answer`와 `state`를 갱신해 다음 선택까지 결과와 포커스를 유지한다.

### Mission control과 Run inspector

두 블록도 `onAction` 하나로 알리고, 예시와 빈 목록 규칙은 위와 같다. 두 칸(본문, 360px)이고 860px 이하에서 한 칸이 된다.

- **Mission control**은 실행 하나와 그 아래 에이전트를 본다. 왼쪽에 제목, 전체 시간과 비용, Stop all, Lanes, 최근 일("Latest")이 있다. Agent Tree를 따로 두면 같은 이름이 두 번 나오므로 Lanes 한 줄에 상태 아이콘, 들여쓴 이름, 막대, 비용을 함께 놓는다. 이를 위해 Lanes의 줄에 `level?: number`, `state?: StepState`, `note?: string`을 더한다. 셋 다 표에도 나온다. 오른쪽 "Needs you"에는 답을 기다리는 승인과 질문을 모두 놓고 수를 적는다. 한 칸이 되면 "Needs you"가 맨 위로 온다. 한 칸에서 읽는 순서와 Tab 순서를 지키려고 DOM에는 "Needs you"를 먼저 한 번만 둔다. 두 칸에서는 CSS로 오른쪽에 배치해 답할 일부터 Tab으로 방문한다. Stop all은 되돌릴 수 없으니 같은 자리에서 한 번 더 확인한다. 실행 중인 것이 없으면 버튼이 없다.
- **Run inspector**는 끝난 실행 하나를 본다. 위에 시간, 비용, 오류 수, 그 아래 Waterfall. 고른 단계의 이름, 시간, 비용, 토큰과 오류가 오른쪽에 나온다. 처음에는 가장 오래 걸린 단계를 고른다. "Rerun from here"는 `onAction`으로만 알린다. 합계는 데이터에서 센다. 실패한 단계 수를 오류 수로 쓴다. 단계의 error는 상태와 상관없이 상세 화면에서 글로 보여 준다.

두 블록 모두 각 노드의 자체 비용을 한 번씩 더한다. 일부만 알 때는 부분 합계임을 밝히고 모두 모르면 "Cost unknown"으로 적는다. Mission control의 부모는 답한 요청의 상태와 답을 갱신한 뒤 배열에 남겨 결과와 포커스를 유지한다.
