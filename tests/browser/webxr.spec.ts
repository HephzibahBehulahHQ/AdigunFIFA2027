import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";
test.setTimeout(180000);
test.beforeEach(async ({ page }) => installFootballFixture(page));
async function openNativePause(page: any) {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", {
      name: "Play / select club or country",
      exact: false,
    })
    .click();
  await page.getByRole("button", { name: "Play selected real teams" }).click();
  const frame = page.frameLocator(".match-frame");
  await expect
    .poll(() =>
      frame.locator("body").evaluate(() => !!(window as any).adigunMatch),
    )
    .toBe(true);
  if (!(await frame.locator("#pause").isVisible()))
    await frame.locator("#menu").click();
  await expect(frame.locator("#pause")).toBeVisible();
  return frame;
}
test("actual unsupported WebXR capability disables headset entry and preserves native gameplay", async ({
  page,
}) => {
  const frame = await openNativePause(page);
  await expect(frame.locator("#vr-status")).toContainText("unavailable");
  await expect(frame.locator("#vr-enter")).toBeDisabled();
  const state = await frame
    .locator("body")
    .evaluate(() => (window as any).adigunMatch.snapshot());
  expect(state.vr.supported).toBe(false);
  expect(state.vr.presenting).toBe(false);
  await frame.locator("#resume").click();
  await expect(frame.locator("#pause")).not.toBeVisible();
  await expect
    .poll(() =>
      frame
        .locator("body")
        .evaluate(() => (window as any).adigunMatch.snapshot().time),
    )
    .toBeGreaterThan(state.time);
});
test("device changes refresh availability and denied immersive requests never claim an active headset", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (window === window.top) return;
    const device: any = new EventTarget();
    device.supported = false;
    device.calls = [];
    device.isSessionSupported = async () => device.supported;
    device.requestSession = async (mode: any, options: any) => {
      device.calls.push({ mode, options });
      throw new DOMException(
        "Headset request denied for this check",
        "NotAllowedError",
      );
    };
    Object.defineProperty(navigator, "xr", {
      configurable: true,
      value: device,
    });
    (window as any).xrTestDevice = device;
  });
  const frame = await openNativePause(page);
  await expect(frame.locator("#vr-enter")).toBeDisabled();
  await frame.locator("body").evaluate(() => {
    const d = (window as any).xrTestDevice;
    d.supported = true;
    d.dispatchEvent(new Event("devicechange"));
  });
  await expect(frame.locator("#vr-enter")).toBeEnabled();
  await frame.locator("#vr-view").selectOption("follow");
  await frame.locator("#vr-enter").click();
  await expect(frame.locator("#vr-status")).toContainText(
    "Headset request denied",
  );
  const result = await frame.locator("body").evaluate(() => ({
    state: (window as any).adigunMatch.snapshot(),
    calls: (window as any).xrTestDevice.calls,
  }));
  expect(result.calls).toHaveLength(1);
  expect(result.calls[0].mode).toBe("immersive-vr");
  expect(result.calls[0].options.requiredFeatures).toContain("local-floor");
  expect(result.state.vr.presenting).toBe(false);
  expect(result.state.paused).toBe(true);
  expect(result.state.vr.view).toBe("follow");
  await frame.locator("#resume").click();
  await expect(frame.locator("#pause")).not.toBeVisible();
});
