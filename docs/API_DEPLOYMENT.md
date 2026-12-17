# Football API deployment

Pages serves the built game. `server/football-worker.mjs` serves only the same-origin football data route on the existing Cloudflare-proxied product hostname. The shared HTTP handler also serves local Node development; neither implementation provides accounts, cloud saves or multiplayer.

The pinned Actions release workflow verifies domain tests, frontend build, API bundle, actual workerd execution and browser checks before deployment. On main it publishes `adigunfifa2027-football`, verifies its exact commit and actual upstream data, then permits Pages publication and public runtime verification. An absent credential or failed API check stops Pages publication. No separate manual production upload is used.

## Required production configuration

The product's `football-production` GitHub environment (or permitted repository/organization secrets) needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The token needs Workers script deployment and Workers route editing for the owner's account/zone, plus zone lookup for `hephzibahbehulah.com`. The route is restricted to `adigunfifa2027.hephzibahbehulah.com/api/football*`; it does not replace the site's other routes. The hostname currently returns Cloudflare response headers, but actual route ownership and deployment credentials still require verification. Secret values are never printed.

The deployment sets `SOURCE_COMMIT` to the Actions commit. The Worker refuses traffic if that marker or its native request limiter is missing. `/api/football/health` proves configuration/source identity; the separate live verifier additionally fetches competitions, teams, two sourced playable squads, published scores and standings. Health alone does not establish provider availability. The API accepts GET only, uses the fixed ESPN source, returns explicit errors and applies 60 requests per minute per connecting IP. Published score responses cache for 15 seconds and other data for 300 seconds; retrieval timestamps remain visible.

## Local verification

Run `npm test`, `npm run build`, `npm run build:api`, then `node scripts/check-football-worker.mjs`. In restricted cloud workspaces, set `XDG_CONFIG_HOME` to a writable temporary directory and `WRANGLER_SEND_METRICS=false`. The edge test executes the actual bundle in workerd with a recorded source table and the native limiter; it does not contact production or claim public deployment. The live verifier runs only after a real Actions deployment.

Production credentials have not been verified from this workspace. The API is prepared and locally tested, not deployed. Remaining product acceptance criteria are retained in `GOALS.md`.
