# Licensed real-player identification portraits

Nine actual photographed players are identified by their source-provider IDs: Harry Kane, Manuel Neuer, Marquinhos, Martin Ødegaard, Ousmane Dembélé, Serge Gnabry, William Saliba, Viktor Gyökeres and Bukayo Saka. The IDs/names match the retained Arsenal/Chelsea and Bayern/PSG provider fixtures. These are identification photographs in squad selection and the controlled-player HUD. They do not replace the stock 3D player bodies or complete HUMAN-01.

## Provenance and transformation

The selected photographs were linked from the players' Wikipedia pages and checked against the corresponding Commons file pages. Own-work/crop declarations, creator credits, file-page revisions, original timestamps, original dimensions and licences are retained. The source bytes were verified against Commons' SHA-1 and independently hashed with SHA-256. A candidate Gnabry photograph without the required own-work/crop declaration was excluded; the included Rufus46 photograph is dated 9 October 2018. The other included photographs are dated 2026. Image dates remain explicit; none is represented as a current body scan or a guarantee of today's appearance/jersey.

The published manifest records each original source URL/hash, crop rectangle, crop method, derived byte count/hash and CC BY-SA 3.0/4.0 licence. Eight face locations were detected locally to place the crops; the side-facing Gnabry crop was placed by visual inspection. All nine cropped images were visually inspected together. Processing only crops and resizes original photographic pixels to 320 × 400 WebP: no synthetic or replaced faces. The nine derived images total 219,056 bytes.

`scripts/build-player-portraits.py --source-root <originals-directory>` rebuilds from the original per-ID JPEG files using the published manifest's hashes and crop rectangles. Initial generation used Pillow 13.0.0. Run formatting after regenerating the manifest. Original photographic sources are externally available at the retained URLs; failed 3D-head experiments are not shipped.

## Runtime acceptance

The catalogue requires unique provider IDs, safe local filenames, source attribution and permitted licence identifiers. Every image is checked for its byte count, SHA-256 and decoded dimensions before display. Unknown identities and failed/corrupt photos leave the name card usable without substituting a generic picture. Identity changes hide/release the previous portrait immediately; aborted/stale work cannot display a prior player's photograph. Disposal cancels outstanding image fetches and revokes blob URLs.

Source credits are linked from squad selection and the native pause menu and referenced in third-party notices. The mobile HUD reserves space beside the radar. Production live acceptance requires the photographed player ID to match the actual controlled German-match player.

A bounded follow-up 3D-head trial produced a closed mesh but still showed unacceptable jaw/neck texture seams. It was rejected. Authentic 3D athlete likenesses, worldwide player coverage, real stadium geometry, complete kits and all other open goals remain unfinished.

Local acceptance: 272 domain tests, production build and full formatting passed. All four focused Chromium checks passed (1.7 minutes): desktop/phone real-squad-to-native portrait rendering, corrupt-image rejection with usable pause controls, and delayed image requests during rapid squad changes. Desktop and phone screenshots were visually inspected; the phone name card stays clear of the radar. These tests establish photographic identity behavior, not authentic 3D head acceptance. Canonical live validation is required before reporting this release live.
