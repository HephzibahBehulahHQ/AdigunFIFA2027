# ADIGUNFIFA2027

An original **Hephzibah Behulah browser console** with a full-viewport landing, native 3D football Studio and four playable arcade games. Built against all preserved owner specifications and additions in docs/GOALS.md, using the current corporate identity. The full target remains in development.

**Deployment target:** https://adigunfifa2027.hephzibahbehulah.com/ — initial canonical publication verified through Actions; the full target remains in development.

Earlier development captures remain under `docs/previews`; they are not evidence that the final visual target has been met.

## Active owner goal

The final target is the real-world football console in [docs/GOALS.md](docs/GOALS.md), including the newly supplied full UEFA module, realistic humans/official kit assets, worldwide clubs/countries/squads and actual replay/VR. The earlier fictional-team/stylized preview is **not the accepted final product**. All additions remain tracked. Verified changes are integrated into main; full acceptance and production publication remain open.

[Current opening](docs/previews/opening/desktop.png) · [Phone](docs/previews/opening/phone.png) · [Real squad selection](docs/previews/opening/real-squads.png)

[Actual human foundation preview](docs/previews/rigged/desktop.png) · [Phone](docs/previews/rigged/phone.png)

## Open human football foundation

The native game now uses locally bundled CC0 skinned human models with original football clothing, independent skeletons and idle/walk/jog motion. Selected source-backed player names and shirt numbers are drawn on the jerseys. Desktop and compact phone variants are hash-verified before loading. See [asset sources and limitations](public/licenses/football-characters.md) and [rebuild instructions](scripts/asset-source/README.md). These stock bodies and development kits are not individual athlete likenesses or verified official current kits.

## Immersive football

Open the native match pause menu to check actual WebXR availability. On a supported HTTPS browser with a compatible headset, select Stadium seat or Player follow and Enter VR. Unsupported browsers keep entry disabled; denied requests report the actual failure and preserve flat-screen play. The implementation requests a real `immersive-vr` session with `local-floor` tracking.

XR controls: left stick moves; left trigger switches player; left squeeze sprints; right squeeze passes; right trigger charges/releases a shot; left/right primary face buttons lob/through-pass. Secondary buttons pause (left) and tackle (right), with stick/pad-click fallbacks on simpler controllers. While paused, the right secondary/fallback button exits VR; left resumes. Right stick snap-turns. Flat-screen pause throttling never throttles an active headset session. Actual headset session, controller ergonomics, comfort and frame performance still require hardware validation.

## Run

```sh
npm ci
npm run server # API + built runtime on port 3002
# In another terminal for hot reload:
npm run dev
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The development server uses port 3000 for browser tests. `CHROMIUM_PATH` optionally selects an existing browser. `TEST_BASE_URL` points the same browser suite at a built or live deployment. The real-world data service requires Node 24 and public football-provider access. Vite proxies /api/football to the local service. No account credentials are needed for the read-only public data calls. Production needs the actual server/routing; static Pages does not run Node.

## Actual game

- Original Three.js 11v11 stadium, animated procedural players, ball flight/bounce/friction, player movement/sprint/stamina, pass/through/lob/charged shot, curve, switch, tackle and skill action.
- Opposing AI and goalkeeper catches, goal detection, throw-ins/corners/goal kicks/free kicks, bounded recent-frame replay, three camera views and tactical radar.
- Three-minute matches and untimed training. Finished matches create local history; a win unlocks the football achievement.
- Four original browser arcade games: Night Run, Shift / 15, Apex Drive and Orbit Guard. Movement, failure, pause/retry and earned achievements are connected to actual gameplay.
- Keyboard, touch and standard browser Gamepad API input. Rumble is conditional on controller/browser support; **no adaptive-trigger or native PS5 claims**.
- Validated local save export/import, player preferences, achievements and measured playtime. No fabricated games, installs, download speeds, account data or trophies.
- Common navigation/preferences support English, German, Yorùbá and Nigerian Pidgin. Detailed game descriptions and original specification documents remain English, disclosed in the interface.

## Controls

Football: WASD/arrows move, Shift sprint, J pass, hold/release K shoot, L lob, I through ball, Q switch, Space tackle, F skill, E curve, R replay, C camera, Escape pause. On a controller: left stick move, × pass, □ shot, △ through, ○ tackle, L1 switch, R1 lob, R2 sprint, R3 skill, Options pause. Touch controls appear on touch devices. Arcade games show their own controls and include on-screen action buttons.

Pause the match to change language/theme, search actual home players and open the local player profile. Controller hardware was not physically available in the automated test environment; the implementation checks browser capabilities.

## Identity and references

The owner explicitly identified `HephzibahBehulahHQ/HephzibahBehulahHQ-Brand-Rules/assets/images/hephzibah-behulah-banner.jpg` as the current logo. The complete artwork is copied unchanged; tests verify its Git blob identity. The earlier neon shared SVG is not shipped. The landing composition follows AdigunGTA2027's viewport layout, native 3D background, bold product title and compact game HUD.

References are read-only design notes. The product builds independently, with all application code, assets, tests and deployment configuration here. No runtime imports or remote build gates depend on reference repositories.

## Scope and release

This is a working original browser game, **not Sony hardware, FIFA/EA software, a native PS5 binary or an AAA football engine**. There is no connected account server, cloud sync, online multiplayer, licensed player likeness, motion-captured animation, downloadable console binaries or server-side economy. Those requirements must not be inferred from the three pasted proposals. See [requirements](docs/REQUIREMENTS.md) and [release evidence](docs/PROJECT_STATUS.md).

GitHub Actions builds, tests and publishes the same reviewed artifact to the existing custom domain after a merge to main. `release.json` records the source commit and hashes of every runtime file. The runtime includes dependency notices. Source specifications are retained in [docs/source-specifications](docs/source-specifications), and are not part of the public runtime.

## Stadium audio credits

Native matches offer opt-in [Gregor Quendel stadium field recordings](public/licenses/crowd-audio.md), licensed CC BY 4.0. Ambience follows play/pause and a separate cheer responds to actual goals. English commentary uses available installed browser voices; voice availability and errors are reported. This audio work does not establish final athlete likenesses, official kits, stadium geometry or licensed match footage.
