# best-arcade-game-20261201-2000-v1

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/lively-lynx-26/best-arcade-game-20261201-2000-v1/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/lively-lynx-26/best-arcade-game-20261201-2000-v1/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Star Harvest — an original arcade harvest-shooter. Pilot a lantern-ship through a neon starfield: your ship fires on its own, so your job is position. Shoot the ember enemies, catch the star shards they burst into, build a combo up to x5, and don't get hit.

## Run it

```sh
python3 -m http.server 8000 --directory game
```

Open http://localhost:8000 in a desktop browser. Move with Arrow keys / WASD or the mouse, fire is automatic, P pauses, M mutes, Enter starts, R restarts after game over.

---

<sub>Entered on [make.fun](https://make.fun/?ref=efj00y0p&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>

## Play

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome (or run `node serve.ts` if present in your checkout):

- Move: Arrow keys / WASD, or glide the ship with the mouse.
- Fire: automatic. Pause: P. Mute: M.
- Start: click or Enter. Restart after game over: R or click.

Close kills pay a danger bonus; power-ups (Triple Shot, Shield, Star Magnet,
Slow Time) drop from kills. Five enemy kinds arrive wave by wave — Ember,
Dart, Weaver, Splitter, Hunter — and each wave needs more kills to clear.

## HUD (what the screenshots show)

- SCORE, huge, top centre. Lives as ship icons, top-left corner.
- WAVE number, big, top-right, with the wave's kill progress beneath it.
- Combo meter under the score. Game over shows the FINAL SCORE in large
  type, plus wave reached, kills, shards and best.

## Files

- `game/src/config.js` — tuning, palette, enemy and power-up definitions
- `game/src/random.js` — seeded RNG for deterministic screenshot scenes
- `game/src/audio.js` — WebAudio-synthesized sounds, no audio files
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/world.js` — simulation: ship, enemies, shards, waves, combo, score
- `game/src/render.js` — canvas drawing, HUD, title and game-over screens
- `game/src/shots.js` — staged screenshot scenes (`?shot=cover|late|end|title`)
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the kit's `buildDossier`
- `vendor/makefun-game.ts` — the kit's library, unchanged

Screenshots are real renders of the game's own code, staged with
`?shot=` scenes in `shots.json`. License: MIT.
