# Documentation site

Run these commands from the repository root. If pnpm is not installed, use `npx -y pnpm@12.31.0` in place of `pnpm`.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm site
```

The site opens at `http://localhost:4173`. Set `SITE_URL` to the public address to use it for the registry homepage, the install settings and every link. The address can include a path, such as `https://example.github.io/solidai`. Use the same value for the build and for `pnpm test:site`. The local server only accepts connections from this computer. Build again after you change a file.

- `pnpm site:build` type-checks the SDK examples from the READMEs and the site. It then writes the HTML, Markdown, `llms.txt`, `llms-full.txt`, `sitemap.xml` and registry to `apps/www/dist/client`. A static server must serve `index.html` for folders and return `404.html` with HTTP status 404 for missing paths. Like GitHub Pages, the local server redirects a folder address without a final `/` to the one with it.
- `pnpm test:site` checks the metadata, structured data, internal links, sitemap, share image and document text in the built HTML. It then serves the site on a temporary port and checks it in Chromium. To run only the first part, use `node apps/www/seo.test.mjs`.
- Run `node apps/www/og.mjs` only to change the share image, with the same `SITE_URL` as the build. It draws the Approval and Diff from the home page into `apps/www/public/og.png`. Check and commit the image, then build again.
- `pnpm test:install:all` installs up to four items at a time and shares one package build and one temporary registry. `pnpm test:install code-block` tests one item.
- While the site is running, run `TEST_SITE=http://localhost:4173 pnpm test:install code-block` in another terminal to install from the site's JSON into an empty project. The `@solidai/*` packages come from a test Verdaccio registry that holds your working copy, not from npm.

The lists and detail pages read the `meta.json`, `doc.md` and `demo.tsx` files with the same name. Items with neither a document nor a demo, such as styles, are only in the registry. The approval example on the home page is in [home-demo.tsx](src/home-demo.tsx).
