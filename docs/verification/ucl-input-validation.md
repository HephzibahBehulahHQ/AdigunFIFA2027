# UCL table input validation

The table accepted negative/fractional/string disciplinary values and invalid coefficients. A pending fixture with negative disciplinary points also survived season validation because pending results were skipped. These values could later affect ordering or pass through imported saves.

Validate disciplinary fields before skipping unplayed fixtures; require nonnegative safe integers and safe cumulative totals. Supplied coefficients must be finite nonnegative numbers; omitted/null coefficients remain unknown. No card-count limit or new sporting rule is invented. Existing missing disciplinary fields retain their legacy default.

Three regressions failed before the fix. After the fix, all 254 domain tests and production build passed. Tests cover malformed values, arithmetic overflow, unknown coefficients and invalid pending fixture data in a saved season. Full Actions remains required. Official season pools, coefficients, disciplinary sourcing and full UEFA acceptance remain open.
