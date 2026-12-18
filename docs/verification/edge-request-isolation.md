# Worker request ownership and concurrency

Production roster bursts reproduced HTML HTTP 500 responses with Cloudflare error 1101 and no source header. The native workerd regression then reproduced the same failure: a six-request burst returned 500 and logged that a promise was resolved from a different request context after its creating request completed or was cancelled.

The module-lived provider shared its active-request semaphore and pending promise queue between Worker requests. Queue continuations therefore depended on another request's workerd context. Sequential API checks did not expose this. The earlier client cancellation fix remains valid but did not solve this server failure.

The Worker now creates provider request state inside each request and shares only completed plain JSON cache records. Pending promises, queues and outbound fetch ownership stay with their originating request. The Node provider's default behavior and Cloudflare's native rate limiter remain intact. No compatibility restriction is disabled.

The native edge gate now starts six cold concurrent requests, validates all returned source tables, verifies subsequent completed-data cache reuse, and checks the existing native 429 rate limit. It failed on the preceding Worker and passed after isolation. The production API gate now concurrently verifies six actual roster responses across two source-selected clubs before accepting the API release; it preserves exact source headers, fresh provenance and valid playable squads.

Local validation: 275 domain tests, production build, edge bundle, formatting and native workerd checks passed. Full Actions and unmocked canonical live acceptance remain required before this server correction is considered deployed and accepted. This does not close authentic 3D athlete/stadium or other retained goals.
