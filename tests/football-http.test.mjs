import test from "node:test";
import assert from "node:assert/strict";
import { createFootballHandler } from "../server/football-http.mjs";
import { createFootballWorker } from "../server/football-worker.mjs";
const root = "https://adigunfifa2027.hephzibahbehulah.com";
const sha = "a".repeat(40);
const env = {
  SOURCE_COMMIT: sha,
  RATE_LIMITER: { limit: async () => ({ success: true }) },
};
test("shared HTTP contract keeps live score caching shorter than roster caching", async () => {
  const handle = createFootballHandler({
    read: async (action, params) => ({ action, params }),
  });
  const scores = await handle(
    new Request(root + "/api/football?action=scoreboard&league=eng.1"),
  );
  assert.equal(scores.headers.get("Cache-Control"), "public, max-age=15");
  assert.deepEqual((await scores.json()).params, {
    league: "eng.1",
    team: null,
  });
  const roster = await handle(
    new Request(root + "/api/football?action=roster&league=eng.1&team=359"),
  );
  assert.equal(roster.headers.get("Cache-Control"), "public, max-age=300");
  const post = await handle(
    new Request(root + "/api/football", { method: "POST" }),
  );
  assert.equal(post.status, 405);
  assert.equal(post.headers.get("Allow"), "GET");
  assert.equal(post.headers.get("Cache-Control"), "no-store");
});
test("shared data errors distinguish invalid requests from an unavailable provider", async () => {
  for (const [message, status] of [
    ["Invalid competition identifier", 400],
    ["Unsupported football request", 400],
    ["Football provider returned HTTP 503", 502],
  ]) {
    const response = await createFootballHandler({
      read: async () => {
        throw Error(message);
      },
    })(new Request(root + "/api/football"));
    assert.equal(response.status, status);
    assert.equal((await response.json()).error, message);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  }
});
test("edge health proves the exact source and does not invent provider readiness", async () => {
  const worker = createFootballWorker({
    read: async () => {
      throw Error("must not fetch for health");
    },
  });
  const response = await worker.fetch(
    new Request(root + "/api/football/health"),
    env,
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).sourceCommit, sha);
  assert.equal(response.headers.get("X-Adigun-Source-Commit"), sha);
  for (const missing of [
    {},
    { SOURCE_COMMIT: sha },
    { ...env, SOURCE_COMMIT: "development" },
  ])
    assert.equal(
      (await worker.fetch(new Request(root + "/api/football/health"), missing))
        .status,
      503,
    );
});
test("edge routes cannot proxy other hosts or paths and reject writes", async () => {
  const worker = createFootballWorker({
    read: async () => {
      throw Error("must not fetch");
    },
  });
  for (const url of [
    "https://other.example/api/football",
    root + "/api/football-admin",
    root + "/",
  ])
    assert.equal((await worker.fetch(new Request(url), env)).status, 404);
  const response = await worker.fetch(
    new Request(root + "/api/football", { method: "POST" }),
    env,
  );
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET");
});
test("edge limiter prevents upstream calls and does not allow requests after limiter failure", async () => {
  const worker = createFootballWorker({
    read: async () => {
      throw Error("must not fetch");
    },
  });
  const denied = await worker.fetch(new Request(root + "/api/football"), {
    ...env,
    RATE_LIMITER: { limit: async () => ({ success: false }) },
  });
  assert.equal(denied.status, 429);
  assert.equal(denied.headers.get("Retry-After"), "60");
  const failed = await worker.fetch(new Request(root + "/api/football"), {
    ...env,
    RATE_LIMITER: {
      limit: async () => {
        throw Error("unavailable");
      },
    },
  });
  assert.equal(failed.status, 503);
});
test("edge successful data carries the deployed source commit without permissive CORS", async () => {
  const worker = createFootballWorker({
    read: async () => ({
      source: "Recorded test data",
      retrievedAt: "2026-12-17T00:00:00Z",
      data: [],
    }),
  });
  const response = await worker.fetch(
    new Request(root + "/api/football?action=competitions"),
    env,
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("X-Adigun-Source-Commit"), sha);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), null);
});
