# Recorded football opening

The original six-option console menu, official HB banner and submenu layout are preserved. A real, full-length 23.6-second fan recording of Samsunspor–Bandırmaspor on 13 March 2023 now supplies the moving background. The inspected footage shows a wide pitch, penalty and celebration; it is not a generated scene or ADIGUN gameplay capture.

## Source and licence

The Wikimedia Commons creator `𐰇𐱅𐰚𐰤` explicitly declares own work and CC BY-SA 4.0 in file revision **1008190321**. The source page, pinned declaration, author link, licence, original URL, original SHA-256 and adapted file hashes are retained in `/football/footage/manifest.json` and linked from `/licenses/match-footage.html`. That credits page offers an ordinary player for reviewing the recording. No club or athlete endorsement or game-asset likeness permission is claimed.

The original WebM is 13,163,962 bytes, SHA-256 `cba86a3ba53b395b361a72704607d74c8e16d1fc9fba3d91d1f599b518d10ca3`. The distributed adaptation is 1280 × 720 H.264 MP4, 5,609,482 bytes; audio is removed and a JPEG poster is extracted at one second. Both adaptations retain CC BY-SA 4.0. FFprobe confirms a single video stream and no audio stream. The entire original action is retained; results and scorers are not synthesized.

Reproduction commands, with the original downloaded and checked against the manifest:

```sh
ffmpeg -i original.webm -an -c:v libx264 -preset medium -crf 24 -pix_fmt yuv420p -movflags +faststart samsunspor-bandirmaspor-2023.mp4
ffmpeg -ss 1 -i original.webm -frames:v 1 -q:v 3 samsunspor-bandirmaspor-2023.jpg
```

The Arsenal–Palace vlog candidate was rejected: sparse inspection showed interviews outside the ground, its Commons licence review was pending, and the original licence page could not be verified. None of that candidate is shipped.

## Runtime and acceptance

The video autoplays muted and inline, loops across the same mounted submenu background, pauses in hidden documents, and is removed during gameplay. It never writes match results or campaign/save state. No concurrent hidden native match consumes rendering resources during recorded playback. A media error, denied playback or failure to become ready within 20 seconds switches to the existing real-squad native exhibition; interrupted play promises from ordinary visibility changes do not trigger failure.

Local checks cover actual decoded video dimensions, advancing playback time and changing canvas pixels, loop wrap, persistence across menu navigation, six retained options, source credits and no horizontal overflow at 1280 and 390 pixels. Network-failure checks retain the advancing 22-human exhibition and the honest unavailable-provider error path. Domain verification validates source/licence metadata, both distributed hashes and the Pages per-file size budget. Production desktop and phone acceptance also require actual video decoding and advancing playback before entering unmocked live gameplay.

Acceptance on this change: **261 domain tests**, production build, full format check and **six targeted browser checks passed**. The six checks include both real-video viewport cases, the advancing native fallback, provider failure, official logo and opening-menu keyboard/persistence behavior. Both recorded-opening screenshots were visually inspected. Initial local test failures were a missing Playwright recording-tool path and a frame selector matching the still-mounted video during fallback; the corrected acceptance run passes without timeout increases or disabled cases.

This is one licensed archival highlight, not completion of the substantial highlights library, historical player squads, authentic athlete likenesses, stadium reconstructions or reference-quality rendered gameplay. Those goals remain active.

## Prior canonical campaign release

Main `d8d7fbe9534640eb159483b25f00a47c01f50ecc` passed Actions run **50166198618**: 260 domain tests, 60 browser checks, all API/deploy jobs, 42 canonical runtime hashes and three unmocked live checks. The footage update requires its own full Actions publication and live acceptance.
