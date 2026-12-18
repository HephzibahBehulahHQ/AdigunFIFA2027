import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { installFootballFixture } from "./real-data-fixture";
async function openSquads(page: any) {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", {
      name: "Play / select club or country",
      exact: false,
    })
    .click();
}
for (const width of [1280, 390])
  test(`real-player portraits follow sourced squads into the native match at ${width}`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 720 });
    await installFootballFixture(page);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await openSquads(page);
    const saka = page.getByRole("img", {
      name: "Portrait of Bukayo Saka",
      exact: true,
    });
    await expect(saka).toBeVisible();
    expect(
      await saka.evaluate((e: HTMLImageElement) => [
        e.naturalWidth,
        e.naturalHeight,
      ]),
    ).toEqual([320, 400]);
    await expect(
      page.getByRole("link", { name: "Portrait credits" }),
    ).toHaveCount(2);
    await page
      .getByRole("button", { name: "Play selected real teams" })
      .click();
    const frame = page.frameLocator(".match-frame");
    const snapshot = () =>
      frame
        .locator("body")
        .evaluate(() => (window as any).adigunMatch?.snapshot());
    await expect
      .poll(async () => (await snapshot())?.portrait.status, { timeout: 90000 })
      .toBe("ready");
    await expect
      .poll(async () => (await snapshot())?.characters.loaded, {
        timeout: 90000,
      })
      .toBe(22);
    const state = await snapshot();
    const controlled = state.players[state.controlled];
    expect(state.portrait.displayedId).toBe(controlled.externalId);
    expect(state.portrait.selectedId).toBe(controlled.externalId);
    await expect(frame.locator("#player-portrait")).toHaveAttribute(
      "alt",
      `Portrait of ${controlled.name}`,
    );
    if (width === 390) {
      const card = await frame.locator(".player-card").boundingBox();
      const radar = await frame.locator("#radar").boundingBox();
      expect(card!.x + card!.width).toBeLessThan(radar!.x);
    }
    await page.screenshot({
      path: `test-results/player-portraits-${width}.png`,
    });
    await frame.getByLabel("Pause match").click();
    await expect(
      frame.getByRole("link", { name: "Player portrait credits" }),
    ).toHaveAttribute("href", "/licenses/player-portraits.md");
    expect(errors).toEqual([]);
  });
test("wrong portrait bytes are rejected while gameplay controls remain usable", async ({
  page,
}) => {
  test.setTimeout(120000);
  await installFootballFixture(page);
  await page.route("**/football/portraits/258906.webp", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/webp",
      body: readFileSync("public/football/portraits/280555.webp"),
    }),
  );
  await page.goto("/football/?selection=real");
  const state = () =>
    page.evaluate(() => (window as any).adigunMatch?.snapshot());
  await expect
    .poll(async () => (await state())?.portrait.status, { timeout: 90000 })
    .toBe("error");
  expect((await state()).portrait.error).toContain("integrity");
  await expect(page.locator("#player-portrait")).not.toBeVisible();
  await expect(page.locator("#player")).toContainText("GYÖKERES");
  await page.getByLabel("Pause match").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
test("rapid squad changes never display a previous squad’s delayed portraits", async ({
  page,
}) => {
  await installFootballFixture(page);
  let requested = false;
  await page.route("**/football/portraits/*.webp", async (route) => {
    requested = true;
    await new Promise((r) => setTimeout(r, 400));
    await route.continue();
  });
  await openSquads(page);
  await expect.poll(() => requested).toBe(true);
  await page.getByLabel("Home team", { exact: true }).selectOption("363");
  await expect(page.locator(".world-roster img:not([hidden])")).toHaveCount(0);
  await page.waitForTimeout(600);
  await expect(page.locator(".world-roster img:not([hidden])")).toHaveCount(0);
  await page.getByLabel("Home team", { exact: true }).selectOption("359");
  await expect(
    page.getByRole("img", { name: "Portrait of Bukayo Saka", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".world-roster img:not([hidden])")).toHaveCount(4);
});
