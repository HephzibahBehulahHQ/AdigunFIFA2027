# ADIGUNFIFA2027 — active delivery goals

**State: active. The earlier stylized browser preview is not the final product or visual acceptance.**

Deliver the owner's real-world football console, with the current official HB identity, a floating cinematic opening menu over the same moving native football scene, real clubs/countries/players and current sourced squads, domestic and international football, the full Champions League module, realistic human/kit/stadium assets, actual match gameplay, replay and WebXR/VR. Keep every accepted addition; never substitute invented data or a generic scene and declare completion.

## Retained source documents

1. `source-specifications/console.md` — original console code.
2. `source-specifications/football.md` — original football engine and expansion.
3. `source-specifications/upgrade.md` — console upgrade.
4. `source-specifications/real-world-v4.md` — real-world football v4 code.
5. `source-specifications/world-database-vr-upgrade.md` — world data, articulated humans, referee and WebXR.
6. `source-specifications/visual-output-v4.md` — expected output and acceptance.
7. `source-specifications/uefa-full-requirements.md` — comprehensive UCL code, integration and acceptance.
8. Owner's latest opening-menu instruction and attached photorealistic match reference in this thread. The screenshot is a visual target, not an actual capture of the current application.

Original uploaded documents remain unchanged. Extracted/formatted source is maintained separately. Conflicting or factually wrong sample data must be corrected against the owner's real-world requirement, not silently published as authentic.

## Requirement register

| ID         | Goal                                                                                                                       | State / acceptance evidence needed                                                                    |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| BRAND-01   | Exact current official HB logo from Brand-Rules; independent product repo                                                  | Asset retained; prior identity test passed; recheck every changed surface                             |
| MENU-01    | One persistent animated native football background under the opening menu and submenus                                     | Implemented increment: persistent-background and submenu browser checks passed; final full-scope acceptance remains open                                   |
| MENU-02    | Staggered descending entrance, enlarged/glowing selection, smooth submenu transitions                                      | Stagger/focus implemented and checked; reduced-motion and final art review remain open                                            |
| MENU-03    | Mouse, keyboard, touch and controller input                                                                                | Prior console paths tested; new opening flow requires full retest                                     |
| MENU-04    | Subtle focus/select/back sounds, unlocked only after user interaction; real sound control                                  | Interaction unlock/mute browser checks passed; full audio direction remains open                                                            |
| MENU-05    | Functional continue, club/country selection, match library, training, saves and settings                                   | Opening options wired; actual unfinished-match continuation, import/export and settings are tested; remaining scenario scope stays open                                           |
| UI-01      | Four-language EN/DE/YO/PCM support and persistent light/dark preferences                                                   | Prior common controls tested; all new text requires translation and review                            |
| UI-02      | Full viewport, responsive phone/landscape/laptop, reachable footer/panel controls                                          | Prior layouts tested; redesigned landing requires new bounds/hit tests                                |
| DATA-01    | Real clubs, countries, full named squads, current shirt numbers and dated provenance                                       | Real provider integration underway; no invented fallback players                                      |
| DATA-02    | England/UK, Germany, Spain, Italy, France, all Europe, Nigeria and Africa plus worldwide coverage                          | 221 provider competitions discovered; full world coverage not yet established                         |
| DATA-03    | NPFL, domestic cups, UEFA/CAF competitions, AFCON, World Cup and national teams                                            | Data endpoints verified for EPL, NPFL, AFCON and CAF; individual coverage must be measured            |
| DATA-04    | Updates, actual published fixtures/scores/tables, unavailable-data recovery                                                | API implemented in progress; source freshness and browser checks required                             |
| DATA-05    | Correct factual errors in supplied rosters, qualifiers, coefficients and competition claims                                | Audit found wrongly assigned NPFL players and partial lists; unverified samples are not authoritative |
| HUMAN-01   | Realistic rigged human GLB/GLTF assets and player-specific likenesses                                                      | Open: no player/stadium GLB/GLTF art files were included in the text uploads                          |
| HUMAN-02   | Authentic kits/crests, jersey names/numbers, proper animation for run/kick/tackle/dive/celebration                         | Named squads/numbers wired in progress; authentic assets/animations remain open                       |
| WORLD-01   | Realistic stadium, grass, lighting, crowd, on-pitch referee and officials                                                  | Development geometry exists; photorealistic acceptance and referee logic remain open                  |
| MATCH-01   | Selected real teams/players drive actual 11v11 gameplay                                                                    | Integration in progress; end-to-end source-to-pitch verification required                             |
| MATCH-02   | Passing, through balls, lob, charged/curved shot, skills, stamina, tackling, AI and goalkeeper                             | Prior simplified mechanics tested; realism/fidelity acceptance remains open                           |
| MATCH-03   | Correct goals, restarts, offside, fouls, cards, substitutions, halves and full time                                        | Simplified subset exists; full rules remain open                                                      |
| MATCH-04   | Broadcast/pro cameras, HUD, radar, commentary, audio and actual recorded replay                                            | Prior subset exists; new roster/HUD integration and replay fidelity remain open                       |
| MODES-01   | Real club and international exhibitions, training and functional scenario library                                          | In progress; no invented completed scenarios                                                          |
| UCL-01     | Validated season-specific 36 clubs, four pots of nine and sourced coefficients                                             | Open; supplied illustrative ratings/pool are not verified official season data                        |
| UCL-02     | Eight league-phase matchdays, 144 fixtures, eight unique opponents per club, four home/four away, two opponents per pot    | Open; draw invariants and association constraints need tests                                          |
| UCL-03     | Correct live league table and current UEFA tie-breaking rules                                                              | Open; complete season-specific rules need verification                                                |
| UCL-04     | Top eight direct R16, ranks 9–24 playoffs, ranks 25–36 eliminated                                                          | Open                                                                                                  |
| UCL-05     | Play own match; simulate the other fixtures with simulation results clearly distinguished from real-world published scores | Open; never label simulated scores as live real matches                                               |
| UCL-06     | Seeded playoffs and R16, quarter-finals, semi-finals, two-leg aggregates, extra time and penalties                         | Open; no away-goals rule                                                                              |
| UCL-07     | Neutral final, correct season venue, champion and earned progress achievements                                             | Open; do not assume every final is at Wembley                                                         |
| UCL-08     | Integrated hub, table, bracket, matchday results, commentary and full reload recovery via IndexedDB                        | Open                                                                                                  |
| VR-01      | Real supported WebXR session, stadium/pro-player viewpoints and usable headset controls                                    | Open; hardware verification required, no fake VR toggle                                               |
| SAVE-01    | Validated saves, unfinished-match continuation, import/export, preferences, match history and earned trophies              | Earlier local console saves tested; new match/UCL persistence is open                                 |
| ONLINE-01  | Genuine backend/data service; real accounts/cloud/multiplayer where required by the retained scope                         | Read-only football API in progress; accounts/cloud/multiplayer are not connected                      |
| RELEASE-01 | CI, main integration, Actions deployment, exact public source/assets and live browser verification                         | Earlier candidate passed 29 domain/18 browser checks; revised scope is not yet accepted or published  |

## Corrections that preserve the requested real-world goal

The supplied UCL prose conflicts with itself. Current-format implementation must use **four pots of nine**, not nine pots. Away goals are not a knockout tiebreaker. Eliminated league-phase/playoff clubs do not automatically drop to the Europa League under the post-2024 format. The final venue and club coefficients are season-specific. The complete authoritative tiebreak order, draw constraints and qualifying pool must be sourced before the competition is called authentic.

The v4 visual document itself says its renderer is 2.5D sprites, and the supplied data includes false player/club assignments. Formatting that code cannot establish photorealism, official squads, live updates or VR. Each requires actual implementation and evidence. No requirement above is dropped because it needs more work, assets, data or deployment access.
