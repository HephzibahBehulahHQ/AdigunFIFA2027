# Historical World Cup result records

The archive contains 424 completed matches: 64 per edition in 2006, 2010, 2014, 2018 and 2022, and 104 in 2026. Data is from OpenFootball's CC0 community dataset, pinned to commit `80111f3af1dc58cadda66ac90f139cd440ad1dd4`. Each raw input file has its URL and SHA256 retained in the bundled JSON. The full data licence is included in `public/licenses/worldcup-data.txt`.

`scripts/import-football-history.py` rebuilds from that pinned source; `--source-dir` accepts cached `2006.json` through `2026.json` files for an offline rebuild. Missing scores are never inferred. Invalid dates, duplicate matches and malformed extra-time/penalty scores fail validation. Normal time, extra time and shootouts remain separate. The published 2026 final result was cross-checked against ESPN's `fifa.world/scoreboard?dates=20260719` response: Spain 1, Argentina 0.

Desktop and phone browser checks passed for opening the archive from Match library, selecting a year, searching countries, showing the Argentina/France 2022 final as 3–3 after extra time with a 4–2 shootout, source attribution, empty search and viewport fit. Four unit checks cover source completeness, result semantics, filtering and corrupted input.

This feature contains match records, not footage, restored historical starting lineups, athlete likenesses or playable historical match re-creations. Those requirements remain open. Updated source seasons are not inferred from contemporary squads.
