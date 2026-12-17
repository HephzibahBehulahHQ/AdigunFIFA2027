# Source-backed 2026–27 campaign creation

The hub can now create a saved game campaign directly from the current 36-club pool, four source-verified pots and all 144 published league-phase fixtures. Teams are mapped between official UEFA IDs and the ESPN IDs used for playable squads. Sources identify Paris as the defending winner and Estadio Metropolitano, Madrid, as the 2027 final host. Venue metadata does not imply a reconstructed stadium.

The official table's ranking coefficient and the published draw coefficient are preserved separately; Como's fields are 0 and 19.989 respectively. The importer does not silently replace one with the other. New campaigns clear all results and retain the published pairings, matchdays, dates and supplied ground names. Game scores come from actual player matches or explicitly identified computer simulations.

`python scripts/import-ucl-source.py` retrieves official standings, ESPN identifiers/titleholder and pinned Wikipedia draw revision 1390714046. Offline rebuilds accept `--source-dir` plus an explicit `--captured-at` timestamp. The script uses an identifying user-agent required by Wikipedia. Source URLs, original input hashes, capture time and contributor/licence attribution are retained with the dataset. The original HTML is not bundled.

Creation persists via the existing revision-checked IndexedDB store. Club cycling uses ordinary navigable buttons alongside the native selector. The actual opening Arsenal fixture is Napoli away, including away-side control and current registered UEFA squads. Existing English club-season colour/pattern records remain available in this competition with their domestic source provenance; this does not certify complete UEFA uniform replicas.

Validation: 260 domain tests, build and formatting passed. Three existing hub checks passed. Desktop and phone creation, club cycling, reload recovery and actual 22-player Napoli–Arsenal launch passed using captured real source data. Early browser attempts exposed ambiguous test selectors and an incomplete catalogue fixture; both were corrected without relaxing the production club-verification guard. The canonical API check additionally verified all 36 clubs and two actual opening squads with no mocked requests. A third unmocked live campaign test is added to Actions.

Physical headset acceptance, authentic individual player likenesses, stadium reconstruction, full referee/card realism and earned achievement integration remain open. This increment does not complete the whole retained project scope.
