import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";

async function open(page: any) {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", { name: "Match library", exact: false })
    .click();
  await page
    .getByRole("button", { name: "Watch real football highlights" })
    .click();
}

for (const mobile of [false, true]) {
  test.describe(mobile ? "phone highlights" : "desktop highlights", () => {
    test.use({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1280, height: 800 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    test("real recordings load on selection with working replay, slow playback and source credits", async ({
      page,
    }) => {
      await installFootballFixture(page);
      const requests: string[] = [];
      page.on("request", (request) => {
        if (/\/highlights\/.*\.mp4/.test(request.url()))
          requests.push(request.url());
      });
      await open(page);
      await expect(page.locator(".highlight-card")).toHaveCount(10);
      expect(requests).toHaveLength(0);
      await page.getByLabel("Search highlights").fill("genclerbirligi");
      await expect(page.locator(".highlight-card")).toHaveCount(1);
      await expect(page.locator(".highlight-card")).toContainText("2025-08-09");
      await page
        .getByLabel("Archive year", { exact: true })
        .selectOption("2022");
      await expect(
        page.getByText("No licensed highlights match these filters."),
      ).toBeVisible();
      await page.getByRole("button", { name: "Clear filters" }).click();
      await page.getByRole("button", { name: "Next archive year" }).focus();
      await page.keyboard.press("Enter");
      await expect(
        page.getByLabel("Archive year", { exact: true }),
      ).toHaveValue("2026");
      await expect(page.locator(".highlight-card")).toHaveCount(1);
      await page.getByRole("button", { name: "Clear filters" }).click();
      await page
        .locator(".highlight-card")
        .filter({ hasText: "Shkëndija" })
        .click();
      const player = page.getByRole("article", { name: "Selected highlight" });
      const video = player.locator("video");
      await expect
        .poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState))
        .toBeGreaterThanOrEqual(2);
      await expect
        .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
        .toBeGreaterThan(0.2);
      expect(
        await video.evaluate((v: HTMLVideoElement) => [
          v.videoWidth,
          v.videoHeight,
        ]),
      ).toEqual([1280, 720]);
      await player
        .getByRole("button", { name: "Pause highlight", exact: true })
        .click();
      expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(
        true,
      );
      await video.evaluate((v: HTMLVideoElement) => {
        v.currentTime = 2;
      });
      await player.getByRole("button", { name: "Forward 5 seconds" }).click();
      await expect
        .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
        .toBeCloseTo(7, 0);
      await player.getByRole("button", { name: "Back 5 seconds" }).click();
      await expect
        .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
        .toBeCloseTo(2, 0);
      await player.getByRole("button", { name: "Playback speed: 1×" }).click();
      expect(
        await video.evaluate((v: HTMLVideoElement) => v.playbackRate),
      ).toBe(0.5);
      await player.getByRole("button", { name: "Replay highlight" }).focus();
      await page.keyboard.press("Enter");
      await expect
        .poll(() =>
          video.evaluate(
            (v: HTMLVideoElement) => !v.paused && v.currentTime < 2,
          ),
        )
        .toBe(true);
      await expect(
        player.getByRole("link", { name: "Original recording", exact: true }),
      ).toHaveAttribute(
        "href",
        /commons.wikimedia.org\/wiki\/File:Samsunspor-Shk/,
      );
      await expect(
        player.getByRole("link", { name: "CC BY-SA 4.0", exact: true }),
      ).toHaveAttribute(
        "href",
        "https://creativecommons.org/licenses/by-sa/4.0/",
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: `test-results/highlights-${mobile ? "phone" : "desktop"}.png`,
      });
      await page.getByLabel("Close submenu").click();
      await expect(page.locator(".highlight-player video")).toHaveCount(0);
      await expect(page.locator(".opening-option")).toHaveCount(6);
    });
  });
}

test("highlight catalogue and recording failures stay honest and recover on retry", async ({
  page,
}) => {
  await installFootballFixture(page);
  await page.route("**/football/highlights/manifest.json", (route) =>
    route.fulfill({ status: 503, body: "Unavailable" }),
  );
  await open(page);
  await expect(page.getByRole("alert")).toContainText("could not be loaded");
  await expect(page.locator(".highlight-card")).toHaveCount(0);
  await page.unroute("**/football/highlights/manifest.json");
  await page.getByRole("button", { name: "Retry highlights" }).click();
  await expect(page.locator(".highlight-card")).toHaveCount(10);
  await page.route("**/football/highlights/*.mp4", (route) => route.abort());
  await page.locator(".highlight-card").first().click();
  const player = page.getByRole("article", { name: "Selected highlight" });
  await expect(player.getByRole("alert")).toContainText("could not be loaded");
  await page.unroute("**/football/highlights/*.mp4");
  await player.getByRole("button", { name: "Retry recording" }).click();
  await expect
    .poll(() =>
      player.locator("video").evaluate((v: HTMLVideoElement) => v.readyState),
    )
    .toBeGreaterThanOrEqual(2);
  await expect(player.getByRole("alert")).toHaveCount(0);
});

test("every distributed archive recording actually decodes and plays in the browser", async ({
  page,
}) => {
  await installFootballFixture(page);
  await open(page);
  const cards = page.locator(".highlight-card");
  await expect(cards).toHaveCount(10);
  for (let index = 0; index < 10; index++) {
    await cards.nth(index).click();
    const video = page.locator(".highlight-player video");
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState))
      .toBeGreaterThanOrEqual(2);
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
      .toBeGreaterThan(0.1);
    expect(
      await video.evaluate((v: HTMLVideoElement) => [
        v.videoWidth,
        v.videoHeight,
      ]),
    ).toEqual([1280, 720]);
    await expect(page.locator(".highlight-player [role=alert]")).toHaveCount(0);
  }
});
