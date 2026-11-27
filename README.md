# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Johnleys1/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Johnleys1/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Gobble Dash — The Great Thanksgiving Escape: a 2D canvas turkey escape game. You are the turkey. The farmer wants you for Thanksgiving dinner. Run from the farmyard, through the barn, into the kitchen — dodge fences, hay bales, rolling barrels, hot ovens and carving knives, grab corn, hide in the bushes when the farmer closes in, and slip out the kitchen door to freedom. Keyboard and mouse, three hearts, a sprinting farmer who patrols, chases, searches and (sometimes) trips over his own farm.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and play. No build step, no network requests: game/ is plain static files.

## How it is built

- `game/index.html` + `game/src/*.js` — the game, split into files with one clear job each: config, audio (synthesized WebAudio, no sound files), input (keyboard + mouse), world (stages, hazards, pickups), farmer (patrol / chase / search / stunned AI), turkey (run, jump, hide, sprint), render (all the Thanksgiving art), main (loop, states, scoring).
- `main.ts` — the entry program (Node 22, standard library only): copies game/ and screenshots/ to the output directory and writes dossier.json with the kit's dossier library.
- `screenshots/` — real renders of the game's own code in a headless browser: the cover (a run in play), the title screen, and both end screens.

---

<sub>Entered on [make.fun](https://make.fun/?ref=2vn3gr8z&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
