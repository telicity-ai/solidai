# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Solid 2로 에이전트 제품을 만드는 외부 개발자. 채팅, 도구 실행, 승인, 여러 에이전트 관리 화면을 직접 그리는 대신 소스를 받아 자기 제품에 맞게 고치려고 찾아온다.

## Product Purpose
solidai는 에이전트 화면에 필요한 Solid 2 컴포넌트를 소스로 제공한다. Solid 2에 없는 SDK 어댑터와 동작 부품은 새 npm 패키지로 만든다. 방문자가 무엇이 들어 있는지 바로 알아보고 첫 컴포넌트를 설치하면 성공이다.

## Positioning
에이전트의 일을 사람이 읽고, 끼어들고, 답할 수 있는 단위로 나눈 Solid 2 컴포넌트. 대화뿐 아니라 승인, 하위 에이전트, 실행 분석까지 같은 여섯 상태를 공유한다.

## Operating Context
shadcn CLI로 설치하고 편집기에서 소스를 고친다. Claude Code나 Codex 같은 코딩 에이전트가 문서를 읽고 대신 설치하기도 한다.

## Capabilities and Constraints
- 컴포넌트 37개(대화 9, 실행 과정 9, 사람의 개입 7, 여러 에이전트 5, 실행 분석 4, 결과물 3), 블록 4개, 기본 부품 23개, npm 패키지 5개로 계획했다. 아직 구현 전이다.
- 상태는 queued, running, waiting, done, failed, stopped.
- SDK 타입에 묶이지 않는 데이터 형식을 받는다.
- shadcn/ui와 AI Elements의 구조(Trace, Message, Item)를 따른다.
- 사이트와 컴포넌트 UI 문구는 영어로 쓴다.
- Solid 2만 지원한다. Solid 1 호환은 하지 않는다.
- 이름은 solidai다. 저장소는 `telicity-ai/solidai`, npm 이름은 `@solidai/*`, 라이선스는 MIT다. 따로 쓸 도메인은 아직 없다(`docs/decisions.md`).

## Brand Commitments
홈은 shadcn/ui와 AI Elements 계열의 익숙한 표준을 따른다. 완성도 기준은 shadcn/ui, AI Elements, Emil Kowalski의 작업이다.

## Evidence on Hand
사용자 수, 후기, 도입 사례는 없다. 만들어 쓰지 않는다. 화면 속 작업과 수치는 예시임을 밝힌다.

## Product Principles
- 말로 설명하기 전에 동작하는 컴포넌트를 보여준다.
- 사람이 답해야 할 순간이 가장 먼저 보인다.
- 한 화면에 한 가지를 말한다.
- 받은 소스는 사용자의 것이다.

## Accessibility & Inclusion
키보드만으로 모든 조작이 가능하고, 움직임 줄이기 설정을 따른다.
