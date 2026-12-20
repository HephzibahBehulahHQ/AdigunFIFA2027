# ADIGUNFIFA2027 — active delivery goals

**State: active. The earlier stylized browser preview is not the final product or visual acceptance.**

Deliver the owner's real-world football console, with the current official HB identity, a floating cinematic opening menu over the same moving football backdrop, real clubs/countries/players and current sourced squads, domestic and international football, the full Champions League module, realistic human/kit/stadium assets, actual match gameplay, replay and WebXR/VR. The owner's latest opening direction calls for real match footage; retain the native exhibition as a fallback. Keep every accepted addition; never substitute invented data or a generic scene and declare completion.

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

| ID         | Goal                                                                                                                        | State / acceptance evidence needed                                                                                                                                                                                                                                                                    |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BRAND-01   | Exact current official HB logo from Brand-Rules; independent product repo                                                   | Asset retained; prior identity test passed; recheck every changed surface                                                                                                                                                                                                                             |
| MENU-01    | One persistent animated native football background under the opening menu and submenus                                      | Implemented increment: persistent-background and submenu browser checks passed; final full-scope acceptance remains open                                                                                                                                                                              |
| MENU-02    | Staggered descending entrance, enlarged/glowing selection, smooth submenu transitions                                       | Stagger/focus implemented and checked; reduced-motion and final art review remain open                                                                                                                                                                                                                |
| MENU-03    | Mouse, keyboard, touch and controller input                                                                                 | Prior console paths tested; new opening flow requires full retest                                                                                                                                                                                                                                     |
| MENU-04    | Subtle focus/select/back sounds, unlocked only after user interaction; real sound control                                   | Interaction unlock/mute browser checks passed; full audio direction remains open                                                                                                                                                                                                                      |
| MENU-05    | Functional continue, club/country selection, match library, training, saves and settings                                    | Opening options wired; actual unfinished-match continuation, import/export and settings are tested; remaining scenario scope stays open                                                                                                                                                               |
| UI-01      | Four-language EN/DE/YO/PCM support and persistent light/dark preferences                                                    | Prior common controls tested; all new text requires translation and review                                                                                                                                                                                                                            |
| UI-02      | Full viewport, responsive phone/landscape/laptop, reachable footer/panel controls                                           | Prior layouts tested; redesigned landing requires new bounds/hit tests                                                                                                                                                                                                                                |
| DATA-01    | Real clubs, countries, full named squads, current shirt numbers and dated provenance                                        | Real provider integration underway; no invented fallback players                                                                                                                                                                                                                                      |
| DATA-02    | England/UK, Germany, Spain, Italy, France, all Europe, Nigeria and Africa plus worldwide coverage                           | 221 provider competitions discovered; full world coverage not yet established                                                                                                                                                                                                                         |
| DATA-03    | NPFL, domestic cups, UEFA/CAF competitions, AFCON, World Cup and national teams                                             | Data endpoints verified for EPL, NPFL, AFCON and CAF; individual coverage must be measured                                                                                                                                                                                                            |
| DATA-04    | Updates, actual published fixtures/scores/tables, unavailable-data recovery                                                 | API and sourced group/league tables implemented; actual season displayed; full worldwide freshness and coverage acceptance remain open                                                                                                                                                                |
| DATA-05    | Correct factual errors in supplied rosters, qualifiers, coefficients and competition claims                                 | Audit found wrongly assigned NPFL players and partial lists; unverified samples are not authoritative                                                                                                                                                                                                 |
| HUMAN-01   | Realistic rigged human GLB/GLTF assets and player-specific likenesses                                                       | CC0 football human foundation loaded with 22 independent 65-joint rigs; individual athlete likenesses and final realism remain open                                                                                                                                                                   |
| HUMAN-02   | Authentic kits/crests, jersey names/numbers, proper animation for run/kick/tackle/dive/celebration                          | Source-backed jersey names/numbers, original kits and three locomotion clips implemented; official kits and football action animations remain open                                                                                                                                                    |
| WORLD-01   | Realistic stadium, grass, lighting, crowd, on-pitch referee and officials                                                   | Development geometry exists; photorealistic acceptance and referee logic remain open                                                                                                                                                                                                                  |
| MATCH-01   | Selected real teams/players drive actual 11v11 gameplay                                                                     | Selected source squads, home/away control, continuation and native UEFA results tested; complete realism acceptance remains open                                                                                                                                                                      |
| MATCH-02   | Passing, through balls, lob, charged/curved shot, skills, stamina, tackling, AI and goalkeeper                              | Prior simplified mechanics tested; realism/fidelity acceptance remains open                                                                                                                                                                                                                           |
| MATCH-03   | Correct goals, restarts, offside, fouls, cards, substitutions, halves and full time                                         | Offside/indirect rules, halftime/end changes, kickoff layout, ET intervals and save recovery tested; added time, body-part/interference, cards, extra-time continuity and competition-specific substitution rules remain open; standard regulation substitutions and source/history validation tested |
| MATCH-04   | Broadcast/pro cameras, HUD, radar, commentary, audio and actual recorded replay                                             | Prior subset exists; new roster/HUD integration and replay fidelity remain open                                                                                                                                                                                                                       |
| MODES-01   | Real club and international exhibitions, training and functional scenario library                                           | In progress; no invented completed scenarios                                                                                                                                                                                                                                                          |
| BOOT-01    | Real capability/storage/controller/resource boot checks and profile entry, without fake POST results                        | Open; cinematic menu entrance exists                                                                                                                                                                                                                                                                  |
| INSTALL-01 | Real asset/game downloads, measured byte progress, pause/resume/cancel and quota recovery; no synthetic installers          | Open; no fake installation is shipped                                                                                                                                                                                                                                                                 |
| PROFILE-01 | Genuine local profiles/settings, earned progression/XP/trophies and actual account state where configured                   | Local settings/history exist; complete profile/progression scope remains open                                                                                                                                                                                                                         |
| CUPS-01    | Season-correct World Cup, AFCON and domestic cup/group/knockout flows, league calendars, qualifications and earned trophies | Open; never treat the sample 16-nation list as the complete 2026 World Cup                                                                                                                                                                                                                            |
| PERF-01    | Measured performance, actual render resolution/quality, cleanup and responsive draws/loading; no invented 4K/60 FPS claim   | Open for representative hardware and final assets                                                                                                                                                                                                                                                     |
| UCL-01     | Validated season-specific 36 clubs, four pots of nine and sourced coefficients                                              | Open; supplied illustrative ratings/pool are not verified official season data                                                                                                                                                                                                                        |
| UCL-02     | Eight league-phase matchdays, 144 fixtures, eight unique opponents per club, four home/four away, two opponents per pot     | Core implemented and tested; actual season data and menu integration remain open                                                                                                                                                                                                                      |
| UCL-03     | Correct live league table and current UEFA tie-breaking rules                                                               | Open; complete season-specific rules need verification                                                                                                                                                                                                                                                |
| UCL-04     | Top eight direct R16, ranks 9–24 playoffs, ranks 25–36 eliminated                                                           | Open                                                                                                                                                                                                                                                                                                  |
| UCL-05     | Play own match; simulate the other fixtures with simulation results clearly distinguished from real-world published scores  | League fixture launch and native full-time progression tested; knockout gameplay integration remains open                                                                                                                                                                                             |
| UCL-06     | Seeded playoffs and R16, quarter-finals, semi-finals, two-leg aggregates, extra time and penalties                          | Seeded core and native knockout legs, extra time and physical shootout result integration tested; complete match-rule realism and final assets remain open                                                                                                                                            |
| UCL-07     | Neutral final, correct season venue, champion and earned progress achievements                                              | Open; do not assume every final is at Wembley                                                                                                                                                                                                                                                         |
| UCL-08     | Integrated hub, table, bracket, matchday results, commentary and full reload recovery via IndexedDB                         | Saved-season hub, table, bracket and IndexedDB recovery tested; new-season setup, native matches and commentary remain open                                                                                                                                                                           |
| VR-01      | Real supported WebXR session, stadium/pro-player viewpoints and usable headset controls                                     | Real session adapter, stadium/follow views and XR input implemented; unsupported/denied paths and input mapping tested. Actual headset session, comfort and performance acceptance remain open                                                                                                        |
| SAVE-01    | Validated saves, unfinished-match continuation, import/export, preferences, match history and earned trophies               | Match continuation tested; UCL IndexedDB recovery/concurrency tested, hub integration remains open                                                                                                                                                                                                    |
| ONLINE-01  | Genuine backend/data service; real accounts/cloud/multiplayer where required by the retained scope                          | Shared Node/edge API, native rate limiting and API-first Actions gate tested locally; Worker route publication and production upstream-data checks pass; accounts/cloud/multiplayer are not connected                                                                                                 |
| RELEASE-01 | CI, main integration, Actions deployment, exact public source/assets and live browser verification                          | Canonical release 40a089a passed 55 browser checks, 29 runtime hashes and two real live gameplay checks. Integrated updates pass 251 local domain tests; each newer main release still requires full Actions and canonical acceptance                                                                 |

## Corrections that preserve the requested real-world goal

The supplied UCL prose conflicts with itself. Current-format implementation must use **four pots of nine**, not nine pots. Away goals are not a knockout tiebreaker. Eliminated league-phase/playoff clubs do not automatically drop to the Europa League under the post-2024 format. The final venue and club coefficients are season-specific. The complete authoritative tiebreak order, draw constraints and qualifying pool must be sourced before the competition is called authentic.

The v4 visual document itself says its renderer is 2.5D sprites, and the supplied data includes false player/club assignments. Formatting that code cannot establish photorealism, official squads, live updates or VR. Each requires actual implementation and evidence. No requirement above is dropped because it needs more work, assets, data or deployment access.

## Additional owner requirements — match presentation and archive

- Event-driven voiced commentary with actual selected players and match incidents; interaction-unlocked sound and usable audio controls. English browser-speech integration and capability reporting implemented; audible output, additional languages and full broadcast presentation remain open.
- Visible supporters/audience and crowd audio responding to actual match events. Licensed Gregor Quendel stadium recordings, opt-in ambience, actual-goal cheer playback, pause/mute handling and attribution are implemented and tested locally; reference-quality visual supporters and club-specific atmosphere remain open.
- Summer/winter settings, rain and weather presentation with tested gameplay behavior. Selectable summer/rain/snow, scene precipitation/lighting, condition-specific ball drag and backward-compatible save recovery are implemented and tested locally; reference-quality presentation and representative hardware validation remain open.
- Sourced historical matches covering roughly the previous twenty years through the present; preserve published dates, teams, results and provenance. A 424-record, six-edition World Cup results archive (2006–2026) is implemented and tested locally; broader club/domestic coverage, playable historical squads and footage remain open.
- A substantial library of real football highlights using authorized source links/embeds or licensed footage; never substitute generated or unrelated clips.

- Multiple usable camera angles, slow motion, replay and actual supported VR viewpoints. Existing implementations remain subject to visual and hardware acceptance.

These additions are retained requirements, not completed features. Stock characters and invented footage do not satisfy them.

### Licensed highlights checkpoint

The match library now includes ten actual creator-licensed fan recordings of Samsunspor fixtures from 2022–2026, including a European fixture. Search, archive-year selection, controller-focusable year cycling, actual video playback, replay, seeking and half-speed playback are implemented. Each recording retains the creator, source page, pinned own-work/licence declaration, source hash and adapted file hashes under CC BY-SA 4.0. Files are hosted locally and load on selection; provider/recording errors have explicit retry paths. This is a specific archive, not completion of worldwide or full twenty-year footage coverage, historical squads, authentic athlete likenesses or stadium reconstructions. See `docs/verification/football-highlights.md`; full Actions release remains required.

## Owner clarification — continuous opening footage

Keep the existing opening-menu arrangement. The backdrop must show continuous visible football action across submenus, with a wide pitch and cinematic camera movement, following AdigunGTA2027's moving-world presentation rather than an empty/static-looking stadium. Removing the hidden-player/frozen-match attract-mode behavior is required. Native simulated footage does not establish licensed historical highlight coverage or authentic athlete likenesses; those requirements remain open.

### Recorded opening checkpoint

One licensed real-match recording now supplies the opening movie: Samsunspor–Bandırmaspor, 13 March 2023, a full-length 23.6-second wide-pitch penalty and celebration. Source, creator, pinned own-work declaration, CC BY-SA 4.0 adaptation terms and file hashes are published with visible credits. The existing native exhibition remains the playback-failure fallback. The menu arrangement is preserved. This addresses the owner's request for actual moving match footage; one clip does not complete the substantial historical highlight library or authentic rendered player/stadium requirements. See `docs/verification/recorded-opening.md`; this change still requires its own Actions release.

## Kit source coverage checkpoint

A season-matched palette/pattern snapshot is implemented for 19 Premier League clubs and 48 available home/away/third colour sets, using pinned 2026–27 page revisions and 231 individually licensed PNG snapshots. Rendering uses sourced outfield shorts/socks colours and front diagrams, with actual club crests instead of HB shirt branding. Source gaps, including Leeds' blank base-colour fields, remain explicit. This is not completion of worldwide official-kit coverage: back details, sponsors, fabric construction, goalkeeper kits and other clubs/seasons remain open. Individual athlete likenesses and reference-quality stadium geometry also remain open.

## Sourced height checkpoint

Valid provider measurements now scale each selected player's rig to the published height, with source-ID lookup on substitutions and unchanged model size when a measurement is unavailable. This is a physique improvement to the stock foundation, not authentic face/body-scan delivery; HUMAN-01 remains open.

## Domestic history coverage checkpoint

An additional 25,712 scored domestic match records are sourced from pinned CC0 OpenFootball data: England and Germany from 2010–11, Spain from 2012–13, Italy from 2013–14 and France from 2014–15. All extend into the available partial 2026–27 snapshot, whose latest result is 20 September 2026. Competition/calendar-year filters, club/season search and separate World Cup recovery are implemented. This is historical results coverage, not current live fixtures, video footage, historical playable squads, or full domestic/global coverage. Nigerian and other African archives remain open.

## Pitch material checkpoint

A reviewed ambientCG Grass005 CC0 colour/normal/roughness surface is implemented locally, with original-byte hashes, low-geometry mowing bands, weather adaptation and safe missing-asset recovery. This improves the playing surface; it does not establish a scanned real stadium, authentic supporters or final visual acceptance. WORLD-01 remains open.

## Source-backed UEFA campaign checkpoint

The 2026–27 pool now contains 36 officially identified clubs, four published pots and all 144 source fixtures with dates. A new campaign starts unplayed, preserves the actual schedule, uses current source squads and recovers via IndexedDB. The 2027 final host is verified as Estadio Metropolitano, Madrid. Table-ranking and draw-seeding coefficients are retained separately, including Como's differing source values. Club cycling, desktop/phone reload recovery, actual Napoli–Arsenal squad launch and the canonical club/roster API checks pass locally. Official input evidence and source licences are retained. Full Actions and live acceptance are required for publication; this is not completion of athlete/stadium assets, refereeing, all achievements or physical VR validation.


## Sourced supporter checkpoint

The native stadium now replaces its coloured crowd blocks with verified directional images rendered from four MIT-licensed Microsoft Rocketbox human avatars. It places 3,600 supporters on all four sides, selects among four camera directions and two rigged poses, reacts to actual goals, and pauses its motion with the match. Source and derived file hashes, source commit, MIT notice and reproducible renderer are retained. These are supporter visuals, not authentic football-player likenesses; the player-model, complete kit/stadium and overall reference-quality requirements remain open. See `docs/verification/human-supporters.md`; Actions and canonical live acceptance remain required for this release.

## European club kit coverage checkpoint

The season-scoped kit catalogue now includes six sourced Spanish, German and French clubs in addition to the existing English records: 25 clubs, 62 available colour sets and 296 licensed PNG snapshots. Domestic source provenance is preserved in Champions League matches. Blank-colour variants remain unavailable; real-player likenesses, full uniform construction, goalkeeper designs and worldwide coverage remain open. See `docs/verification/sourced-kits.md`; this update requires its own Actions/live acceptance.

## Licensed player-identification portrait checkpoint

Nine source-verified real-player photographs now identify covered players in squad selection and the controlled-player HUD. Exact provider-ID matching, original/derived hashes, pinned file-page declarations, creator/licence/date/crop credits, image integrity checks and stale-request disposal are retained. Missing portraits stay absent. This is photographic player identification, not delivery of authentic 3D heads or worldwide player likenesses. The latest 3D-head trial failed visual acceptance and is excluded. See `docs/verification/player-portraits.md`; Actions/live acceptance remains required for publication.

## Edge concurrency correction checkpoint

Production Cloudflare 1101 errors were reproduced by concurrent roster requests and by a native workerd regression. Worker requests now own their pending provider state while sharing only completed JSON cache records. Six-request concurrency, subsequent cache reuse and native rate limiting are covered by the edge gate; canonical API acceptance now also checks six concurrent actual roster responses. Client cancellation fixes are retained. Actions/live acceptance is required for this correction; all unfinished visual and gameplay goals remain open. See `docs/verification/edge-request-isolation.md`.

## In-match penalty checkpoint

Detected box fouls now award physical in-match penalties with legal setup, aim/shoot/keeper controls, normal goal/save/miss outcomes, second-touch enforcement, period-end completion and validated save recovery. AI box challenges can produce a real game incident; no score is preassigned. Penalty marks/arcs, a kick camera and compact input controls are included. Foul/card/referee realism, advanced animations and all authentic athlete/stadium assets remain open. See `docs/verification/in-match-penalties.md`; Actions/live acceptance is required for this release.

## Source-backed named venue checkpoint

Supported Bayern home matches can use the MIT source-backed Allianz Arena reconstruction, with three tiers, club lettering, estimated roof/envelope geometry, HB perimeter boards and separately licensed supporters placed at source seats. The neutral UEFA final and unsupported venues retain the development setting. Source records, licence and limits are published through the studio credits. See `docs/verification/allianz-venue.md`. This is one estimated named-venue reconstruction; authentic worldwide venue geometry, athlete likenesses and reference-quality gameplay remain open.

## Sourced national-team checkpoint

Pinned 2026 England, Nigeria, France and Germany records add nine kit variants and 43 licensed pattern snapshots; combined coverage is 29 teams, 71 variants and 339 references. Missing friendly-roster shirt numbers can be recovered only from verified completed same-year appearances for existing athlete IDs, with dated links retained in selection and saves. No players or numbers are invented. Strict year/competition matching and existing club records are preserved. See `docs/verification/national-kits.md`; Actions/live acceptance is required. Authentic athlete geometry, full goalkeeper uniforms, worldwide venues and all other unfinished goals remain open.

## Old Trafford checkpoint

Manchester United home fixtures in England’s top division and the Champions League excluding neutral finals use the estimated existing Old Trafford model. See public/licenses/old-trafford.md for the MIT source and limitations. Desktop and touch testing covered Manchester United against Arsenal, 22 player identities, movement and reload. Authentic athlete geometry and worldwide venue coverage remain open.

## Santiago Bernabéu checkpoint

Real Madrid home games in La Liga and the Champions League excluding neutral finals use the estimated renovated Bernabéu with four seating decks and the roof open. See public/licenses/bernabeu.md for the MIT source and limits. Desktop and touch testing covered Real Madrid against Barcelona, player identities, controls and reload. The classic Camp Nou model predates redevelopment and is excluded from current fixtures.

## Replay timing checkpoint

Instant replay uses recorded simulation seconds at half speed, interpolates positions and shortest-arc turns, and retains the goal-line crossing. Controlled player, score, radar and ball velocity follow the sampled frame. Shootouts use the same recorder. The buffer remains limited to 360 simulation samples and is held in memory. Long-term match video storage remains open.

## Stride cadence checkpoint

Walk and jog clips now respond to movement speed and model height. A sprint increases cadence, and gait changes retain cycle phase. Direction, pause and sprint checks cover desktop and phone models. Cadence is tuned for the existing animation loops. Individual athlete motion capture and authentic 3D likenesses remain open.

## Broadcast and turf checkpoint

The default camera tracks the ball closer to play and widens on fast passes. Portrait mode retains the full-pitch tactical view on the camera button. The existing CC0 turf gains spatial colour variation, worn goal mouths and centre-spot wear. Shirt-number indicators use outlined white text. Camera projection checks cover corners and aerial passes, with desktop and touch gameplay reviewed at the Bernabéu. Athlete likenesses remain unfinished.

## Lower uniform patterns

The renderer now uses 68 licensed shorts and 62 socks pattern references on outfield players. The artwork is cropped from source diagrams, projected over the legs and shared within a team. Missing panels retain base colours. Both shipped character meshes have coverage checks. These are approximate front designs wrapped over stock garments. Individual athlete geometry, full backs, goalkeeper equipment and worldwide coverage remain open.

## Goalkeeper kit checkpoint

Arsenal and Real Madrid now use their fifth published goalkeeper variant when the season and pinned club revision match. Ten CC0 pattern references cover shirts, sleeves, shorts and socks. The design is a game selection and the garment geometry is approximate. Other clubs retain development goalkeeper colours. See public/licenses/kit-sources.md.

## Match discipline checkpoint

The simplified outfield slide foul from behind now receives a yellow card. A second booking dismisses the offender, prevents replacement and removes them from simulation, display and control. Below seven active players the game abandons the fixture without awarding a result. The pause menu and saved game retain card history. Training, goalkeeper sanctions, straight reds, broader referee judgement and tournament suspensions remain outside this checkpoint.

## Denial of a clear scoring opportunity

An outfield sliding foul from behind outside the penalty area can now produce a straight red. The simulation considers possession, direction, distance to goal and available cover. Numerical thresholds are game heuristics. The penalty-area ball challenge retains the existing caution. Both types of dismissal survive reload and exclude the offender from control. Goalkeeper sanctions, other straight-red offences and competition suspensions remain open.

## Goalkeeper discipline and emergency cover

Keepers are eligible for the existing slide-foul cautions and denial-of-chance decisions. After a dismissal the game automatically assigns the first available defender in lineup order, then a midfielder or forward if necessary. The team plays short. Keeper control, penalty setup, uniform role and saved decisions follow the new assignment. The emergency player stays in goal for the match. Tactical selection of a reserve keeper and tournament suspensions remain open.

## Reserve goalkeeper checkpoint

During an eligible regulation stoppage after a keeper dismissal, select the active emergency goalkeeper marked GK in the substitution panel and bring on a sourced bench goalkeeper. The dismissed slot stays empty. The substitution uses normal allowances and the new keeper retains control after reload. This requires an eligible reserve and does not add extra-time substitution support.

## UEFA dismissal suspensions

Completed gameplay fixtures retain straight-red and second-yellow dismissals in the season result. A dismissed athlete is unavailable to that club for its next fixture. The roster filter runs before selecting starters and substitutes. Extra time and penalties belong to the same leg for eligibility. Import, reload and simulations of unrelated games do not consume the suspension. This is a one-match game rule, without accumulated yellow cards, extended disciplinary rulings or full player-count continuity into separately launched extra time.

### UEFA season discipline

Played fixtures retain single yellows. The third, fifth and subsequent odd bookings trigger one match out. Totals reset after the quarter-finals, with outstanding bans served in the semi-final. Extra time carries regulation bookings by player ID for immediate second-yellow dismissals. Extra time still starts with a separately selected lineup. Coverage includes season reload, eligibility, shootout exclusions and browser persistence.
