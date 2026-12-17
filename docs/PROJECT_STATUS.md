# ADIGUNFIFA2027 — active real-world revision

The owner rejected the earlier stylized fictional-team preview as the final target. PR #1 is draft again. The active full scope is [GOALS.md](GOALS.md); all seven supplied specifications plus the opening-menu instruction are retained with hashes in `source-specifications/manifest.json`. The attached photorealistic reference is a target, not a current game capture.

## Current increment

- Floating branded opening menu over the same moving native stadium, staggered entrance, scale/glow, keyboard/mouse/touch/controller navigation and interaction-unlocked synthesized focus/selection/back sounds.
- Real competition/team/squad selection backed by a product-owned read-only data service. Verified provider responses include 221 competition identifiers, 20 Premier League teams, 20 Nigerian NPFL teams, 24 AFCON teams and 61 CAF Champions League catalogue entries. These are provider catalogue counts, not a claim that every entry is a confirmed participant for one season.
- Real selected squads/names/shirt numbers drive the 22 match entities, scoreboard and game records. Missing data is reported; the incorrect supplied NPFL roster entries are not used as fallback.
- Formation placement follows selected roles. Validated unfinished-match save/restore retains clock, score, ball, players and control state. Continue is disabled without a valid actual match. Saves/preferences controls are functional.
- Current opening, settings, sourced-squad and development-match captures are in `previews/opening/`.

## Verification

53 domain/API/state/identity tests pass. Six new browser cases pass for keyboard opening, the exact persistent iframe across submenus, actual source-to-match launch and continuation, interaction-unlocked sound/mute, and reachable controls on phone, landscape and laptop. Earlier 29-domain/18-browser receipts belong only to the superseded candidate; the revised broader suite must pass before any new release.

## Remaining acceptance

Photorealistic rigged player/stadium assets, authentic kit textures, full refereeing/animation/advanced match rules, comprehensive sourced worldwide coverage and the entire new UCL module remain open. The supplied text contains code but no human/stadium GLB/GLTF files. The current development geometry is not the final visual target. WebXR hardware acceptance and any required connected online services remain open.

The new football API is a real Node service, served with `npm run server` on port 3002; it serves the built runtime and same-origin `/api/football`. GitHub Pages alone cannot run that server. A genuine public backend/routing configuration is required for the revised live-data scope. Existing Pages settings also still rejected source changes with HTTP 403 through the GitHub connection and Actions identity; the previous owner handoff remains unresolved. No claim of main integration, live deployment or full completion is made.

## UEFA core checkpoint

The full uploaded UEFA requirements remain preserved in the source specifications and goal register. The new `src/ucl/core.js` implements a validated 36-team, 144-fixture draw, league table, seeded playoffs, knockout aggregates, extra time, penalties and season progression. Its 34 domain tests include complete season progression and rejection of stale results and corrupted tables. The complete domain suite now passes 87 tests; the production build passes.

This is a core implementation checkpoint, not a completed UEFA game mode. Official season pots/coefficient provenance, the interactive hub, IndexedDB persistence and native match integration remain open. Synthetic clubs exist only in automated test fixtures and are not presented as real clubs in the application. The existing console checkpoint passed 24 browser tests before this isolated core addition. Deployment remains unpublished.

### Season storage checkpoint

`src/ucl/store.js` now persists validated seasons in IndexedDB, with atomic revision checks against concurrent tabs, guarded deletion, validated import/export and explicit failures when storage is unavailable. Actual Chromium verification passed create/load, competing concurrent writes (exactly one succeeds), list, page reload recovery and stale-delete rejection. The Actions verification job now runs this browser storage check. The complete domain suite passes 89 tests and the production build passes. This storage module still needs the interactive UEFA hub; it does not make the complete UEFA mode or deployment finished.

### Interactive campaign hub

The opening Match library now opens the UEFA season hub over the same persistent stadium scene. It supports validated JSON import, actual IndexedDB season selection, the 36-club table, current matchday fixtures, saved knockout brackets, export and revision-guarded deletion. “Simulate other fixtures” records only the other 17 game results and leaves the selected club's match open; results are explicitly labelled game simulations. No fictional season is preloaded. Empty states disclose that official season setup and native-match integration remain unfinished. Full-time notifications now show the selected source-backed club names.

Both added hub browser tests passed: import → table → simulate the other 17 fixtures → export → page reload → recover → delete; foreign JSON import rejected without creating a saved season. The 89 domain tests, formatting and production build also passed for this checkpoint.

### Native UEFA league match bridge

The campaign hub can now load the next open player league fixture, verify both club IDs against the real Champions League catalogue and fetch actual sourced squads before launching the native match. Missing clubs or mismatched roster/competition identities fail explicitly. The match carries the exact saved season, fixture, revision and home/away identity through continuation. Native full time submits a gameplay result to the season with atomic revision protection; stale, duplicate, changed-club and invalid-score results cannot overwrite progress. Simulating the other games followed by playing the user's fixture advances the league matchday. Knockout gameplay integration and official new-season setup remain open.

Verification: 96 domain tests, formatting and the production build pass. An actual Chromium test against the built production runtime imports a saved league season, resumes a real-squad native match near full time, waits for the engine's actual finished state and verifies IndexedDB advances to matchday two. It passed. An earlier development-server run was interrupted by source hot reload; the stable built-runtime check is the accepted receipt. The browser fixture now initializes selections only in the top window, so it cannot overwrite a launched game's saved fixture identity inside its iframe.

### Knockout leg integration

The same sourced-squad launch and native full-time bridge now supports playoff, round-of-16, quarter-final and semi-final legs plus the single final. Leg order and reversed home/away identities are validated; a second leg cannot be recorded before the first. The hub can simulate only other clubs' ties and advance a round only when all its ties are resolved. It calculates bracket winners from the recorded aggregate instead of relying on an outdated cached winner field. A tied user aggregate remains unresolved with an explicit extra-time/shootout integration message; it never invents the user's winner. Playable extra time and shootouts remain open.

100 domain tests and the production build pass. Pull-request verification now cancels obsolete pull-request runs when a newer checkpoint arrives; main deployment remains serialized.

Away-leg control is now explicitly assigned to the selected saved club. Switching, player search, passing, shooting direction, possession, opposition AI and saved control identity follow that club at either venue. New regression tests cover away shooting/switching, away continuation and home-opponent attacks. The complete domain suite now passes 103 tests. Four built-runtime UEFA hub/native-progression browser checks passed before the final away-control additions; their broader Actions regression is still required.

The added actual Chromium away-team check passed: the native game starts and switches within the away squad, and player search selects the away player at the correct index.

### Playable extra-time checkpoint

A tied player aggregate now opens a separate native extra-time fixture using the final leg's actual home/away order and sourced squads. The native period lasts 60 simulation seconds (30 football minutes) and displays a 90:00–120:00 clock. Restart and continuation preserve the period identity. Native full time records only the period's actual goals, maps them back to the original aggregate club order and applies revision/duplicate/stage guards. A draw then requires penalties; no shootout winner is generated for the player.

107 domain tests, production build and formatting pass. An actual Chromium test against the built runtime imports a tied season, resumes a real-squad extra-time period near its end, reaches the native finished state and verifies IndexedDB records its actual extra-time score with gameplay provenance. The extra-time fixture currently begins as a separate period; continuous match fatigue, substitutions and the full extra-time halftime rules remain part of the open complete-match-rules goal. Playable shootouts remain open.

### Playable penalty shootout checkpoint

Tied extra time now opens a native shootout. The player aims and charges/releases the kick using existing keyboard, pointer/touch and controller actions; target buttons give explicit mouse/touch aim and height choices. When defending, the player moves the goalkeeper. Ball trajectory, post/crossbar bounds and goalkeeper collisions determine goals, saves and misses. The sequence alternates teams, detects early first-five wins, continues sudden death only after equal kick counts, and cycles all eleven eligible players including the goalkeeper before repeats. This is simplified development physics and current development geometry, not the final realistic character/goalkeeper animation target.

Validated saves retain aiming, goalkeeper state, exact kick history and mid-flight ball state. Corrupt totals, changed participants and invalid ball ownership are rejected. Native full time supplies the actual kick log to the UEFA bridge, which independently derives the completed shootout score, maps it back to the original aggregate club order and rejects stale/forged/incomplete results. Football achievements now follow the selected club when it plays away.

119 domain tests pass. An actual Chromium test against the built runtime resumes a shootout whose earlier kicks were generated by this same physics engine, accepts mouse target selection and a keyboard-fired final kick, reaches native full time and verifies IndexedDB stores the correct original club winner and all nine kicks. Production build passes. Full current Actions regression and the remaining goals are still required before release.
