import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { normalizeStandings } from "../../server/football-provider.mjs";
import { installFootballFixture } from "./real-data-fixture";
const fixture = JSON.parse(
  readFileSync(
    new URL("../fixtures/epl-standings.json", import.meta.url),
    "utf8",
  ),
);
async function openTables(page: any) {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", {
      name: "Play / select club or country",
      exact: false,
    })
    .click();
  await page.getByRole("button", { name: "Published league tables" }).click();
}
test.beforeEach(async ({ page }) => {
  await installFootballFixture(page);
  await page.route("**/api/football?**", async (route) => {
    const u = new URL(route.request().url());
    if (u.searchParams.get("action") !== "standings") return route.fallback();
    if (u.searchParams.get("league") !== "eng.1")
      return route.fulfill({
        status: 502,
        json: {
          error: "No published standings are available for this competition",
        },
      });
    await route.fulfill({
      json: {
        source: "ESPN public football data",
        retrievedAt: fixture.retrievedAt,
        data: normalizeStandings(fixture.raw),
      },
    });
  });
});
test("published source table renders all teams and clears when the competition changes", async ({
  page,
}) => {
  await openTables(page);
  const table = page.getByRole("table");
  await expect(table.getByRole("row")).toHaveCount(21);
  const arsenal = table
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: /Arsenal/ }) });
  await expect(arsenal.getByRole("cell").last()).toHaveText("34");
  await expect(arsenal).toContainText("Champions League");
  await expect(
    page.getByText(
      /Published provider standings, separate from your game saves/,
    ),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: /Competition/ })
    .selectOption("nga.1");
  await expect(page.getByRole("alert")).toContainText("No published standings");
  await expect(table).toHaveCount(0);
  await page
    .getByRole("combobox", { name: /Competition/ })
    .selectOption("eng.1");
  await expect(table.getByRole("row")).toHaveCount(21);
  await page
    .getByRole("button", { name: "Team selection", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Play selected real teams" }),
  ).toBeEnabled();
});
test("table recovers from a provider error through Retry", async ({ page }) => {
  let first = true;
  await page.route("**/api/football?**", async (route) => {
    if (
      new URL(route.request().url()).searchParams.get("action") !==
        "standings" ||
      !first
    )
      return route.fallback();
    first = false;
    await route.fulfill({
      status: 502,
      json: { error: "Football provider returned HTTP 503" },
    });
  });
  await openTables(page);
  await expect(page.getByRole("alert")).toContainText("HTTP 503");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(21);
  await expect(page.getByRole("alert")).toHaveCount(0);
});
test("phone table scrolls within the branded panel without widening the viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openTables(page);
  await expect(page.getByRole("table")).toBeVisible();
  const sizes = await page.locator(".world-table-scroll").evaluate((e) => ({
    content: e.scrollWidth,
    width: e.clientWidth,
    document: document.documentElement.scrollWidth,
    viewport: innerWidth,
  }));
  expect(sizes.content).toBeGreaterThan(sizes.width);
  expect(sizes.document).toBeLessThanOrEqual(sizes.viewport);
});
