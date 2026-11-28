# Gobble Dash — Thanksgiving Breakout

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01/kriptmwan/turkey-run-game-01-r3/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/kriptmwan/turkey-run-game-01-r3/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A turkey escape runner for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01). Thanksgiving is coming, the oven is hot and the carving knife is sharp — run the farmyard, the barn and the kitchen, and burst through the Freedom Gate before the farmer catches you.

## How to play

- **Space / W / ↑** — jump (a golden feather banks a double jump)
- **S / ↓** — slide under branches and high knives
- **Shift** — dash away from the farmer
- **P** — pause · **R** — restart · **M** — mute · **Enter** — start
- **Mouse** — click the buttons; click in the world to jump

The farmer chases from behind: stumble and he gains, run clean and he falls back. Get too close and he telegraphs a lunge with a **!** — dash away or he faceplants in the dust (and you gain ground). Jump the fences, hay bales and puddles; slide under high carving knives and jump the low ones; time your jump over the kitchen oven's flame jets. Corn scores, pumpkin pie heals, chili peppers give an invincible sprint. Three stages — **Farmyard → Barn → Kitchen** — each faster and meaner, ending at the Freedom Gate.

## Play locally

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's vendored library. Screenshots are deterministic renders of the game's own code (`?shot=start|play|kitchen|escaped`).
