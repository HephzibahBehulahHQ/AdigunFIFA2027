import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";
test.use({ video: "on" });
test("opening backdrop shows an advancing 22-human football match behind unchanged persistent menus", async ({
  page,
}) => {
  test.setTimeout(180000);
  await installFootballFixture(page);
  await page.route("**/football/footage/*.mp4", (route) => route.abort());
  await page.goto("/");
  const frame = page.frameLocator("iframe.stadium-backdrop");
  await expect
    .poll(
      () =>
        frame
          .locator("body")
          .evaluate(
            () => (window as any).adigunMatch?.snapshot().characters?.loaded,
          ),
      { timeout: 90000 },
    )
    .toBe(22);
  const before = await frame
    .locator("body")
    .evaluate(() => (window as any).adigunMatch.snapshot());
  expect(before.characters.visibleActors).toBe(22);
  expect(before.characters.model).toBe("football-player-mobile.glb");
  expect(before.players.every((p: any) => p.externalId && p.name)).toBe(true);
  await page.waitForTimeout(1500);
  const after = await frame
    .locator("body")
    .evaluate(() => (window as any).adigunMatch.snapshot());
  expect(after.time).toBeGreaterThan(before.time);
  expect(after.characters.animationTime).toBeGreaterThan(
    before.characters.animationTime,
  );
  expect(
    after.players.some(
      (p: any, i: number) =>
        Math.hypot(p.x - before.players[i].x, p.z - before.players[i].z) > 0.1,
    ),
  ).toBe(true);
  expect(after.camera.position).not.toEqual(before.camera.position);
  await expect(page.locator(".opening-option")).toHaveCount(6);
  await page.screenshot({ path: "test-results/continuous-football-root.png" });
  await page
    .locator(".stadium-backdrop")
    .evaluate((e) => e.setAttribute("data-persistent", "moving-match"));
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", { name: "Match library", exact: false })
    .click();
  await expect(page.locator(".stadium-backdrop")).toHaveAttribute(
    "data-persistent",
    "moving-match",
  );
  const continued = await frame
    .locator("body")
    .evaluate(() => (window as any).adigunMatch.snapshot().time);
  expect(continued).toBeGreaterThanOrEqual(after.time);
  await page.screenshot({
    path: "test-results/continuous-football-opening.png",
  });
});
