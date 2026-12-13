# emberwatch-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wizzy-bounty/emberwatch-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wizzy-bounty/emberwatch-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberwatch — Lanterns Against the Tide.** A turn-based tactics game on a
storm pier: four lighthouse keepers hold three nights against drowned wraiths
that climb from the sea to snuff the lanterns. Lantern light is the core
resource — it raises your hit chance, weakens wraiths standing in it, and if
every lantern goes dark you lose even with crew standing. Fog banks, low-rock
cover, slick reef and high rocks that block harpoon throws all change the plan,
and every attack previews its hit chance, damage and modifiers before you
commit. A Keeper who waits beside a lantern relights it.

Units: Keeper (melee, relights), Harpooner (range 3), Oilhand (splash flask),
Gull Scout (fast, strikes from cover) — against Drifters, Spitters, Shades and
the Tide Brute, with reinforcements on later nights. Mouse or keyboard
(arrows + Enter, Tab, E to end turn).

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # writes game/, screenshots/, dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
