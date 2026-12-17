import { test, expect } from "@playwright/test";
import { createSeason } from "../../src/ucl/core.js";
import { exportSeason } from "../../src/ucl/store.js";
import { installFootballFixture } from "./real-data-fixture";
async function openHub(page: any) {
  await page
    .getByRole("button", { name: "Match library", exact: false })
    .click();
  await page
    .getByRole("button", { name: "UEFA season hub · saved campaigns" })
    .click();
}
test("UEFA hub imports, persists, simulates only other games, exports and deletes actual saved progress", async ({
  page,
}) => {
  await installFootballFixture(page);
  await page.goto("/");
  await openHub(page);
  await expect(page.getByRole("status")).toContainText("No UEFA season saved");
  const teams = Array.from({ length: 36 }, (_, i) => ({
    id: String(i + 1),
    name: `Synthetic browser test club ${i + 1}`,
    country: `Test association ${i % 9}`,
    pot: Math.floor(i / 9) + 1,
  }));
  const season = createSeason(teams, {
    userTeamId: "1",
    season: "Browser test season",
    venue: "Test venue",
  });
  await page.getByLabel("Import UEFA season").setInputFiles({
    name: "season.json",
    mimeType: "application/json",
    buffer: Buffer.from(exportSeason(season)),
  });
  await expect(
    page.getByRole("heading", {
      name: "Browser test season · Synthetic browser test club 1",
    }),
  ).toBeVisible();
  await expect(page.locator(".ucl-hub tbody tr")).toHaveCount(36);
  await page.getByRole("tab", { name: "fixtures", exact: true }).click();
  await page.getByRole("button", { name: "Simulate other fixtures" }).click();
  await expect(
    page.locator(".ucl-hub li").filter({ hasText: "game-simulation" }),
  ).toHaveCount(17);
  await expect(
    page.locator(".ucl-hub li").filter({ hasText: "Not played" }),
  ).toHaveCount(1);
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export season" }).click();
  expect((await downloaded).suggestedFilename()).toBe(
    "ADIGUNFIFA2027-season.json",
  );
  await page.reload();
  await openHub(page);
  await page
    .getByRole("button", { name: /Browser test season.*revision 17/ })
    .click();
  await page.getByRole("tab", { name: "fixtures", exact: true }).click();
  await expect(
    page.locator(".ucl-hub li").filter({ hasText: "game-simulation" }),
  ).toHaveCount(17);
  await page.getByRole("button", { name: "Delete this season" }).click();
  await expect(page.getByRole("status")).toContainText("No UEFA season saved");
});
test("UEFA hub rejects foreign imports without creating a season", async ({
  page,
}) => {
  await installFootballFixture(page);
  await page.goto("/");
  await openHub(page);
  await page.getByLabel("Import UEFA season").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"product":"other"}'),
  });
  await expect(page.getByRole("alert")).toContainText(
    "Unsupported season file",
  );
  await expect(page.locator(".ucl-save-list button")).toHaveCount(0);
});
test("knockout hub simulates other ties while preserving the player's two legs and blocking premature advancement", async ({
  page,
}) => {
  await installFootballFixture(page);
  await page.goto("/");
  await openHub(page);
  let season: any = createSeason(
    Array.from({ length: 36 }, (_, i) => ({
      id: String(i + 1),
      name: `Synthetic knockout test club ${i + 1}`,
      country: `Test association ${i % 9}`,
      pot: Math.floor(i / 9) + 1,
    })),
    { userTeamId: "1", season: "Knockout browser test", venue: "Test venue" },
  );
  const { simulateMatchday } = await import("../../src/ucl/core.js");
  for (let i = 0; i < 8; i++)
    season = simulateMatchday(season, { includeUser: true });
  season.userTeamId = season.rounds.playoff[0].homeId;
  await page.getByLabel("Import UEFA season").setInputFiles({
    name: "knockout.json",
    mimeType: "application/json",
    buffer: Buffer.from(exportSeason(season)),
  });
  await expect(
    page.getByRole("button", { name: "Play your next fixture" }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Advance completed round" }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Simulate other knockout ties" })
    .click();
  await expect(
    page.getByRole("button", { name: "Simulate other knockout ties" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Play your next fixture" }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Advance completed round" }),
  ).toBeDisabled();
  await page.getByRole("tab", { name: "bracket", exact: true }).click();
  await expect(
    page.locator(".ucl-hub p").filter({ hasText: "Winner:" }),
  ).toHaveCount(7);
});
