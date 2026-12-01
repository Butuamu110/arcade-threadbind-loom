# arcade-threadbind-loom

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Butuamu110/arcade-threadbind-loom/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Butuamu110/arcade-threadbind-loom/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# THREADBIND LOOM — Weave-and-Trap Arcade

Weave loops of thread, trap the wild sprites inside them, then cinch the
loop to shards. Bigger loops trap more sprites — but sprites chew the
spool, and when the spool runs dry the loom falls silent.

**Looms:** 8, each with its own weave. **Bosses:** 3, phased — the Moth
Queen among them. **Weaves:** draft 1 of 3 between waves (15 weaves).
Watch the threat panel: the objective and the spool meter decide every run.

## How to run

Open `game/index.html` in a browser — no network, no build step.

- **Mouse** — draw loops · **Space** — cinch
- **R** — restart · **M** — mute

Deterministic seeded runs, original WebAudio synth, system fonts only.

## Hand-in

`node main.ts` copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR`
and writes `dossier.json` via the kit's `vendor/makefun-game.ts` helper.
