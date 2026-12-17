# ADIGUNFIFA2027 status

The full owner objective remains active. All seven supplied specifications and the opening-menu instruction remain preserved in `source-specifications`; every retained requirement is tracked in `GOALS.md`. The final visual target and complete world-football scope have not been delivered or published.

## Implemented

- Exact current HB banner, persistent native stadium opening, staggered floating menu, keyboard/pointer/touch/controller navigation and interaction-unlocked audio.
- Read-only football provider service, source-backed competition/team/squad selection, selected player names/numbers and native home/away control. Provider catalogue counts are not a claim of complete verified worldwide coverage.
- Playable 11v11 development simulation, existing arcade games, bounded recorded replay, validated match continuation and local profile/history state.
- UEFA 36-team draw/table/knockout core, IndexedDB recovery and concurrent-write guards, campaign hub, native league and knockout-leg results, separate playable extra time and physical penalty shootouts. Actual kick logs determine shootout winners; stale or forged totals cannot overwrite progress. Simulations are labelled as game results.
- Locally bundled CC0 human football foundation: original jerseys, shorts, socks and boots; 65-joint independent rigs; idle, walk and jog clips; source-backed jersey names/numbers. Standard model: 1,511,612 bytes/15,256 triangles. Compact model: 699,796 bytes/4,875 triangles. Both share geometry/textures through independent cloned skeletons and verify SHA256 before loading. Credits and source hashes are in `public/licenses/football-characters.md`.
- Closer player camera, conservative rig culling, actual model loading/failure status, correct size-five ball radius and basic player-body separation from visual review.

## Verification

125 domain tests pass, including generated GLB integrity, clothing parts, rig/clip data, compact geometry budget, actual asset attribution, ball dimensions and body separation. Production build passes. Desktop and phone Chromium checks load all 22 rigs and measure 1,430 bones/22 independent actor skeletons; pause freezes animation. A deliberately corrupted asset fails integrity checks and reports loading failure. The final built-runtime regression passed all four cases: desktop human/camera loading, phone human loading, corrupt-asset failure and native shootout winner persistence. Actual development captures are in `docs/previews/rigged`.

The previous Actions run failed in its IndexedDB test harness after the core gained a relative shootout-rules import. The harness now bundles that dependency into its test module; actual Chromium create/recover/concurrent-write/reload/delete checks pass locally. The complete current Actions browser suite must pass before release.

## Remaining acceptance

Stock CC0 bodies are not individual athlete likenesses. Current kits use original development artwork and sourced club colours; official current kit textures remain open. Full run/kick/tackle/dive/celebration fidelity, referee assets/complete officiating rules, substitutions/fatigue/halftime continuity, stadium/crowd realism, complete sourced worldwide coverage, official season pots/coefficient provenance/new-season setup, comprehensive cups/career features, actual WebXR hardware acceptance and required backend/accounts/cloud/multiplayer features remain open. No final photorealism or hardware FPS claim is made.

## Release

Work remains on `codex/adigunfifa2027-console` in draft PR #1. Main is not merged. Pages still uses its legacy publisher; switching its source to GitHub Actions returned an integration permission error. The read-only Node data service also needs a production deployment/routing target; static Pages cannot serve it. The canonical domain has not been verified with this product checkpoint. Publication must use the pinned Actions pipeline and exact-source/public-runtime verification after these dependencies and the remaining acceptance criteria are resolved.
