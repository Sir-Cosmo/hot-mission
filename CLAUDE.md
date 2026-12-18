# Hot Mission

A Swiss air policing radar game: one self-contained HTML page, published with GitHub Pages. It has real players, so `main` must stay playable.

## Rules

- Edit `src/`, then run `npm run build`. Never edit `index.html` by hand: it is generated, and `npm run check` fails when it is out of date. Commit `index.html` together with the source change.
- New work goes to the `development` branch first. Merge into `main` only when the person asks.
- The files in `src/js/` are pieces of one script, joined in the order of the `<!-- @include -->` lines in `src/index.html`. They share one scope: no imports or exports. A top-level `const` must come before any top-level code that uses it.
- Before pushing: `npm run lint`, `npm run format:check`, `npm test`.
- For a refactor or cleanup that must not change the game, `npm run compare` must print `same` for every line. It replays seeded shifts on `main` and on the sources.
- Saved games use `localStorage` keys built from `SAVE` (`src/js/core/util.js`). Changing the shape of a save needs a migration, or players lose their story progress.
- The test build (`node build.mjs --test` → `dist/test.html`) adds `window.HM` from `src/js/dev/test-hooks.js` so tests can drive the game. Add a hook there when a test needs one.
- Chrome for the tests: `/usr/bin/google-chrome`, or set `CHROME_PATH`.
