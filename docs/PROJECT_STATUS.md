# ADIGUNFIFA2027 status

The full owner objective remains active. All seven supplied specifications and the opening-menu instruction remain preserved in `source-specifications`; every retained requirement is tracked in `GOALS.md`. The final visual target and complete world-football scope have not been delivered or published.

## Implemented

- Exact current HB banner, persistent native stadium opening, staggered floating menu, keyboard/pointer/touch/controller navigation and interaction-unlocked audio.
- Read-only football provider service, source-backed competition/team/squad selection, selected player names/numbers and native home/away control. Provider catalogue counts are not a claim of complete verified worldwide coverage.
- Playable 11v11 development simulation, existing arcade games, bounded recorded replay, validated match continuation and local profile/history state.
- UEFA 36-team draw/table/knockout core, IndexedDB recovery and concurrent-write guards, campaign hub, native league and knockout-leg results, separate playable extra time and physical penalty shootouts. Actual kick logs determine shootout winners; stale or forged totals cannot overwrite progress. Simulations are labelled as game results.
- Locally bundled CC0 human football foundation: original jerseys, shorts, socks and boots; 65-joint independent rigs; idle, walk and jog clips; source-backed jersey names/numbers. Standard model: 1,511,612 bytes/15,256 triangles. Compact model: 699,796 bytes/4,875 triangles. Both share geometry/textures through independent cloned skeletons and verify SHA256 before loading. Credits and source hashes are in `public/licenses/football-characters.md`.
- Offside is judged at the teammate's kick and called on involvement through ball receipt, with mirrored attacks, level/own-half exclusions and one-kick corner/throw-in/goal-kick exemptions. Indirect restarts reject direct goals/own goals, reject a second touch by the taker, retreat opponents and require a stationary first kick; AI passes the restart. Judgements, restart flags and counts survive continuation. This uses player-centre positions and ball-touch involvement; body-part precision, interference without touching, deliberate deflection/save distinctions and complete officiating remain open.
- Regular and extra-time halves now stop for an explicit interval, alternate kickoff team and change ends. Shooting, AI, goalkeepers, offside, goals, restarts and pro-camera direction follow the active ends. Scores, identities, statistics and fatigue persist. Saved halftime intervals reopen their controls; second-half formation anchors restore correctly. Legacy late-match saves keep their recorded orientation rather than inventing a past interval. Movement follows actual screen-right/up projections for broadcast, portrait and reversed pro cameras.
- Closer player camera, conservative rig culling, actual model loading/failure status, correct size-five ball radius and basic player-body separation from visual review.

## Verification

165 domain tests pass, including generated GLB integrity, clothing parts, rig/clip data, compact geometry budget, actual asset attribution, ball dimensions and body separation. Production build passes. Desktop and phone Chromium checks load all 22 rigs and measure 1,430 bones/22 independent actor skeletons; pause freezes animation. A deliberately corrupted asset fails integrity checks and reports loading failure. The final built-runtime regression passed all four cases: desktop human/camera loading, phone human loading, corrupt-asset failure and native shootout winner persistence. Actual development captures are in `docs/previews/rigged`.

The final period/input regression passed all four cases: native regular interval/reload/keyboard resume with German labels, native extra-time interval/reload/pointer resume, touch movement/charged shot and second-half pro-camera movement. A subsequent focus regression also passed native four-language search/profile handling, halftime player selection without dismissing the interval, Space-key interval resume and the pro-camera check. Earlier built-runtime browser checks also pass: actual offside call/save/reload recovery without a repeated offence, and native UEFA full-time matchday progression.

Hosted Actions run `49943787924` passed for the preceding rig checkpoint `dd6afd2`, including the repaired storage harness and complete browser suite. Hosted Actions run `49947823181` also passed for offside checkpoint `9f88a5b`. The halftime checkpoint `c243645` passes 165 domain tests and the local browser regressions described above; its full hosted Actions suite is required before release.

## Remaining acceptance

Stock CC0 bodies are not individual athlete likenesses. Current kits use original development artwork and sourced club colours; official current kit textures remain open. Full run/kick/tackle/dive/celebration fidelity, referee assets/complete officiating rules, substitutions, stoppage/added-time clock handling and regulation-to-extra-time fatigue/lineup continuity, stadium/crowd realism, complete sourced worldwide coverage, official season pots/coefficient provenance/new-season setup, comprehensive cups/career features, actual WebXR hardware acceptance and required backend/accounts/cloud/multiplayer features remain open. No final photorealism or hardware FPS claim is made.

## Release

Work remains on `codex/adigunfifa2027-console` in draft PR #1. Main is not merged. Pages settings were rechecked and now report `build_type: workflow`; the earlier source-setting block is cleared. The read-only Node data service also needs a production deployment/routing target; static Pages cannot serve it. The canonical domain has not been verified with this product checkpoint. Publication must use the pinned Actions pipeline and exact-source/public-runtime verification after these dependencies and the remaining acceptance criteria are resolved.
