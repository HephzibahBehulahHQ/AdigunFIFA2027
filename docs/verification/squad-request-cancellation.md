# Squad request cancellation and service errors

The portrait release's first canonical live attempt passed four checks but the German launch stayed disabled with a disconnected-service message. Both selected German roster endpoints returned valid current squads on recheck. The failed page establishes an unreadable response; its exact original HTTP status/transport cause was not captured.

Investigation reproduced a separate concrete client defect: cancellation after response headers arrived, while reading JSON, was converted into a new connection error. An obsolete squad request could consequently overwrite the current selection with a false error. The new browser regression reproduced that stale alert on the preceding built client.

The shared data client now preserves body-read cancellation, checks cancellation after completed reads and reports the status of unreadable HTTP responses. Only an unreadable 404 is classified as a missing deployment route. Squad/competition/table effects ignore success and failure after their request is cancelled. Actual provider failures remain errors; Retry still requests actual data rather than fabricating squads.

Local validation: 275 domain tests, production build and two browser regressions passed. Both browser regressions failed on the preceding client: a cancelled old response left an alert, and an HTML 503 incorrectly claimed the API was disconnected. After correction, rapid squad changes remain launchable and an HTML failure reports HTTP 503 before Retry recovers sourced squads. Full Actions/canonical live acceptance remains required. These fixes do not close authentic 3D player/stadium or other retained goals.
