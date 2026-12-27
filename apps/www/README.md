# 문서 사이트

저장소 루트에서 실행한다. pnpm이 없으면 각 명령의 `pnpm`을 `npx -y pnpm@12.31.0`으로 바꾼다.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm site
```

기본 주소는 `http://localhost:4173`이다. `SITE_URL`에 공개 주소를 지정하면 레지스트리 홈페이지, 설치 설정, 모든 링크에 반영된다. `https://example.github.io/solidual`처럼 경로가 있는 주소도 된다. 빌드와 `pnpm test:site`에 같은 값을 준다. 로컬 서버는 루프백에만 바인딩한다. 파일이 바뀌면 다시 빌드한다.

- `pnpm site:build`는 README의 SDK 예제와 사이트를 타입 검사하고 `apps/www/dist/client`에 HTML, Markdown, llms.txt, 레지스트리를 만든다. 정적 서버는 디렉터리의 index.html을 제공하고 없는 경로에 404.html을 HTTP 404로 반환해야 한다. 로컬 서버는 GitHub Pages처럼 끝에 `/`가 없는 폴더 주소를 `/`가 붙은 주소로 보낸다.
- `pnpm test:site`는 빌드 결과를 임시 포트로 열고 Chromium에서 검사한다.
- `pnpm test:install:all`은 패키지 빌드와 임시 레지스트리를 공유해 한 번에 최대 네 항목씩 설치한다. `pnpm test:install code-block`은 한 항목만 검사한다.
- 사이트를 띄운 동안 다른 터미널에서 `TEST_SITE=http://localhost:4173 pnpm test:install code-block`을 실행하면 사이트의 JSON을 사용해 빈 프로젝트에 설치한다. 아직 공개하지 않은 npm 패키지는 시험용 Verdaccio에서만 받는다.

목록과 상세는 같은 이름의 meta.json, doc.md, demo.tsx를 읽는다. 스타일처럼 문서와 예제가 모두 없는 항목은 레지스트리에만 싣는다. 홈의 승인 예제는 WP7c에서 [home-demo.tsx](src/home-demo.tsx)를 교체한다.
