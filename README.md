# ADIGUNFIFA2027

An original **Hephzibah Behulah browser console** with a full-viewport landing, native 3D football Studio and four playable arcade games. Built from the owner's three supplied specifications, repaired and adapted to the current corporate identity.

**Play:** https://adigunfifa2027.hephzibahbehulah.com/

[Actual landing](docs/previews/landing.png) · [Console](docs/previews/console.png) · [3D match](docs/previews/match.png) · [Mobile match](docs/previews/mobile-match.png)

## Run

```sh
npm ci
npm run dev
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The development server uses port 3000 for browser tests. `CHROMIUM_PATH` optionally selects an existing browser. `TEST_BASE_URL` points the same browser suite at a built or live deployment. No credentials or external account backend are needed for local play.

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
