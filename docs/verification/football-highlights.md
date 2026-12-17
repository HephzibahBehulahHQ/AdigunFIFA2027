# Licensed historical highlights

The match library now opens a watchable archive of ten actual fan recordings from Samsunspor fixtures in 2022–2026. Original-match dates, opponents, source identity and per-recording CC BY-SA 4.0 credits are preserved. No results, scorers, historical squads or live status are invented.

## Source review

Commons search was temporarily unavailable, so candidates were discovered through the file-prefix API. Every chosen file's current pinned wikitext was checked for both an explicit own-work declaration and the creator's CC BY-SA 4.0 self-licence. Video Understanding reviewed sparse frames from all ten new candidates; one portrait/crowd-focused candidate was rejected. Nine selected recordings join the already-reviewed opening clip. Actual frames show pitch action, penalty sequences, goals and celebrations. Audio was not reviewed and is removed from the adaptations.

Nine newly encoded H.264 files are 1280 × 720; they use official Commons 1080p derivatives where available, plus one original 720p upload. Source URLs, pinned licence revisions, original author links, exact downloaded-source checksums and every distributed file's byte count/checksum are in `/football/highlights/manifest.json`. A transcode checksum is not represented as the original upload's checksum. The source/changes/licence explanation is also published in `/licenses/football-highlights.md`.

An initial 67.5-second adaptation exceeded the Pages per-file limit. The size gate rejected it; the same complete recording was re-encoded with bounded bitrate to 15.4 MB. No clip is shortened to hide the violation. Every distributed file is below 25 MiB. The existing opening recording is referenced in place, not duplicated.

## Behavior

- Catalogue and posters load on opening the archive; full videos load only when selected.
- Search accepts accented and plain keyboard spellings, with real archive-year filters. A controller-focusable year button cycles the same filter.
- Explicit controls support play/pause, replay from zero, seeking back/forward five seconds and half-speed playback. Ordinary video controls remain usable; global menu shortcuts do not intercept video-element keyboard controls.
- Opening another clip or changing filters replaces/removes the current player. Closing the submenu unmounts it. The same persistent opening background remains behind the panel.
- Each selected recording shows creator, original source, pinned declaration, adaptation notice and licence. Catalogue/recording failures show an error and retry; no unrelated replacement clip or fictional metadata is inserted.

This is a specific ten-recording collection, not complete worldwide or twenty-year footage coverage. Authentic rendered athlete likenesses, complete kit/stadium assets and other retained goals remain open. Full Actions and canonical acceptance are required for the new release.

## Local acceptance

**264 domain tests**, production build and full format check pass. **Four browser checks pass**: desktop and 390-pixel phone controls/search/credits, failed-catalogue and failed-media recovery, and actual browser decoding/advancing playback of all ten distributed videos. Every recording decodes at 1280 × 720. Desktop and phone player screenshots were inspected. An added controller year button exposed an ambiguous partial label in two test selectors; exact label matching corrects the selectors without changing product behavior or timeouts. The final four-case run passes.

The Actions live suite additionally opens this actual archive on the canonical deployment and verifies decoded dimensions, advancing playback and the source licence link. Runtime hashes verify the entire distributed collection against the reviewed commit before live acceptance.
