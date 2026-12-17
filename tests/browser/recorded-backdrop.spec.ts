import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";

for (const mobile of [false, true]) {
  test.describe(
    mobile ? "phone recorded opening" : "desktop recorded opening",
    () => {
      test.use({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1280, height: 800 },
        hasTouch: mobile,
        isMobile: mobile,
      });
      test("licensed real match plays, loops and persists across the original menu", async ({
        page,
      }) => {
        await installFootballFixture(page);
        await page.goto("/");
        const video = page.locator("video.stadium-backdrop");
        await expect
          .poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState))
          .toBeGreaterThanOrEqual(2);
        const state = await video.evaluate((v: HTMLVideoElement) => ({
          muted: v.muted,
          loop: v.loop,
          inline: v.playsInline,
          width: v.videoWidth,
          height: v.videoHeight,
          time: v.currentTime,
        }));
        expect(state).toMatchObject({
          muted: true,
          loop: true,
          inline: true,
          width: 1280,
          height: 720,
        });
        await expect(page.locator("iframe.stadium-backdrop")).toHaveCount(0);
        await expect
          .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
          .toBeGreaterThan(state.time + 0.5);
        const frame = () =>
          video.evaluate((v: HTMLVideoElement) => {
            const canvas = document.createElement("canvas");
            canvas.width = 160;
            canvas.height = 90;
            const context = canvas.getContext("2d")!;
            context.drawImage(v, 0, 0, 160, 90);
            return canvas.toDataURL();
          });
        const first = await frame();
        await expect.poll(frame).not.toBe(first);
        await video.evaluate((v: HTMLVideoElement) => {
          v.dataset.persistent = "real-football";
          v.currentTime = 7;
        });
        await page
          .getByRole("navigation", { name: "Football opening menu" })
          .getByRole("button", { name: "Match library", exact: false })
          .click();
        await expect(video).toHaveAttribute("data-persistent", "real-football");
        await expect
          .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
          .toBeGreaterThan(7);
        await page.getByLabel("Close submenu").click();
        await expect(page.locator(".opening-option")).toHaveCount(6);
        await video.evaluate((v: HTMLVideoElement) => {
          v.currentTime = v.duration - 0.25;
        });
        await expect
          .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
          .toBeLessThan(5);
        const credit = page.getByRole("link", {
          name: "REAL MATCH FOOTAGE · CREDITS",
        });
        await expect(credit).toBeVisible();
        await expect(credit).toHaveAttribute(
          "href",
          "/licenses/match-footage.html",
        );
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page.screenshot({
          path: `test-results/recorded-opening-${mobile ? "phone" : "desktop"}.png`,
        });
        const credits = await page.request.get("/licenses/match-footage.html");
        expect(credits.ok()).toBe(true);
        expect(await credits.text()).toContain(
          "Creative Commons Attribution-ShareAlike 4.0",
        );
      });
    },
  );
}
