# Solid 2에서 틀리기 쉬운 것

이 저장소에서 자주 만날 것만 모았다. 전체 설명은 설치된 패키지에 들어 있다. 이 문서와 다르면 그쪽이 맞다.

- `node_modules/solid-js/CHEATSHEET.md`
- `node_modules/solid-js/skills/solid-2.0/SKILL.md`: 쓰는 법
- `node_modules/solid-js/skills/reactivity-diagnostics/SKILL.md`: 개발 중 경고의 뜻
- github.com/solidjs/solid 저장소의 `documentation/solid-2.0/MIGRATION.md`

웹 검색 결과와 모델의 기억은 대부분 Solid 1이나 React다. 이름이 익숙해도 위 파일에서 확인한다.

## 이름이 바뀐 것

| Solid 1 | Solid 2 |
|---|---|
| `solid-js/web` | `@solidjs/web` |
| `solid-js/store` | `solid-js` |
| `onMount(fn)` | `onSettled(fn)`. 정리 함수를 돌려준다 |
| `createEffect(fn)` | `createEffect(compute, apply)`. 인자가 둘이다 |
| `mergeProps`, `splitProps`, `unwrap` | `merge`, `omit`, `snapshot` |
| `<Suspense>`, `<ErrorBoundary>` | `<Loading>`, `<Errored>` |
| `<Index>` | `<For keyed={false}>` |
| `<Ctx.Provider value>` | `<Ctx value>` |
| `classList={{ a: x }}` | `class={["b", { a: x }]}` |
| `use:foo={x}` | `ref={foo(x)}` |
| `tabIndex`, `readOnly` 같은 속성 | `tabindex`, `readonly`. HTML 그대로 소문자 |
| `JSX.Element` 타입 | `solid-js`의 `Element`. DOM 속성 타입은 `@solidjs/web`의 `ComponentProps<"div">` |

DOM의 `Element`와 이름이 겹치니 한 파일에서 둘 다 쓰면 `type Element as SolidElement`로 받는다.

## 읽기는 한 박자 늦다

```ts
setCount(1)
count()   // 아직 0
flush()
count()   // 1
```

쓴 값은 다음 마이크로태스크나 `flush()` 뒤에 보인다. **쓰고 바로 읽는 바깥 코드에 시그널이나 스토어를 원본으로 넘기면 안 된다.** AI SDK의 `AbstractChat`이 바로 그런 코드다. 메시지를 넣자마자 목록을 읽어 전송하므로, 스토어를 원본으로 쓰면 빈 목록이 전송된다. 화면은 정상이라 알아채기 어렵다.

바깥 코드와 연결할 때는 이렇게 한다.

1. 일반 필드를 원본으로 둔다. 바깥 코드는 이것만 읽고 쓴다.
2. 바뀔 때마다 **복사본**을 스토어에 내보낸다. 화면은 스토어만 읽는다.
3. `reconcile(copy, "id")`로 넣어 바뀐 부분만 갱신한다.

[reference/src/ai-sdk.ts](reference/src/ai-sdk.ts)가 이 모양이다. 제품 코드에서 `flush()`를 불러 증상을 덮지 않는다. `flush()`는 시험에서, 또는 갱신 직후 크기를 재야 할 때만 쓴다.

## 스토어에 준 객체는 다시 고치지 않는다

SDK는 스트리밍 중인 메시지를 제자리에서 고친다. 그 객체를 스토어에 그대로 넣으면 바뀐 것을 알 수 없다. 그래서 복사한다. 복사할 값에 함수가 있으면 `structuredClone`이 오류를 내므로 [clone.ts](reference/src/clone.ts)를 쓴다.

스토어를 고칠 때는 초안 함수만 쓴다.

```ts
setView((draft) => {
  reconcile(next, "id")(draft.messages)
})
```

## props

```tsx
function Bad({ state }: Props) {}        // 한 번 읽고 끝난다
const state = props.state                // 본문에서 읽어도 마찬가지다
function Good(props: Props) {
  const rest = omit(props, "class", "state")
  return <div data-state={props.state} {...rest} />
}
```

- 부모는 값을 넘긴다. `value={count()}`가 맞고 `value={count}`는 함수를 넘긴다.
- 기본값은 `props.state ?? "done"`이나 `merge({ state: "done" }, props)`. `merge`에서 `undefined`는 "건너뛰기"가 아니라 값이다. 기본값이 `undefined`로 덮인다.
- `rest`는 스타일과 상태를 정한 뒤에 펼친다. 뒤에 온 것이 이긴다.

## 컴포넌트 본문은 한 번만 실행된다

- 본문에서 반응 값을 읽고 `if`로 다른 JSX를 `return`하지 않는다. `<Show>`나 `<Switch>`를 쓴다.
- 본문이나 `createMemo` 안에서 시그널에 쓰지 않는다. 이벤트 핸들러나 effect의 apply에서 쓴다. 바깥 구독이 동기적으로 부르는 경우처럼 꼭 필요할 때만 `{ ownedWrite: true }`를 주고 이유를 적는다.
- 파생 값은 effect로 복사하지 않고 `createMemo`나 함수로 만든다.

## effect와 정리

```ts
createEffect(
  () => props.active,            // 추적한다
  (active) => {                  // 추적하지 않는다
    if (!active) return
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  },
)
```

effect는 값이 같아도 compute가 다시 돌면 실행된다. 값이 바뀔 때만 원하면 memo를 읽는다. 컴포넌트가 준비된 뒤 한 번만 할 일은 `onSettled`에 쓰고 정리 함수를 돌려준다. `ResizeObserver`, 구독, 연결 시작이 여기에 든다.

## 목록

- 식별자가 있는 데이터는 `<For each={steps}>`. 스토어에서 `reconcile(…, "id")`로 온 목록이라면 항목이 유지된다.
- 매번 새 객체로 오는 목록은 `keyed={(s) => s.id}`나 `keyed={false}`를 쓴다. 이때 항목은 **함수**다. `item()`으로 읽는다. 기본 `<For>`에서는 항목이 값이고 순번 `i`가 함수다. 서로 반대라 자주 틀린다.
- 뒤에만 붙는 목록(마크다운 블록, 터미널 줄)은 `keyed={false}`가 가장 싸다.

## 이벤트와 입력

- `onClick={open() ? a : b}`는 처음 한 번만 정해진다. `onClick={() => (open() ? a() : b())}`로 쓴다.
- `value`를 묶은 입력은 `onInput`에서 **항상** 시그널에 저장한다. 저장하지 않은 글은 같은 템플릿의 다른 속성이 바뀌기만 해도 지워질 수 있다. 개발 중에는 `UNCOMMITTED_INPUT_OVERWRITTEN` 경고로 알려 준다.
- 한글 조합 중 Enter는 보내기가 아니다. `event.isComposing`이면 무시한다.

## SSR

- 본문에서 `window`나 `document`를 읽지 않는다. `onSettled` 안에서 쓴다.
- 식별자는 `createUniqueId()`. `Math.random()`은 서버와 브라우저 값이 다르다.
- 연결과 타이머는 `onSettled`에서 시작한다. 서버에서는 시작되지 않는다.

## 시험

```ts
const dispose = createRoot((dispose) => {
  chat = createChat(options)
  return dispose
})
flush()
```

- owner 없이 만든 반응 코드는 경고를 내고 정리되지 않는다. `createRoot`나 `render` 안에서 만든다.
- 쓴 다음에는 `flush()`를 부르고 확인한다.
- 컴포넌트가 던진 오류는 `render()`를 감싼 `try`에서 다 잡히지 않는다. `<Errored>`로 받아 확인한다.
- 개발용 경고를 무시하지 않는다. 시험 중 `console.warn`과 `console.error`가 나오면 실패로 처리하는 설정을 WP0에서 넣는다.
