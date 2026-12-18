# Season-scoped kit colours and patterns

The catalogue preserves 19 Premier League clubs' available 2026–27 colour sets and 231 independently attributed, hashed Commons PNG pattern snapshots. Rendering requires an exact competition, club and season match. Missing records remain unverified; the catalogue does not establish worldwide kit coverage.

Outfield shirts use available front and sleeve diagrams, club crests and actual selected squad surnames/numbers. Shorts and socks use sourced base colours. Goalkeeper outfits, sponsor detail, reverse patterns and authentic player likenesses remain incomplete. These are diagram-based approximations, not complete official uniform replicas.

Validation: 239 domain tests passed; production build and format checks passed; desktop and phone browser checks passed (2/2). Browser assertions inspect loaded pattern counts and actual rendered Arsenal shorts/socks materials. Existing asset tests additionally verify anatomical toe direction against the model's positive-Z facing convention. Actions deployment remains required before these changes are live.

## Change-strip selection

A weighted RGB base-colour heuristic now retains distinct home strips and chooses an available sourced away/third strip when shirt bases are similar. If every available variant remains similar, it keeps the most distinct sourced option rather than inventing colours. Missing home records can use an available sourced change strip. This does not certify contrast of striped patterns or complete official matchday kit assignments.

Follow-up validation: 242 domain tests, production build and changed-file formatting passed. Desktop and phone rendering checks both passed (2/2). Actions acceptance remains required.

## Spanish, German and French coverage

Six verified provider clubs now have season-scoped records: Barcelona (83), Real Madrid (86), Borussia Dortmund (124), Bayern Munich (132), Paris Saint-Germain (160) and Marseille (176). The catalogue totals 25 clubs, 62 colour sets and 296 individually attributed/hash-checked PNG snapshots. The previous 19 English records were compared and preserved exactly. Six added clubs contribute fourteen available variants and 65 patterns.

`import-european-kit-palettes.py` verifies IDs/names through each domestic provider team list and transcribes complete colour fields from pinned Wikipedia season revisions. `import-kit-patterns.py --teams 83,86,124,132,160,176` imports their separately licensed Commons diagrams without rewriting the English snapshots. Field parsing stays on the same line: blank fields cannot consume a following parameter. Real Madrid home/third, Barcelona third and Bayern third remain absent where any required base colour is unpublished. The available Madrid change strip can be selected; no home colours were guessed.

Club/season records from these domestic leagues remain usable in Champions League games while retaining their original source league and licence. A wrong domestic competition or old season still returns no verified palette. The new native browser fixture is selected from actual Bayern/PSG provider rosters, not relabelled English players; this is a user-selected exhibition, not an official match-day lineup.

This expands diagram-based strip coverage. It does not supply complete sponsors, shirt reverse details, goalkeeper designs, individual player likenesses, every club/country, or final reference-quality uniforms. Actions and canonical live acceptance remain required for this update.

Local acceptance for the European expansion: 269 domain tests, production build and full formatting passed. All four targeted native-browser checks passed (existing English plus new German/French, desktop and phone). New screenshots were visually inspected. A canonical live test additionally selects actual Bayern/Dortmund squads from the deployed provider and requires the source-matched German strips; it has not yet run for this release.
