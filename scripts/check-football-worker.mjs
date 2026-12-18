import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const sourceCommit = "a".repeat(40);
const fixture = JSON.parse(
  await readFile(
    new URL("../tests/fixtures/epl-standings.json", import.meta.url),
    "utf8",
  ),
);
let upstreamCalls = 0;
const runtime = new Miniflare(
  convertV4MiniflareOptions({
    workers: [
      {
        name: "football",
        modules: true,
        modulesRoot: "/tmp/adigunfifa-worker-build",
        scriptPath: "/tmp/adigunfifa-worker-build/football-worker.js",
        compatibilityDate: "2026-12-01",
        bindings: { SOURCE_COMMIT: sourceCommit },
        ratelimits: {
          RATE_LIMITER: {
            namespace_id: "2027",
            simple: { limit: 2, period: 60 },
          },
        },
        outboundService: async (request) => {
          assert.equal(request.url, fixture.sourceUrl);
          upstreamCalls++;
          await new Promise((resolve) => setTimeout(resolve, 50));
          return new Response(JSON.stringify(fixture.raw));
        },
      },
    ],
  }),
);
try {
  const headers = { "CF-Connecting-IP": "192.0.2.1" };
  const health = await runtime.dispatchFetch(
    "https://adigunfifa2027.hephzibahbehulah.com/api/football/health",
    { headers },
  );
  assert.equal(health.status, 200);
  assert.equal((await health.json()).sourceCommit, sourceCommit);
  const parallel = await Promise.all(
    Array.from({ length: 6 }, (_, index) =>
      runtime.dispatchFetch(
        "https://adigunfifa2027.hephzibahbehulah.com/api/football?action=standings&league=eng.1",
        { headers: { "CF-Connecting-IP": "192.0.2." + (10 + index) } },
      ),
    ),
  );
  for (const response of parallel) {
    assert.equal(
      response.status,
      200,
      "Concurrent Worker requests must remain independently valid",
    );
    assert.equal((await response.json()).data.groups[0].rows.length, 20);
  }
  const afterParallel = upstreamCalls;
  const table = await runtime.dispatchFetch(
    "https://adigunfifa2027.hephzibahbehulah.com/api/football?action=standings&league=eng.1",
    { headers },
  );
  assert.equal(table.status, 200);
  assert.equal(table.headers.get("X-Adigun-Source-Commit"), sourceCommit);
  assert.equal((await table.json()).data.groups[0].rows.length, 20);
  const limited = await runtime.dispatchFetch(
    "https://adigunfifa2027.hephzibahbehulah.com/api/football?action=standings&league=eng.1",
    { headers },
  );
  assert.equal(limited.status, 429);
  assert.equal(upstreamCalls, afterParallel);
  console.log(
    "Bundled Worker executes in workerd: source health, six concurrent requests, recorded source table, completed-data caching, fixed upstream route and native rate limiting pass.",
  );
} finally {
  await runtime.dispose();
}
