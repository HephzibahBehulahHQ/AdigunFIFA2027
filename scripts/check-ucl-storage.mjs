// Actual IndexedDB transactions in Chromium; no fake storage implementation.
import { chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const dataURL = (text) =>
  "data:text/javascript;base64," + Buffer.from(text).toString("base64");
const rules = dataURL(
  await readFile(
    new URL("../football/src/shootout-rules.js", import.meta.url),
    "utf8",
  ),
);
const suspensions = dataURL(
  await readFile(new URL("../src/ucl/suspensions.js", import.meta.url), "utf8"),
);
const core = dataURL(
  (await readFile(new URL("../src/ucl/core.js", import.meta.url), "utf8"))
    .replace('"../../football/src/shootout-rules.js"', JSON.stringify(rules))
    .replace('"./suspensions.js"', JSON.stringify(suspensions)),
);
const ownerSource = await readFile(
  new URL("../src/account/owner.js", import.meta.url),
  "utf8",
);
const owner = dataURL(ownerSource);
const storeSource = await readFile(
  new URL("../src/ucl/store.js", import.meta.url),
  "utf8",
);
const store = dataURL(
  storeSource
    .replace('"./core.js"', JSON.stringify(core))
    .replace('"../account/owner.js"', JSON.stringify(owner)),
);
const enabledOwnerSource = ownerSource.replace(
  /import\.meta\.env\?\.VITE_PRODUCT_ACCOUNTS\s*===\s*"true"/,
  "true",
);
assert.notEqual(
  enabledOwnerSource,
  ownerSource,
  "Owner-scope test must enable the actual source flag",
);
const scopedOwner = dataURL(enabledOwnerSource);
const scopedStore = dataURL(
  storeSource
    .replace('"./core.js"', JSON.stringify(core))
    .replace('"../account/owner.js"', JSON.stringify(scopedOwner)),
);
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  await page.route("http://ucl-storage.test/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Storage verification</title>",
    }),
  );
  await page.goto("http://ucl-storage.test/");
  const result = await page.evaluate(
    async ({ core, store }) => {
      const c = await import(core),
        s = await import(store);
      const pool = Array.from({ length: 36 }, (_, i) => ({
        id: String(i + 1),
        name: `Storage test club ${i + 1}`,
        country: `Test association ${i % 9}`,
        pot: Math.floor(i / 9) + 1,
      }));
      const initial = c.createSeason(pool, {
        userTeamId: "1",
        season: "Test season",
        venue: "Test venue",
      });
      await s.saveSeason(initial);
      const recovered = await s.loadSeason(initial.id);
      if (JSON.stringify(recovered) !== JSON.stringify(initial))
        throw Error("Initial recovery mismatch");
      const next = c.simulateMatchday(initial);
      const concurrent = await Promise.allSettled([
        s.saveSeason(next, { expectedRevision: 0 }),
        s.saveSeason(next, { expectedRevision: 0 }),
      ]);
      if (concurrent.filter((r) => r.status === "fulfilled").length !== 1)
        throw Error("Concurrent save overwrote progress");
      if (
        concurrent.find((r) => r.status === "rejected").reason.name !==
        "SeasonConflictError"
      )
        throw Error("Wrong conflict error");
      return {
        id: initial.id,
        revision: next.revision,
        total: (await s.listSeasons()).length,
      };
    },
    { core, store },
  );
  assert.equal(result.total, 1);
  await page.reload();
  const restored = await page.evaluate(
    async ({ store, result }) => {
      const s = await import(store),
        saved = await s.loadSeason(result.id);
      if (saved.revision !== result.revision)
        throw Error("Reload lost progress");
      let conflict = false;
      try {
        await s.deleteSeason(result.id, { expectedRevision: 0 });
      } catch (e) {
        conflict = e.name === "SeasonConflictError";
      }
      if (!conflict) throw Error("Stale delete was allowed");
      await s.deleteSeason(result.id, { expectedRevision: saved.revision });
      return await s.loadSeason(result.id);
    },
    { store, result },
  );
  assert.equal(restored, null);
  // Synthetic stable identities, actual native source and real Chromium IndexedDB.
  // This is a local storage check, not hosted identity/privacy certification.
  const isolated = await page.evaluate(
    async ({ core, scopedOwner, scopedStore }) => {
      const c = await import(core),
        owner = await import(scopedOwner),
        s = await import(scopedStore);
      const A = "11111111-1111-4111-8111-111111111111",
        B = "22222222-2222-4222-8222-222222222222";
      const pool = Array.from({ length: 36 }, (_, i) => ({
        id: String(i + 1),
        name: `Owner storage club ${i + 1}`,
        country: `Association ${i % 9}`,
        pot: Math.floor(i / 9) + 1,
      }));
      const initial = c.createSeason(pool, {
        userTeamId: "1",
        season: "Owner storage season",
        venue: "Test venue",
      });
      owner.setOwner(A);
      await s.saveSeason(initial);
      owner.setOwner(B);
      if (
        (await s.listSeasons()).length !== 0 ||
        (await s.loadSeason(initial.id)) !== null
      )
        throw Error("B inherited A's native season");
      owner.setOwner(A);
      const next = c.simulateMatchday(initial);
      const late = s.saveSeason(next, { expectedRevision: 0 });
      owner.setOwner(B);
      owner.setOwner(A);
      const settled = await Promise.allSettled([late]);
      if (settled[0].status !== "rejected")
        throw Error("A→B→A accepted an obsolete native write");
      const preserved = await s.loadSeason(initial.id);
      if (JSON.stringify(preserved) !== JSON.stringify(initial))
        throw Error("Obsolete completion changed A's native season");
      owner.setOwner(null);
      let denied = false;
      try {
        await s.listSeasons();
      } catch {
        denied = true;
      }
      if (!denied)
        throw Error("Signed-out context retained native season access");
      return true;
    },
    { core, scopedOwner, scopedStore },
  );
  assert.equal(isolated, true);
  console.log(
    "PASS: actual owner IndexedDB B/direct-ID isolation, A→B→A late-write fencing and signed-out denial",
  );
  console.log(
    "PASS: actual IndexedDB create, recover, atomic concurrent conflict, list, reload and guarded delete",
  );
} finally {
  await browser.close();
}
