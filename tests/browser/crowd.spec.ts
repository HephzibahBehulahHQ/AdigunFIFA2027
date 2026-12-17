import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";
test("real licensed stadium media decodes only after enable and pauses with the native match", async ({
  page,
}) => {
  test.setTimeout(180000);
  await installFootballFixture(page);
  await page.goto("/football/?selection=real");
  const state = () =>
    page.evaluate(() => (window as any).adigunMatch?.snapshot().crowd);
  await expect.poll(async () => !!(await state())).toBe(true);
  expect((await state()).playing).toBe(false);
  expect((await state()).currentTime).toBe(0);
  if (!(await page.locator("#pause").isVisible()))
    await page.getByLabel("Pause match").click();
  await page
    .getByRole("button", { name: "Enable stadium crowd", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: "Recording: Gregor Quendel · CC BY 4.0" }),
  ).toHaveAttribute("href", "/licenses/crowd-audio.md");
  await page.locator("#resume").click();
  await expect
    .poll(async () => (await state()).playing, { timeout: 30000 })
    .toBe(true);
  await expect
    .poll(async () => (await state()).currentTime)
    .toBeGreaterThan(0.1);
  expect((await state()).readyState).toBeGreaterThanOrEqual(2);
  await page.getByLabel("Pause match").click();
  await expect.poll(async () => (await state()).playing).toBe(false);
  await page
    .getByRole("button", { name: "Disable stadium crowd", exact: true })
    .click();
  expect((await state()).enabled).toBe(false);
});
