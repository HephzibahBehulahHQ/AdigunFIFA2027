import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";
for (const viewport of [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
])
  test(`sourced turf loads actual maps and switches snow coverage at ${viewport.width}`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    await page.setViewportSize(viewport);
    await installFootballFixture(page);
    await page.goto("/football/?selection=real");
    const state = () =>
      page.evaluate(() => (window as any).adigunMatch?.snapshot().pitchSurface);
    await expect
      .poll(async () => (await state())?.status, { timeout: 60000 })
      .toBe("ready");
    const turf = await state();
    expect(turf.visible).toBe(true);
    expect(turf.colorMap).toBe(true);
    expect(turf.normalMap).toBe(true);
    expect(turf.roughnessMap).toBe(true);
    expect(turf.normalScale[1]).toBeLessThan(0);
    expect(turf.repeat[0]).toBeCloseTo(75, 5);
    await expect
      .poll(
        () =>
          page.evaluate(
            () => (window as any).adigunMatch.snapshot().characters?.loaded,
          ),
        { timeout: 90000 },
      )
      .toBe(22);
    if (viewport.width > 700) {
      await page.keyboard.press("c");
      await page.keyboard.press("c");
      await expect
        .poll(
          () =>
            page.evaluate(
              () => (window as any).adigunMatch.snapshot().camera.position[1],
            ),
          { timeout: 20000 },
        )
        .toBeLessThan(3.5);
    }
    await page.screenshot({
      path: `test-results/pitch-surface-${viewport.width}.png`,
    });
    await page.getByLabel("Pause match").click();
    const weather = page.getByLabel("Match weather", { exact: true });
    await weather.selectOption("winter");
    expect((await state()).colorMap).toBe(false);
    expect((await state()).normalMap).toBe(true);
    await weather.selectOption("rain");
    expect((await state()).colorMap).toBe(true);
    expect((await state()).roughness).toBeLessThan(turf.roughness);
    await weather.selectOption("summer");
    expect((await state()).roughness).toBe(turf.roughness);
  });
test("corrupt turf assets fail integrity checks and leave the existing pitch visible", async ({
  page,
}) => {
  await installFootballFixture(page);
  await page.route("**/football/materials/turf/normal.jpg", (route) =>
    route.fulfill({
      status: 200,
      body: "corrupt material",
      contentType: "image/jpeg",
    }),
  );
  await page.goto("/football/?selection=real");
  const state = () =>
    page.evaluate(() => (window as any).adigunMatch?.snapshot().pitchSurface);
  await expect
    .poll(async () => (await state())?.status, { timeout: 60000 })
    .toBe("error");
  expect((await state()).error).toContain("integrity mismatch");
  expect((await state()).visible).toBe(false);
  expect((await state()).maps).toEqual([]);
  await expect(page.locator("#pitch")).toBeVisible();
});
