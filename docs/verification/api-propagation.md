# API release propagation readiness

Main release 50145777415 passed all 55 browser checks, then stopped at the strict API source header check. The Worker published at 20:19:45 UTC; the 30-second retry window still observed a mismatching header at 20:20:16. At 20:21:04, the canonical health endpoint returned expected commit 40a089af829563dd6c5513f945203f6887d03a92. The complete strict local checker then passed: 221 competitions, 20 teams, two eligible sourced squads, five fixtures and 2026–27 standings. Failed Actions jobs were retried, retaining the successful verification job.

Replace the 15 attempts at two-second intervals with a three-minute readiness retry budget at five-second intervals. Each attempt still runs the complete exact-source/upstream-data checker; old source headers, stale provenance, wrong squads and unavailable data never pass. Individual network requests retain their 20-second abort limit. No browser timeout, release dependency or credential gate changes.

Validation: 242 domain tests and production build passed. Added checks cover old edge versions followed by all seven strict canonical requests, persistent stale data failing at the retry budget, and invalid configuration failing before network access. No browser rerun is needed for this script-only behavior; full Actions remains mandatory for release.
