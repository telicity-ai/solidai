# 참고 코드

배포용 코드가 아니다. 설계가 실제로 동작하는지 확인하려고 만든 것이고, 각 패키지의 출발점으로 쓴다.

```bash
npm install
npm test     # 타입 검사와 시험 34개
```

| 파일 | 옮길 곳 | 확인한 것 |
|---|---|---|
| `src/core.ts` | `packages/core` | 타입, 시간과 토큰 표기, 정렬 |
| `src/ai-sdk.ts`, `src/ai-sdk-steps.ts` | `packages/ai-sdk` | 스트리밍, 전송된 메시지, 줄 세우기와 중지, 여러 승인, 상태 대응 |
| `src/tanstack.ts`, `src/tanstack-steps.ts`, `src/clone.ts` | `packages/tanstack-ai` | 스트리밍, 실제 `chat()` 서버와의 승인과 거절, 여러 승인, 하위 에이전트 복사 |
| `src/markdown.tsx` | `packages/markdown` | 끝난 블록의 DOM 유지, 나눠 그린 결과와 한 번에 그린 결과가 같음, 위험한 링크와 HTML 차단 |
| `src/pattern.tsx` | `registry/lib`, `registry/ui`, `registry/agent` | `cn`, `Icon`, `createNow`, 컴포넌트 기본형, Kobalte Collapsible |
| `test/naive.ts` | 옮기지 않는다 | **틀린 예.** 화면은 맞지만 모델에 빈 목록이 전송된다 |
| `test/approval.tsx` | 옮기지 않는다 | Kobalte Button과 조건부 class만 확인한 작은 예. 실제 명세는 `docs/components.md` |

모델 응답은 모두 가짜이고 환경은 jsdom이다. 스크롤, 크기, 서버 렌더링은 확인하지 않았다.
