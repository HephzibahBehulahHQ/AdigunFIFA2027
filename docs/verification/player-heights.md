# Source-based player heights

The ESPN roster response supplies numeric inches with an explicit feet/inches display string (observed Kepa Arrizabalaga: 74 inches; David Raya: 72 inches). Normalize valid professional-player values to centimetres, retaining null for missing, ambiguous or out-of-range values. The test selection adds only eleven matching Arsenal athlete IDs/names from the source response at `https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/teams/359/roster`, checked 17 December 2026.

Each loaded rig is uniformly scaled from its measured neutral mesh height to its selected athlete's sourced height and grounded at the feet. Substitution resolves the incoming athlete by source ID and updates scale; an incoming athlete with no measurement restores the original model size. No estimated weights, fabricated body ratings or guessed heights are introduced.

This increment changes proportions of the existing CC0 foundation. It does not provide authentic faces, individual body scans or complete athlete likenesses.

Local validation: 242 domain tests, production build and formatting passed. Unit checks cover unit conversion, identity/bench lookup, malformed measurements, mesh bounds/grounding and fallback after substitution. Desktop and phone rendering checks passed (2/2), including all eleven source heights and actual neutral mesh bounds. The native phone halftime substitution check passed (1/1), including restoring original scale for an incoming athlete with no measurement.

Integrated validation after merging the kit, domestic archive and API readiness updates: 251 domain tests, production build and full formatting passed. All five combined desktop/phone model, kit-material and native substitution browser checks passed. Full main Actions and canonical deployment checks remain required.
