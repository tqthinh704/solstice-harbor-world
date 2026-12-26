# solstice-harbor-world

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/tqthinh704/solstice-harbor-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/tqthinh704/solstice-harbor-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

## Solstice Harbor

Explore six coastal landmarks on foot or in an amphibious rover. Collect solar cores and light the relays at Lighthouse Cape, Windmill Ridge, and Sky Observatory. Follow the gold GPS chevrons to your current objective or place a waypoint on the world map.

Run `node --experimental-strip-types serve.ts` with Node.js 22.18+ and open [localhost:8080](http://localhost:8080). The game uses Canvas 2D, native ES modules, and procedural Web Audio with no build or external services.

| Control | Action |
| --- | --- |
| WASD or arrow keys | Walk or steer the rover |
| Shift | Sprint or boost |
| E | Board or exit the rover, or install a core at a relay |
| M | Open or close the world map |
| R | Recall the rover to the nearest dry road |
| Mouse | Aim on foot, left-click to set a map waypoint, right-click to clear it |

The four deterministic camera setups are available with `?shot=cover&seed=42`, `?shot=vehicle&seed=42`, `?shot=worldmap&seed=42`, and `?shot=landmark&seed=42`. Press a key or click to resume play from the preview.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
