import { test, expect } from "@playwright/test";
import { createSeason, simulateMatchday } from "../../src/ucl/core.js";
import { exportSeason } from "../../src/ucl/store.js";
import { Match } from "../../football/src/match.js";
import { captureMatch, ACTIVE_MATCH_KEY } from "../../football/src/saves.js";
import { installFootballFixture, realSelection } from "./real-data-fixture";
test("actual native full time records the resumed UEFA fixture and advances the saved matchday", async ({
  page,
}) => {
  test.setTimeout(150000);
  await installFootballFixture(page);
  let season: any = simulateMatchday(
    createSeason(
      Array.from({ length: 36 }, (_, i) => ({
        id: String(i + 1),
        name: `Synthetic integration test club ${i + 1}`,
        country: `Test association ${i % 9}`,
        pot: Math.floor(i / 9) + 1,
      })),
      {
        userTeamId: "1",
        season: "Native integration test",
        venue: "Test venue",
      },
    ),
  );
  const own = season.fixtures.find((f: any) => f.matchday === 1 && !f.played);
  const ids: Record<string, string> = {
    [own.homeId]: realSelection.home.id,
    [own.awayId]: realSelection.away.id,
  };
  season = JSON.parse(
    JSON.stringify(season, (_k, v) =>
      typeof v === "string" ? ids[v] || v : v,
    ),
  );
  season.teams = Object.fromEntries(
    Object.values(season.teams).map((t: any) => [t.id, t]),
  );
  season.teams[realSelection.home.id].name = realSelection.home.name;
  season.teams[realSelection.away.id].name = realSelection.away.name;
  const selection = {
    ...realSelection,
    competition: { id: "uefa.champions", name: "UEFA Champions League" },
    ucl: {
      seasonId: season.id,
      revision: season.revision,
      fixtureId: own.id,
      homeId: realSelection.home.id,
      awayId: realSelection.away.id,
    },
  };
  const match = new Match({ selection, duration: 1 });
  const offender = match.players[12];
  Object.assign(match.players[9], { x: 32, z: 0, angle: Math.PI / 2 });
  Object.assign(offender, { x: 31, z: 0, angle: Math.PI / 2 });
  for (const p of match.players.filter(
    (p) => p.team === 1 && !p.gk && p !== offender,
  ))
    p.x = 0;
  match.attemptTackle(offender);
  expect(offender.sentOff).toBe(true);
  match.reset(0);
  match.phase = "playing";
  const booked = match.players[13];
  Object.assign(match.players[9], { x: 0, z: 0, angle: Math.PI / 2 });
  Object.assign(booked, { x: -1, z: 0, angle: Math.PI / 2 });
  match.attemptTackle(booked);
  expect(match.cards).toHaveLength(2);
  match.reset(0);
  match.phase = "playing";
  match.time = 0.95;
  const saved = captureMatch(match);
  await page.addInitScript(
    ({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)),
    { key: ACTIVE_MATCH_KEY, saved },
  );
  await page.goto("/");
  await page
    .getByRole("button", { name: "Match library", exact: false })
    .click();
  await page
    .getByRole("button", { name: "UEFA season hub · saved campaigns" })
    .click();
  await page.getByLabel("Import UEFA season").setInputFiles({
    name: "season.json",
    mimeType: "application/json",
    buffer: Buffer.from(exportSeason(season)),
  });
  await expect(
    page.getByRole("heading", {
      name: new RegExp("Native integration test ·"),
    }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Continue match", exact: false })
    .click();
  const frame = page.locator(".match-frame");
  await expect(frame).toBeVisible();
  await expect
    .poll(
      async () =>
        frame
          .contentFrame()
          .locator("body")
          .evaluate(() => (window as any).adigunMatch?.snapshot().phase),
      { timeout: 45000 },
    )
    .toBe("finished");
  await expect
    .poll(
      async () =>
        page.evaluate(async () => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const r = indexedDB.open("adigunfifa2027-ucl", 1);
            r.onsuccess = () => resolve(r.result);
            r.onerror = () => reject(r.error);
          });
          try {
            return await new Promise<any>((resolve, reject) => {
              const r = db
                .transaction("seasons")
                .objectStore("seasons")
                .getAll();
              r.onsuccess = () =>
                resolve({
                  day: r.result[0].currentMatchday,
                  caution: r.result[0].fixtures.find(
                    (f: any) => f.cautions?.length,
                  )?.cautions[0],
                  ban: r.result[0].fixtures.find(
                    (f: any) => f.dismissals?.length,
                  )?.dismissals[0],
                });
              r.onerror = () => reject(r.error);
            });
          } finally {
            db.close();
          }
        }),
      { timeout: 15000 },
    )
    .toMatchObject({
      day: 2,
      caution: { playerId: booked.externalId, reason: "yellow" },
      ban: { playerId: offender.externalId, reason: "straight-red" },
    });
});
test("native away-club controls and player search stay within the selected away squad", async ({
  page,
}) => {
  await page.addInitScript(
    (selection) =>
      sessionStorage.setItem(
        "adigunfifa2027:real-match",
        JSON.stringify(selection),
      ),
    { ...realSelection, controlledTeam: 1 },
  );
  await page.goto("/football/?selection=real");
  await expect
    .poll(async () =>
      page.evaluate(
        () => (window as any).adigunMatch?.snapshot().players.length,
      ),
    )
    .toBe(22);
  expect(
    await page.evaluate(
      () => (window as any).adigunMatch.snapshot().controlled,
    ),
  ).toBeGreaterThanOrEqual(11);
  await page.keyboard.press("q");
  expect(
    await page.evaluate(
      () => (window as any).adigunMatch.snapshot().controlled,
    ),
  ).toBeGreaterThanOrEqual(11);
  await page.getByLabel("Pause match").click();
  await page
    .getByLabel("Player search", { exact: true })
    .fill(realSelection.away.lineup[1].name);
  await expect(page.locator("#search-results button")).toHaveCount(1);
  await page.locator("#search-results button").click();
  expect(
    await page.evaluate(
      () => (window as any).adigunMatch.snapshot().controlled,
    ),
  ).toBe(12);
});
