# Sourced human supporters

The stadium's repeated coloured boxes are replaced, once verified imagery is ready, by 3,600 human supporters across all four sides. Four licensed Microsoft Rocketbox avatars supply two actual rig poses (standing and cheering), each rendered from four directions. The runtime selects the appropriate view as the camera moves, including seat/player viewpoints. This is a directional-image crowd technique, not 3,600 independently skinned bodies or a record of real attendance.

## Sources and derivation

Microsoft explicitly releases the avatar library under MIT. Pinned source: `microsoft/Microsoft-Rocketbox@0943055db6ec570bcef9f2c8b41c9e5467c808f9`. Source avatars are Male_Adult_01, Male_Adult_02, Female_Adult_01 and Female_Adult_02. Each uses its exported FBX and original body/head/opacity colour textures. All sixteen downloads were checked against their exact Git blob SHA-1 and separately recorded with SHA-256. The originals total 157,441,120 bytes and are not bundled in the application.

`scripts/build-supporter-atlas.py` imports those actual rigs, resolves the source textures, normalizes crowd-asset size, poses the arms using anatomical child-joint directions, and renders 32 transparent directional images. The final 2048 × 2048 PNG is 1,258,386 bytes. The published manifest preserves original source paths/hashes, pinned source commit, pose/view layout and the derived atlas hash. Source framing and both poses were inspected. Initial trial framing/arm-direction mistakes were corrected before generating the distributed atlas. Temporary individual frames are removed after successful assembly.

The MIT notice and adaptation explanation are published in `/licenses/rocketbox-supporters.txt`, linked in the native pause menu and included in third-party notices. These avatars are stadium supporters. They are not substituted for actual football-player likenesses.

## Runtime behavior

- One instanced draw renders the crowd, using 7,200 triangles instead of the former 32,400 box triangles. Four views prevent the same front image being shown from every camera direction.
- Directional images use alpha cutouts and shared texture memory. Source imagery is checked for byte count, SHA-256 and decoded dimensions before replacing the old crowd.
- Standing supporters have small breathing motion. An actual native-physics goal triggers a timed cheering pose and motion; replay or a fabricated match result is not used to trigger it.
- Animation stops when paused. Asset readiness invalidates the paused-frame cache once. Missing or corrupt assets retain the existing scene; failed imagery is never presented as verified.
- Disposal aborts requests and releases image, texture, material and geometry resources.

The atlas contains a limited set of human templates and baked poses. Close-range fully articulated crowd/hardware acceptance and authentic athlete, kit and stadium coverage remain open. This update does not complete the overall reference-quality goal.

## Local acceptance

All 267 domain tests and four focused Chromium browser checks passed. Desktop and phone screenshots were captured; desktop stadium output was visually inspected. Browser checks cover verified rendering, pause behavior, corrupt-image fallback and a goal scored by actual native physics. Production build and formatting passed. Canonical live desktop/phone checks now require the verified supporter renderer; Actions and live acceptance must pass before reporting deployment.
