# Hot Mission

A Swiss air policing radar game. You are the duty officer in the Swiss Air Force operations centre: watch the traffic over Switzerland, spot the track that stops behaving, and decide what to do — from a call on 121.5 to scrambling fighters.

Play it at https://sir-cosmo.github.io/hot-mission/ — new players can press **Tutorial** on the start screen for three guided cases (about five minutes).

Every incident and every enemy in the game is fictional.

## Story mode

Fifteen days in a world that slowly turns dangerous. You start with one pair of old Mirage IIIS on office-hours alert and no ground air defence. Earn Bern's trust and ask parliament for credits: more pairs (Mirage, F/A-18, F-35), longer and faster alerts, and air defence (Stinger, IRIS-T SLM, Patriot). A weak air force invites trouble sooner. Progress is saved in your browser after every case.

## Working on the game

The game is a single HTML file, `index.html`, so it can be played offline or shared as one download. It is **built** from the sources in `src/`; never edit `index.html` by hand.

```
src/
  index.html        the page; <!-- @include … --> lines pull in the files below
  css/              styles, one file per part of the screen
  js/core/          helpers, game state, sound, the radio log, the main loop, start-up
  js/world/         map, airlines, traffic, normal radio, the simulation, weather
  js/incidents/     incidents and everything you can do about them, scoring and debriefs
  js/ui/            radar drawing, side panel, phone call, QRA camera, input, setup screen
  js/modes/         tutorial, story mode, parliament
  js/dev/           test hooks (only in the test build)
build.mjs           joins src/ into index.html
tests/              lint, smoke test and the replay comparison
```

The JavaScript files are pieces of one script and share their names, in the order `src/index.html` lists them.

```sh
npm install           # once: ESLint, Prettier, Playwright
npm run build         # src/ → index.html
npm test              # a bot plays every mode in Chrome; fails on any page error
npm run lint          # ESLint over the whole game script
npm run format        # Prettier
npm run compare       # does the game still play exactly like main? (for refactors)
```

`npm run compare` replays the same shifts (free play, brink of war, story mode with parliament, the tutorial) on `main` and on your sources, with the same random numbers and a virtual clock, and prints the first difference. For a change that is meant to alter the game, a difference is expected.

### Branches

- **`main`** is what players get at https://sir-cosmo.github.io/hot-mission/.
- **`development`** is where new work lands first. Its preview is at https://sir-cosmo.github.io/hot-mission/dev/ once GitHub Pages is set to publish with GitHub Actions (see `.github/workflows/pages.yml`). The preview keeps its own saved games, apart from the real game.
- When a change has been tested on the preview, merge `development` into `main`.

Every push and pull request runs the checks in `.github/workflows/checks.yml`.
