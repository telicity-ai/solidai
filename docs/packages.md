# npm 패키지 여섯 개

| 패키지 | 하는 일 | peer | 의존 | 참고 코드 | 난이도 |
|---|---|---|---|---|---|
| [`@solidai/core`](#solidaicore) | 공통 타입과 순수 함수 | 없음 | 없음 | `core.ts` | 낮음 |
| [`@solidai/ai-sdk`](#solidaiai-sdk) | AI SDK를 Solid 2에 연결 | `solid-js ^2.0.6`, `ai ^7.1.21` | `core` | `ai-sdk.ts`, `ai-sdk-steps.ts` | 중간 |
| [`@solidai/tanstack-ai`](#solidaitanstack-ai) | TanStack AI를 Solid 2에 연결 | `solid-js ^2.0.6`, `@tanstack/ai-client ^1.6.0` | `core` | `tanstack.ts`, `tanstack-steps.ts`, `clone.ts` | 중간 |
| [`@solidai/ag-ui`](#solidaiag-ui) | AG-UI 1.0 이벤트를 단계로 접음 | 없음 | `core` | 없음 | 중간 |
| [`@solidai/markdown`](#solidaimarkdown) | 스트리밍 마크다운을 안전하게 그림 | `solid-js`, `@solidjs/web ^2.0.6` | `marked ^18` | `markdown.tsx` | 중간 |
| [`@solidai/primitives`](#solidaiprimitives) | 메시지 스크롤과 질문지의 동작 | `solid-js`, `@solidjs/web ^2.0.6` | 없음 | 없음 | 높음 |

참고 코드는 [reference/src](reference/src)에 있고 시험을 통과했다. 그대로 옮긴 뒤 아래 "더 할 일"을 채운다. 옮길 때는 시험도 같이 옮긴다.

공개 타입에 `any`를 남기지 않는다. 시험 코드의 `any`는 괜찮다.

---

## @solidai/core

Solid도 DOM도 모르는 패키지다. 서버 코드에서도 쓸 수 있어야 한다.

### 타입

| 타입 | 쓰는 컴포넌트 |
|---|---|
| `StepState`, `StepKind`, `Step`, `StepRequest` | Trace와 그 위의 모든 것 |
| `Run`, `TokenUsage` | Agent Inbox, Run Card, Agent Tree, Recap, Usage |
| `Span` | Waterfall, Lanes |
| `ContextUsage` | Context Meter |
| `FileChange`, `DiffHunk`, `DiffLine` | Diff, File Tree |
| `TestReport`, `TestCase` | Test Results |
| `Question` | Question |
| `QueueItem`, `Checkpoint`, `LedgerEntry`, `Handoff` | 이름이 같은 컴포넌트 |
| `Source`, `Attachment`, `ModelOption` | Sources, Attachment, Model Selector |

정의 전문은 [core.ts](reference/src/core.ts). 정한 규칙:

- 시각은 epoch 밀리초 `number`. `Date`는 직렬화할 때 문자열이 되어 버린다.
- 비용은 미국 달러 `number`이고 `Run`과 `Span`의 비용에는 하위 것이 들어 있지 않다. 합계는 더해서 구한다. 다른 통화는 컴포넌트의 `format` prop으로 처리한다.
- `title`은 상태까지 말하는 문장이다. "Reading files"와 "Read 4 files"는 만드는 쪽이 정한다.
- 단계와 실행은 `id`로 구분한다. 파일 변경은 `path`, 비교 줄은 줄 번호로 구분한다.
- JSON으로 바꿀 수 있는 값만 넣는다. `input`과 `output`은 `unknown`이다.

`TestCase.state`만 `passed/failed/skipped/running`으로 따로 둔다. 시험 결과는 에이전트의 상태가 아니기 때문이다. 화면에서는 `passed`를 done 아이콘으로, `skipped`를 stopped 아이콘으로 그린다.

### 여섯 상태

| 상태 | 뜻 | 다음에 올 수 있는 상태 |
|---|---|---|
| `queued` | 아직 시작하지 않음. **승인은 받았지만 다른 승인을 기다리는 경우도 여기다** | running, stopped |
| `running` | 하는 중 | waiting, done, failed, stopped |
| `waiting` | **사람의 답을 기다림** | running, queued, stopped |
| `done` | 끝남 | 없음 |
| `failed` | 오류로 끝남 | 없음. 다시 하면 새 단계다 |
| `stopped` | 거절, 취소, 연결 끊김 | 없음 |

네트워크나 다른 에이전트를 기다리는 것은 `waiting`이 아니라 `running`이다. `waiting`은 주황으로 보이고, 주황은 사람을 부르는 색이다.

### 함수

| 함수 | 하는 일 |
|---|---|
| `isSettled(state)` | 끝난 상태인가 |
| `summarize(states)` | 접힌 부모가 보일 상태. waiting > running > failed > queued > stopped > done |
| `needsYou(run)` | 사람을 기다리는 요청의 수. 하위 때문에 기다리는 부모는 다시 세지 않는다 |
| `byAttention(a, b)` | 목록 정렬. 사람이 필요한 실행(`needsYou > 0`), running, queued, 그다음은 최근에 끝난 순 |
| `formatDuration(ms)` | `48s`, `4m 12s`, `2h 5m` |
| `formatTokens(n)` | `812`, `4.1k`, `124k` |
| `formatCost(usd)` | `$1.84`, `<$0.01`. 모르는 값(`undefined`, 음수, `NaN`)은 `undefined`. `$0.00`으로 적지 않는다 |

타입별 설명은 [패키지 소스](../packages/core/src/index.ts)에 있다.

---

## @solidai/ai-sdk

`ai`의 `AbstractChat`에 Solid 2용 상태를 붙인다. 전송, 스트리밍 해석, 도구 실행은 `ai`가 한다.

```tsx
import { createChat, toSteps } from "@solidai/ai-sdk"
import { lastAssistantMessageIsCompleteWithApprovalResponses } from "ai"

const chat = createChat({ sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses })

<For each={chat.messages}>
  {(message) => <Trace steps={toSteps(message, { status: chat.status() })} />}
</For>
```

### createChat(init?)

`init`은 `ai`의 `ChatInit`이다. 돌려주는 값:

| 이름 | 종류 | 내용 |
|---|---|---|
| `messages` | 반응 값(getter) | 스토어. **구조 분해하면 갱신이 끊긴다** |
| `status()` | 함수 | `ready`, `submitted`, `streaming`, `error` |
| `error()` | 함수 | `Error` 또는 `undefined` |
| `sendMessage`, `regenerate`, `stop`, `addToolOutput` | 함수 | `ai`와 같다 |
| `queue()`, `removeQueued(id)` | 함수 | 답이나 승인을 기다리는 메시지 |
| `respond(id, approved, reason?)` | 함수 | **`step.request.id`에** 답한다. `step.id`가 아니다. 모르는 id거나 이미 답했으면 `false` |

바뀌면 안 되는 성질:

1. **`ai`가 읽는 상태는 일반 필드다.** 스토어가 아니다. 이유는 [solid-2.md](solid-2.md#읽기는-한-박자-늦다).
2. 스토어에는 복사본을 넣고 `reconcile(…, "id")`로 합친다.
3. 컴포넌트가 사라지면 요청을 멈춘다.
4. `experimental_queue`를 켠다. 끄면 답이 오는 중에 보낸 메시지가 두 번째 요청을 만들고 `stop()`이 첫 요청을 멈추지 못한다. 상태 객체에 `experimental_queuedMessages`가 **있어야** 화면이 줄을 볼 수 있다.

승인한 뒤 실행을 이어 가려면 `init`에 `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses`를 준다. `ai`가 제공하는 함수이고, 기본값은 자동으로 보내지 않는 것이다. 우리도 기본값을 바꾸지 않되 문서의 첫 예제에 넣는다. 빠뜨리면 "Approve를 눌러도 아무 일이 없다"로 보인다.

반대로 서버가 승인된 도구의 결과(`tool-output-available`이나 `tool-output-denied`)를 돌려주지 않으면 이 조건이 계속 참이라 **요청이 끝없이 반복된다.** `ai`의 서버 함수는 결과를 보내지만 직접 만든 서버는 빠뜨리기 쉽다. README에 경고하고, 진행 없이 같은 상태로 세 번 이어지면 멈추고 오류를 내는 보호 장치를 넣는다.

### toSteps(message, options)

| `ai`의 부분 | 조건 | `StepState` |
|---|---|---|
| tool `input-streaming`, `input-available` | | running |
| tool `approval-requested` | | waiting |
| | `approval.isAutomatic` | running |
| tool `approval-responded` | 승인, 같은 메시지에 답하지 않은 승인이 남음 | **queued** |
| | 승인 | running |
| | 거절 | stopped |
| tool `output-available` | | done |
| | `preliminary` | running |
| tool `output-error` | | failed |
| tool `output-denied` | | stopped |
| reasoning | `state: "streaming"` | running |
| | 그 밖 | done |
| running으로 나온 모든 것 | 채팅이 `streaming`, `submitted`가 아님 | **stopped** |

마지막 줄이 중요하다. 연결이 끊기거나 멈춘 호출이 영원히 도는 것처럼 보이지 않게 한다. `waiting`은 스트림이 끝나도 유지된다.

자동 승인은 `request.automatic`으로 표시된다. 화면이 "You approved"라고 하면 거짓이 된다. reasoning 단계의 id는 SDK 값을 쓰지 않고 `메시지 id:순번`으로 만든다. SDK 값은 한 메시지 안에서 겹칠 수 있다.

`options.title(tool, input, state)`로 도구 이름을 문장으로 바꾼다. 없으면 도구 이름이 나온다. `options.kind(tool)`로 어떤 도구가 `terminal`이나 `subagent`인지 알려 준다. 글(`text`), 출처, 파일 부분은 단계가 아니므로 넘기지 않는다. 글은 Stream Text가 그린다.

### 확인한 범위

- `init`은 처음 한 번만 읽는다. `id`가 바뀌면 다시 만든다.
- `toSources(message)`는 URL과 문서 출처를 순서대로 돌려준다. 링크는 화면에서 `safeHref`로 확인한다.
- 초기 메시지의 서버 렌더링과 hydration을 시험했다. [측정 조건과 비용](../packages/ai-sdk/README.md)에서 최대 갱신 시간이 16ms 미만이라 전체 복사를 유지했다.
- 실제 모델 연결은 아직 시험하지 않았다.

---

## @solidai/tanstack-ai

`@tanstack/ai-client`의 `ChatClient`를 Solid 2에 붙인다. 공개 이름은 `@solidai/ai-sdk`와 최대한 같게 해서 import만 바꾸면 되게 한다.

`createChat(options)`가 돌려주는 값: `messages`, `status()`, `error()`, `queue()`, `removeQueued(id)`, `sendMessage`, `stop`, `respond(id, approved)`, `blocked()`, 원본 `client`.

- 상태는 `client.subscribeSnapshot`으로 받는다. 연결은 `onSettled`에서 `attach()`하고 정리할 때 `detach()`와 `dispose()`를 부른다.
- **`structuredClone`을 쓰지 않는다.** 하위 에이전트 부분의 `stop()` 함수에서 오류가 난다. [clone.ts](reference/src/clone.ts)를 쓴다.
- **승인은 `client.getInterrupts()`에서 id로 찾아 `resolveInterrupt(approved)`로 답한다.** `addToolApprovalResponse`는 1.0에서 없어졌다. 예전 예제를 따라 하지 않는다. 이미 닫힌 요청이면 `respond`가 `false`를 돌려준다.
- 승인이 열려 있으면 원본 `client.sendMessage`는 오류를 던진다. 어댑터의 `sendMessage`는 입력을 보관했다가 모든 답을 보내고 실행이 끝나면 순서대로 전송한다. `removeQueued(id)`로 하나씩 지우거나 `stop()`으로 모두 비운다. 보관한 메시지 하나가 실패하면 나머지는 남아 있다가 다음 `sendMessage` 때 순서대로 나간다. AI SDK의 줄과 같은 동작이다.
- 승인이 여럿이면 클라이언트는 전부 답할 때까지 답을 붙들고 있고 메시지에는 표시하지 않는다. 그래서 어댑터가 답을 기억해 복사본에 넣는다. 한 번 답한 것은 바꿀 수 없다.
- 서버는 요청의 `resume`과 `parentRunId`를 `chat()`에 넘겨야 승인 후 이어진다. 예제에 반드시 넣는다.

### toSteps의 대응

| TanStack의 부분 | 조건 | `StepState` |
|---|---|---|
| tool-call | 결과의 `outcome`이 `denied`, `cancelled` | stopped |
| | 결과나 호출이 `error` | failed |
| | `approval.approved === false` | stopped |
| | 답하지 않은 `approval-requested` | waiting |
| | 승인했지만 같은 메시지에 답하지 않은 승인이 남음 | **queued** |
| | 결과나 호출이 `complete` | done |
| | 그 밖(`awaiting-input`, `input-streaming`, `input-complete`, 승인된 `approval-responded`) | running |
| thinking | 스트리밍 중인 메시지의 마지막 부분 | running |
| | 그 밖 | done |
| subagent | `running` / `suspended` / `finished` / `error` | running / waiting / done / failed |
| running으로 나온 모든 것 | 채팅이 `streaming`, `submitted`가 아님 | stopped |

위에서부터 먼저 맞는 것을 쓴다. 도구 결과는 별도의 `tool-result` 부분으로 오므로 `toolCallId`로 짝을 짓는다. 하위 에이전트의 메시지는 `steps`로 들어간다.

### 확인한 범위

- `chat()`에서 라우터로 실행한 하위 에이전트의 승인도 상위 `getInterrupts()`에 나타난다. 같은 `respond`로 답한다.
- 승인 전송이 실패하고 요청이 `error`로 남으면 다시 답할 수 있다. 저장한 승인 대기를 다시 불러와 답하는 시험도 있다.
- `threadId`가 바뀌면 다시 만든다. [예제와 측정 조건](../packages/tanstack-ai/README.md)을 참고한다.

---

## @solidai/ag-ui

AG-UI 1.0 이벤트 흐름을 여섯 단계 상태로 접는 순수 리듀서다. 전송(SSE 해석, `RunAgentInput` 보내기)과 Solid 연결은 아직 없다.

```ts
import { createView } from "@solidai/ag-ui"

const view = createView()
for (const event of events) view.apply(event)
const { run, steps, messages } = view.snapshot()
```

- 글은 단계가 아니라 `messages`에 모은다. 도구 호출, 추론, 하위 에이전트가 단계다.
- 하위 에이전트의 단계는 `subagent:<subagentRunId>` 단계의 `steps`에 들어간다. 하위 에이전트의 글은 `messages`에 넣지 않는다.
- `MESSAGES_SNAPSHOT`은 같은 id의 메시지를 바꾸고 처음 보는 메시지를 뒤에 붙인다. 스냅샷의 도구 호출로 단계를 만들지는 않는다.
- `STATE_DELTA`는 적용하지 않는다. `state`는 `STATE_SNAPSHOT`이 올 때만 바뀐다.
- 승인은 `RUN_FINISHED`의 interrupt 결과로 온다. 단계는 `waiting`이 되고 `request.id`가 interrupt id다. `respond(id, approved, reason?)`는 다음 `RunAgentInput.resume`에 넣을 항목 하나를 돌려준다. 모르는 id, 이미 답한 interrupt, 끝난 실행이면 `undefined`다. `{approved, reason}` 형식은 이 어댑터의 약속이다.
- 답할 interrupt가 남아 있는 동안 승인한 단계는 `queued`이고, 다음 `RUN_STARTED`에서 `running`이 된다. 거절한 호출은 결과가 와도 `stopped`다.
- 성공한 `RUN_FINISHED`에 `pendingToolCallIds`가 없으면 이 실행에서 결과가 없는 호출을 모두 진행 중으로 본다.
- `RUN_ERROR`는 실행을 `failed`로, 열린 단계와 메시지를 `stopped`로 만든다. `usage`는 core의 `TokenUsage`로 더한다.
- `CUSTOM`은 그리지 않고 `onCustom(name, value)`로만 넘긴다.

---

## @solidai/markdown

글이 들어오는 동안 마크다운을 그린다. 스타일은 없다. 레지스트리의 Stream Text가 감싸서 모양을 준다.

```tsx
<Markdown text={text()} code={(props) => <CodeBlock code={props.code} lang={props.lang} />} />
```

동작 방식:

1. `marked`로 문서를 나눈다. 빈 줄로 끝난 문단까지 원문이 같으면 그 뒤부터 다시 나눈다. HTML이 나오면 그 앞까지만 재사용하고, 링크 정의가 있으면 전체를 다시 나눈다.
2. 블록과 그 안의 요소는 순번과 종류가 같으면 DOM을 유지한다. 사용자 지정 렌더러에는 반응형 props를 넘긴다. 나중에 링크 정의가 도착하면 앞에서 그 정의를 쓴 블록도 갱신된다.
3. 닫히지 않은 코드 블록은 코드로 그린다. `**bol`은 그대로 답이 끝날 수도 있어 닫는 표시가 올 때까지 원문으로 둔다. 할 일 목록은 비활성 체크박스로 그린다.
4. 재귀 호출이 48단계를 넘으면 글자로만 보인다. 5만 자 측정 조건과 결과는 [패키지 설명](../packages/markdown/README.md#parse-time)에 있다.

**보안.** 모델의 글은 믿을 수 없는 입력이다.

- `innerHTML`을 쓰지 않는다. `html` 토큰은 버린다.
- `safeHref`는 HTTP(S), mailto, 상대 주소만 허용한다. 통과하지 못하면 글자만 남긴다. `link`와 `image`에도 검사한 주소만 넘긴다.
- 이미지 주소로 대화 내용이 유출될 수 있어 기본으로 대체 글만 보인다. `image`로 직접 그리는 쪽에서 출처를 제한한다.
- 수식과 도표는 `code`로 사용자가 붙인다. 새 문법을 추가하면 공격 예시도 시험에 추가한다.

---

## @solidai/primitives

`@shadcn/react` 0.3.1(MIT)의 `message-scroller`와 `questionnaire`를 Solid 2로 옮긴다. React 코드를 줄마다 옮기지 말고 **동작을 옮긴다.** 원본은 `npm pack @shadcn/react@0.3.1`로 받아 `dist/*/index.js`(각 약 20KB)와 타입 선언을 본다. 문서는 ui.shadcn.com의 Message Scroller와 Questionnaire 페이지다. 파일 머리에 출처를, 패키지에 MIT 고지를 넣는다.

`package.json`의 `exports`를 `./message-scroller`와 `./questionnaire`로 나눈다.

### message-scroller

부분: `Provider`, `Root`, `Viewport`, `Content`, `Item`, `Button`. 함수: `useMessageScroller`, `useMessageScrollerScrollable`, `useMessageScrollerVisibility`. 세 함수 모두 객체를 읽는 accessor를 돌려준다.

| Provider prop | 기본 | 뜻 |
|---|---|---|
| `autoScroll` | `false` | 맨 아래에 있을 때 새 글을 따라간다 |
| `defaultScrollPosition` | `"end"` | `start`, `end`, `last-anchor` |
| `scrollEdgeThreshold` | `8` | 가장자리로 보는 거리(px) |
| `scrollPreviousItemPeek` | `64` | 새 질문 위로 남겨 보일 이전 항목의 높이(px) |
| `scrollMargin` | `0` | 이동할 때 두는 여백(px) |

지켜야 할 동작. 전부 브라우저 시험으로 만든다.

1. 맨 아래에 있으면 글이 늘어나는 동안 따라간다.
2. 휠, 터치, 키보드, 스크롤바 중 무엇으로든 위로 가면 **즉시** 따라가기를 멈추고, 새 글이 와도 움직이지 않는다.
3. `scrollToEnd()`나 버튼을 누르면 다시 따라간다.
4. `scrollAnchor`가 붙은 항목이 추가되면 그 항목을 위쪽에 두고, 이전 항목이 `scrollPreviousItemPeek`만큼 보인다. 답이 화면을 채우면 따라가기로 넘어간다.
5. 위에 이전 메시지를 붙여도 보던 줄이 그대로 있다(`preserveScrollOnPrepend`, 기본 켜짐).
6. `last-anchor`로 열면 마지막 질문부터 보인다. 없거나 화면에 다 들어오면 `end`로 연다.
7. 위치를 잡기 전에는 Viewport에 `data-pending-scroll`이 있어 스타일로 숨길 수 있다.
8. 움직이는 중에는 `data-autoscrolling`이 있다. 움직임 줄이기 설정이면 부드러운 이동을 하지 않는다.
9. Button은 갈 곳이 없으면 `inert`이고 Tab으로 가지 않는다.

Solid 2에서 조심할 것: 크기는 DOM이 바뀐 뒤에 재야 한다. 관찰은 `onSettled`에서 `ResizeObserver`로 시작한다. 앞에 붙은 항목의 위치 보정은 화면이 그려지기 전에 끝나야 깜빡이지 않는다. 스크롤 위치를 시그널에 매 프레임 쓰지 말고 `start`/`end` 같은 결과만 쓴다.

접근성: Viewport는 `role="region"`, `aria-label="Messages"`, `tabindex="0"`. Content는 `role="log"`, `aria-relevant="additions"`.

### questionnaire

부분: `Root`(form), `Progress`, `Item`(fieldset), `Title`(legend), `Description`, `Choices`, `Choice`, `ChoiceInput`, `ChoiceLabel`, `ChoiceShortcut`, `Input`, `Error`, `Previous`, `Skip`, `Next`, `Submit`.

- 한 번에 한 질문만 활성이다. 나머지는 숨기고 `inert`로 둔다.
- 답은 진짜 `radio`, `checkbox`, `input`이다. `new FormData(form)`으로 읽힌다.
- `shortcuts`가 `letters`나 `numbers`면 글쇠로 고른다. 글을 입력하는 중에는 동작하지 않는다.
- 다음으로 가면 새 질문으로, 검증에 실패하면 답을 고칠 수 있는 곳으로 포커스를 옮긴다.
- 상태는 `unanswered`, `answered`, `skipped`.
- 현재 질문은 `item`/`defaultItem`/`onItemChange`로 제어할 수 있다.

원본의 `render` prop 대신 Kobalte처럼 `as`를 받는다. 저장, 전송, 닫기는 하지 않는다.

### 더 할 일

원본의 기본값과 세부 동작을 표로 만들어 패키지 README에 남긴다. 다르게 한 것이 있으면 이유를 적는다.
