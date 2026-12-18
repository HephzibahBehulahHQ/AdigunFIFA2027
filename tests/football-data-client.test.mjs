import { test } from "node:test";
import assert from "node:assert/strict";
import { footballData } from "../src/real-world/football-data.js";
test("cancellation while reading an already received body stays an AbortError", async (t) => {
  const controller = new AbortController();
  let reading;
  const started = new Promise((resolve) => (reading = resolve));
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    status: 200,
    json: () =>
      new Promise((resolve, reject) => {
        reading();
        controller.signal.addEventListener(
          "abort",
          () => reject(controller.signal.reason),
          { once: true },
        );
      }),
  }));
  const result = footballData(
    "roster",
    { team: "359", league: "eng.1" },
    controller.signal,
  );
  await started;
  controller.abort();
  await assert.rejects(result, { name: "AbortError" });
});
test("an HTML outage response reports its HTTP status rather than missing deployment credentials", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response("<html>Temporarily unavailable</html>", {
        status: 503,
        headers: { "content-type": "text/html" },
      }),
  );
  await assert.rejects(
    footballData("roster"),
    (e) =>
      e.message.includes("HTTP 503") && !e.message.includes("not connected"),
  );
});
test("cancelled successful reads are ignored and actual provider errors remain errors", async (t) => {
  const controller = new AbortController();
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    status: 200,
    json: async () => {
      controller.abort();
      return {
        source: "ESPN",
        retrievedAt: new Date().toISOString(),
        data: [],
      };
    },
  }));
  await assert.rejects(footballData("teams", {}, controller.signal), {
    name: "AbortError",
  });
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: "Provider unavailable" }, { status: 502 }),
  );
  await assert.rejects(footballData("teams"), /Provider unavailable/);
});
