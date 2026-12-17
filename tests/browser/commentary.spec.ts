import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";
test("native commentary reports actual browser voice capability and starts disabled", async ({
  page,
}) => {
  test.setTimeout(150000);
  await installFootballFixture(page);
  await page.goto("/football/?selection=real");
  await expect
    .poll(() => page.evaluate(() => !!(window as any).adigunMatch))
    .toBe(true);
  await page.getByLabel("Pause match").click();
  const capability = await page.evaluate(() => ({
    actual: !!window.speechSynthesis
      ?.getVoices()
      .some((v) => /^en(?:[-_]|$)/i.test(v.lang)),
    reported: (window as any).adigunMatch.snapshot().commentary,
  }));
  expect(capability.reported.available).toBe(capability.actual);
  expect(capability.reported.enabled).toBe(false);
  const button = page.locator("#commentary-toggle");
  if (capability.actual) {
    await expect(button).toBeEnabled();
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "false");
  } else {
    await expect(button).toBeDisabled();
    await expect(page.locator("#commentary-status")).toContainText(
      "No English speech voice",
    );
  }
  await page.locator("#resume").click();
  await expect(page.locator("#pause")).not.toBeVisible();
});
