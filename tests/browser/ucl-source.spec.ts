import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { installFootballFixture } from "./real-data-fixture";
const roster = (id: string) =>
  JSON.parse(
    readFileSync(
      new URL(`../fixtures/ucl-roster-${id}.json`, import.meta.url),
      "utf8",
    ),
  );
async function openHub(page: any) {
  await page
    .getByRole("button", { name: "Match library", exact: false })
    .click();
  await page
    .getByRole("button", { name: "UEFA season hub · saved campaigns" })
    .click();
}
for (const viewport of [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
])
  test(`source-backed campaign creates, persists and launches actual Napoli-Arsenal squads at ${viewport.width}`, async ({
    page,
  }) => {
    test.setTimeout(240000);
    await page.setViewportSize(viewport);
    await installFootballFixture(page);
    await page.route("**/api/football?**", async (route) => {
      const u = new URL(route.request().url());
      const id = u.searchParams.get("team");
      if (
        u.searchParams.get("action") === "teams" &&
        u.searchParams.get("league") === "uefa.champions"
      ) {
        await route.fulfill({
          json: JSON.parse(
            readFileSync(
              new URL("../fixtures/ucl-teams.json", import.meta.url),
              "utf8",
            ),
          ),
        });
        return;
      }
      if (
        u.searchParams.get("action") === "roster" &&
        u.searchParams.get("league") === "uefa.champions" &&
        ["359", "114"].includes(id || "")
      )
        await route.fulfill({ json: roster(id!) });
      else await route.fallback();
    });
    await page.goto("/");
    await openHub(page);
    const club = page.getByLabel("Campaign club", { exact: true });
    await expect(club.locator("option")).toHaveCount(36);
    await page.getByLabel("Next campaign club").click();
    await expect(club).not.toHaveValue("359");
    await page.getByLabel("Previous campaign club").focus();
    await page.keyboard.press("Enter");
    await expect(club).toHaveValue("359");
    await page
      .getByRole("button", { name: "Create 2026–27 game campaign" })
      .click();
    await expect(
      page.getByRole("heading", { name: "2026–27 · Arsenal", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".ucl-hub tbody tr")).toHaveCount(36);
    await expect(
      page.getByText("Estadio Metropolitano", { exact: false }).first(),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.reload();
    await openHub(page);
    await page
      .getByRole("button", { name: /2026–27.*Arsenal.*revision 0/ })
      .click();
    await expect(
      page.getByRole("heading", { name: "2026–27 · Arsenal", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Play your next fixture", exact: true })
      .click();
    await expect(page.locator(".match-frame")).toBeVisible({ timeout: 30000 });
    const frame = page.frameLocator(".match-frame");
    const state = () =>
      frame
        .locator("body")
        .evaluate(() => (window as any).adigunMatch?.snapshot());
    await expect
      .poll(async () => (await state())?.characters?.loaded, { timeout: 90000 })
      .toBe(22);
    const selection = await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem("adigunfifa2027:real-match")!),
    );
    expect(selection.home.id).toBe("114");
    expect(selection.away.id).toBe("359");
    expect(selection.controlledTeam).toBe(1);
    expect(selection.seasons).toEqual([
      "2026-27 UEFA Champions League",
      "2026-27 UEFA Champions League",
    ]);
    expect((await state()).controlled).toBeGreaterThanOrEqual(11);
    expect((await state()).characters.kitPalettes[1].sourceCompetition).toBe(
      "eng.1",
    );
    expect((await state()).characters.uniformColors[12].shorts).toBe("ffffff");
    expect((await state()).players.map((p: any) => p.externalId)).toEqual(
      [...selection.home.lineup, ...selection.away.lineup].map(
        (p: any) => p.id,
      ),
    );
  });
