# Source-backed Allianz Arena reconstruction

The supported Bayern home match now uses an MIT-licensed venue reconstruction instead of the development stand rows. The source models a continuous three-tier red bowl, club seat lettering, roof and ETFE-style envelope. This remains an estimated architectural reconstruction, not an official surveyed venue or reference-quality completion of the worldwide stadium goal.

## Provenance

Source: `hszzhua2/stadium-seat-explorer`, commit `24ef369da726b948f7b523b0eb68028408109225`. Original source file checksums and the official reference URL are retained in `/football/allianz-venue-source.json`. Full MIT copyright/permission text is distributed, along with a pause-menu source/limits link and the existing third-party notices.

The official Allianz general-information page was independently fetched and converted to clean Markdown before inspection. Its net pitch dimensions are 105 × 68 m. Historical construction seat totals on that page are not claimed as current capacity. The source's architecture references distinguish surveyed facts from estimated seating, roof surfaces and facility positions. Official images, drawings, scanned meshes and map tiles are not included.

## Adaptation and behavior

- Rotate the source's Z-axis pitch to the game's X axis; retain the existing pitch material, goals, ball physics, match rules and source-player identities.
- Build the source chair locations with two-plane seats instead of boxes. Isolated source renders reduced rendered triangles from 1,927,410 to 508,722; this is a geometry comparison, not a physical-device frame-rate claim.
- Omit source placeholder people. Place 9,000 separately licensed Rocketbox supporter images at sampled source seat locations, outside the playing field and facing inward. This is a rendering count, not actual attendance. Existing goal reactions and pause/mute behavior remain.
- Use HB blue/gold perimeter advertising and retain source club lettering as venue identification.
- Select this venue only for Bayern home matches in the supported German league or UCL, excluding the neutral UEFA final. Other clubs/competitions retain the explicitly identified development stadium.
- Rebuild from the retained club selection after save recovery. A construction error shows a development-venue status; it does not claim that a real venue loaded.
- Keep the broadcast camera below the roof and the close camera inside the playing-field limits. An initial screenshot exposed opaque roof obstruction despite passing input checks; the camera was corrected before release acceptance.

## Validation and remaining work

291 domain tests pass, including source-seat pitch clearance, unique finite supporter locations, inward facing, source club selection and neutral-final exclusion. Production build passes. Four browser checks pass: the retained German/French kit cases plus new desktop/touch native-player, control and reload checks. Corrected broadcast, close-camera and portrait screenshots were inspected; full Actions and canonical live verification are required before the update is reported live.

Authentic 3D athlete likenesses, remaining real venues, full current shirts/goalkeeper kits and the other retained goals remain incomplete. The reconstruction's estimated dimensions, approximate seat rendering and existing development character bodies do not satisfy reference-quality gameplay acceptance. Physical mobile frame rates and headset comfort/performance are not claimed by headless browser checks.

The canonical German live acceptance additionally requires the actual Bayern/Dortmund selection to construct this venue, load 9,000 licensed supporter images and retain a below-roof broadcast view, alongside its existing real roster, kit and controlled-player portrait checks. This test runs against the public deployment without API mocks; it is not claimed passed before publication.

## Canonical acceptance correction

The first release verified its exact source commit and all 83 distributed runtime hashes; four live cases passed. The German case reached the unchanged helper's 30-second model-readiness deadline while still loading. That helper also retained a fixed 3,600-supporter expectation, incompatible with this venue's explicit 9,000-instance contract.

The corrected helper takes the expected supporter count from the caller and uses the existing 90-second native model-loading budget only for this venue. Development-venue live cases retain their 30-second budget and 3,600-count checks. All 22 models, independent skeletons, actual source identities, exact uniforms, portrait identity, source venue and below-roof camera assertions remain required.

A direct, unmocked canonical German probe measured all models ready after 42.4 seconds and passed the complete case in 2.2 minutes. Its actual Bayern–Dortmund screenshot was inspected. The local Cloud browser pinned the environment's proxy CA public key; that diagnostic configuration was removed and no TLS exception enters the repository or Actions. Full corrected Actions live acceptance remains required. These timing observations do not establish physical-device frame rates or reference-quality completion.
