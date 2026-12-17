import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";
test("native weather changes precipitation, survives continuation and restores clear conditions", async ({
  page,
}) => {
  test.setTimeout(180000);
  await installFootballFixture(page);
  await page.goto("/football/?selection=real");
  await expect
    .poll(() => page.evaluate(() => !!(window as any).adigunMatch))
    .toBe(true);
  if (!(await page.locator("#pause").isVisible()))
    await page.getByLabel("Pause match").click();
  const weather = page.getByLabel("Match weather", { exact: true });
  await weather.selectOption("rain");
  const state = () =>
    page.evaluate(() => (window as any).adigunMatch?.snapshot().weather);
  expect((await state()).weather).toBe("rain");
  expect((await state()).precipitationVisible).toBe(true);
  const saved = await page.evaluate(() =>
    JSON.parse(
      localStorage.getItem("adigunfifa2027:active-match:v1") || "null",
    ),
  );
  expect(saved.weather).toBe("rain");
  await page.goto("/football/?selection=real&resume=1");
  await expect.poll(async () => (await state())?.weather).toBe("rain");
  if (!(await page.locator("#pause").isVisible()))
    await page.getByLabel("Pause match").click();
  await weather.selectOption("winter");
  expect((await state()).particles).toBe(900);
  expect((await state()).weather).toBe("winter");
  await page.locator("#resume").click();
  const ticks = (await state()).ticks;
  await expect.poll(async () => (await state()).ticks).toBeGreaterThan(ticks);
  if (!(await page.locator("#pause").isVisible()))
    await page.getByLabel("Pause match").click();
  await weather.selectOption("summer");
  expect((await state()).precipitationVisible).toBe(false);
  await page.screenshot({ path: "test-results/weather-controls.png" });
});
