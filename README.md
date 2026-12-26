# Joshua Moe

Portfolio website, built with Next.js as a static export and published at
[joshuamoe.com](https://joshuamoe.com) with GitHub Pages.

## Development

Needs Node.js 22.

```sh
npm ci
npm run dev
```

## Tests

The browser tests run against the exported site in `out/`, so build it first:

```sh
npm run lint
npm run typecheck
npm run build:export
npx playwright install chromium   # first time only
npm test
```

They cover every kind of page at desktop and phone size, accessibility (WCAG
A/AA), links, redirects and image sizes. `npm test -- --project=phone` runs one
size only. To use a Chromium that is already installed, set `CHROMIUM_PATH`.

Every pull request to `main` runs these checks, a dependency audit and a
workflow lint. The `PR checks` job passes only if all of them pass. A push to
`main` runs the same checks and then publishes the build that was tested.

## Images

Files in `public/` are served exactly as committed. Resize photos and save them
as WebP before adding them: 600 px high for `media/bts`, 1024 px wide for
`projects/<slug>/thumb.webp`. The tests fail when images are too large.
