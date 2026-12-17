import { test, expect } from "@playwright/test";
import {
  createSeason,
  simulateMatchday,
  computeLeagueTable,
  recordKnockoutLeg,
  recordKnockoutExtraTime,
} from "../../src/ucl/core.js";
import { exportSeason } from "../../src/ucl/store.js";
import { PenaltyMatch } from "../../football/src/penalties.js";
import { captureMatch, ACTIVE_MATCH_KEY } from "../../football/src/saves.js";
import { installFootballFixture, realSelection } from "./real-data-fixture";
test("a user-fired native penalty completes a real shootout and persists the correct original club winner", async ({
  page,
}) => {
  test.setTimeout(150000);
  await installFootballFixture(page);
  let season: any = createSeason(
    Array.from({ length: 36 }, (_, i) => ({
      id: String(i + 1),
      name: `Synthetic shootout test club ${i + 1}`,
      country: `Test association ${i % 9}`,
      pot: Math.floor(i / 9) + 1,
    })),
    { userTeamId: "1", season: "Shootout browser test", venue: "Test venue" },
  );
  for (let i = 0; i < 8; i++)
    season = simulateMatchday(season, { includeUser: true });
  const own = season.rounds.playoff[0];
  season.userTeamId = own.awayId;
  for (let i = 0; i < 2; i++)
    season = recordKnockoutLeg(season, own.id, i, {
      homeGoals: 0,
      awayGoals: 0,
      source: "gameplay",
    });
  season = recordKnockoutExtraTime(season, own.id, {
    home: 0,
    away: 0,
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
    controlledTeam: 0,
    competition: { id: "uefa.champions", name: "UEFA Champions League" },
    ucl: {
      seasonId: season.id,
      revision: season.revision,
      fixtureId: own.id + "-penalties",
      homeId: realSelection.home.id,
      awayId: realSelection.away.id,
      round: "playoff",
      tieId: own.id,
      legIndex: 1,
      stage: "penalties",
    },
  };
  const match = new PenaltyMatch({ selection });
  let saved: any;
  // Generate the prior kicks through actual physics, then resume before the final user kick.
  for (let i = 0; i < 20000 && match.phase !== "finished"; i++) {
    if (match.shootout.status === "aim" && match.shootout.turn === 0) {
      saved = captureMatch(match);
      match.shootout.aimHeight = 2.3;
      match.action("shoot", 0.8);
    }
    match.tick(0.02, {});
  }
  expect(match.phase).toBe("finished");
  expect(saved.shootout.attempts.length).toBe(8);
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
    name: "shootout.json",
    mimeType: "application/json",
    buffer: Buffer.from(exportSeason(season)),
  });
  await expect(
    page.getByRole("button", { name: "Play penalty shootout" }),
  ).toBeEnabled();
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Continue match", exact: false })
    .click();
  const frame = page.locator(".match-frame").contentFrame();
  await expect(frame.locator("#clock")).toHaveText("PENALTIES");
  await expect(frame.locator("#penalty-help")).toContainText("YOUR KICK");
  await frame.getByRole("button", { name: "High shot", exact: true }).click();
  await frame.getByRole("button", { name: "Aim centre", exact: true }).click();
  await page.keyboard.down("k");
  await page.waitForTimeout(500);
  await page.keyboard.up("k");
  await expect
    .poll(
      () =>
        frame
          .locator("body")
          .evaluate(() => (window as any).adigunMatch.snapshot().phase),
      { timeout: 20000 },
    )
    .toBe("finished");
  await expect(frame.locator("#pause")).toContainText("PENALTIES");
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
            r.onsuccess = () => {
              const tie = r.result[0].rounds.playoff[0];
              resolve({
                winner: tie.winnerId,
                kicks: tie.penalties?.attempts.length,
              });
            };
            r.onerror = () => reject(r.error);
          });
        } finally {
          db.close();
        }
      }),
    )
    .toEqual({ winner: realSelection.home.id, kicks: 9 });
});
