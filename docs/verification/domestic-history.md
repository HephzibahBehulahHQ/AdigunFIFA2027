# Domestic historical results

25,712 scored domestic records extend the existing 424-match World Cup archive. Source: OpenFootball football.json, CC0, pinned commit 254520874b77d916d77ce64888e7889963b4efc6. Each of 76 source files retains its URL, SHA-256 and scored-record count. Rebuild with `python scripts/import-domestic-history.py`.

| Competition            | Source seasons             | Scored records |
| ---------------------- | -------------------------- | -------------- |
| English Premier League | 2010–11 to partial 2026–27 | 6,130          |
| German Bundesliga      | 2010–11 to partial 2026–27 | 4,932          |
| Spanish La Liga        | 2012–13 to partial 2026–27 | 5,389          |
| Italian Serie A        | 2013–14 to partial 2026–27 | 4,980          |
| French Ligue 1         | 2014–15 to partial 2026–27 | 4,281          |

Latest supplied domestic result: 20 September 2026. These snapshots are not live fixture feeds. Scores with missing results are excluded; completed scores with future/inconsistent dates and duplicate records fail the import. Missing grounds remain explicitly unavailable. No historical squads, footage, fabricated results or additional competition coverage are implied.

The UI fetches only the selected competition, resets filters on switching, retains year/club/season search and paginates 20 records. The validator's bound rises from 5,000 to 10,000 to admit the actual 6,130-record English archive while remaining bounded.

Local validation: 242 domain tests, production build and changed-file formatting passed. Unit checks cover provenance, counts, dates, season search and known published results in all five leagues. Desktop and phone browser checks passed (2/2), including failed-download retry, no stale World Cup results during failure, domestic filtering, known 8–2 score, visible snapshot date and switching back with cleared filters.
