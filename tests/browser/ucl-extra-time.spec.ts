import { test, expect } from "@playwright/test";
import {
  createSeason,
  simulateMatchday,
  computeLeagueTable,
  recordKnockoutLeg,
} from "../../src/ucl/core.js";
import { exportSeason } from "../../src/ucl/store.js";
import { Match } from "../../football/src/match.js";
import { captureMatch, ACTIVE_MATCH_KEY } from "../../football/src/saves.js";
import { installFootballFixture, realSelection } from "./real-data-fixture";
test("native extra time persists its actual result without inventing a shootout winner", async ({
  page,
}) => {
  test.setTimeout(150000);
  await installFootballFixture(page);
  let season: any = createSeason(
    Array.from({ length: 36 }, (_, i) => ({
      id: String(i + 1),
      name: `Synthetic extra-time test club ${i + 1}`,
      country: `Test association ${i % 9}`,
      pot: Math.floor(i / 9) + 1,
    })),
    { userTeamId: "1", season: "Extra time browser test", venue: "Test venue" },
  );
  for (let i = 0; i < 8; i++)
    season = simulateMatchday(season, { includeUser: true });
  const own = season.rounds.playoff[0];
  season.userTeamId = own.homeId;
  for (let i = 0; i < 2; i++)
    season = recordKnockoutLeg(season, own.id, i, {
      homeGoals: 0,
      awayGoals: 0,
      source: "gameplay",
    });
  const last = own.legs[1],
    ids: Record<string, string> = {
      [last.homeId]: realSelection.home.id,
      [last.awayId]: realSelection.away.id,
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
  season.table = computeLeagueTable(
    Object.values(season.teams),
    season.fixtures,
  );
  const selection = {
    ...realSelection,
    controlledTeam: 1,
    competition: { id: "uefa.champions", name: "UEFA Champions League" },
    ucl: {
      seasonId: season.id,
      revision: season.revision,
      fixtureId: own.id + "-extra-time",
      homeId: realSelection.home.id,
      awayId: realSelection.away.id,
      round: "playoff",
      tieId: own.id,
      legIndex: 1,
      stage: "extra-time",
    },
  };
  const match = new Match({ selection, duration: 1 });
  match.time = 0.95;
  const saved = captureMatch(match);
  await page.addInitScript(
    ({ key, saved }) => {
      if (window === window.top)
        localStorage.setItem(key, JSON.stringify(saved));
    },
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
    name: "extra-time.json",
    mimeType: "application/json",
    buffer: Buffer.from(exportSeason(season)),
  });
  await expect(
    page.getByRole("button", { name: "Play extra time", exact: true }),
  ).toBeEnabled();
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Continue match", exact: false })
    .click();
  const frame = page.locator(".match-frame");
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
  await expect(frame.contentFrame().locator("#pause")).toContainText(
    "EXTRA TIME",
  );
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const r = indexedDB.open("adigunfifa2027-ucl", 1);
          r.onsuccess = () => resolve(r.result);
          r.onerror = () => reject(r.error);
        });
        try {
          return await new Promise<any>((resolve, reject) => {
            const r = db.transaction("seasons").objectStore("seasons").getAll();
            r.onsuccess = () =>
              resolve(r.result[0].rounds.playoff[0].extraTime);
            r.onerror = () => reject(r.error);
          });
        } finally {
          db.close();
        }
      }),
    )
    .toEqual({ home: 0, away: 0, source: "gameplay" });
});
