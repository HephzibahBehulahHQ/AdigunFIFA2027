import { test, expect } from "@playwright/test";
import { installFootballFixture, realSelection } from "./real-data-fixture";
for (const viewport of [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
])
  test(`actual football GLB rigs load with independent skeletons at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    test.setTimeout(150000);
    await page.setViewportSize(viewport);
    await installFootballFixture(page);
    await page.goto("/football/?selection=real");
    await expect
      .poll(
        () =>
          page.evaluate(
            () => (window as any).adigunMatch?.snapshot().characters?.status,
          ),
        { timeout: 60000 },
      )
      .toBe("ready");
    const a = await page.evaluate(
      () => (window as any).adigunMatch.snapshot().characters,
    );
    expect(a.loaded).toBe(22);
    for (let i = 0; i < 11; i++) {
      const metres = realSelection.home.lineup[i].heightCm / 100;
      expect(a.playerHeights[i].sourceMetres).toBeCloseTo(metres, 5);
      expect(a.playerHeights[i].neutralMetres).toBeCloseTo(metres, 4);
    }
    expect(
      new Set(a.playerHeights.slice(0, 11).map((p: any) => p.sourceMetres))
        .size,
    ).toBeGreaterThan(3);
    expect(a.playerHeights[11].sourceMetres).toBeNull();
    expect(a.independentSkeletons).toBe(22);
    expect(a.bones).toBeGreaterThanOrEqual(22 * 60);
    expect(a.skinnedMeshes).toBeGreaterThanOrEqual(22);
    expect(a.model).toBe(
      viewport.width < 700
        ? "football-player-mobile.glb"
        : "football-player.glb",
    );
    for (const key of ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"]) {
      const before = await page.evaluate(() =>
        (window as any).adigunMatch.snapshot(),
      );
      await page.keyboard.down(key);
      await page.waitForTimeout(500);
      const after = await page.evaluate(() =>
        (window as any).adigunMatch.snapshot(),
      );
      await page.keyboard.up(key);
      expect(after.controlled).toBe(before.controlled);
      const id = after.controlled,
        dx = after.players[id].x - before.players[id].x,
        dz = after.players[id].z - before.players[id].z,
        distance = Math.hypot(dx, dz),
        front = after.characters.facing[id];
      expect(distance).toBeGreaterThan(0.05);
      // Camera-relative steering and contact separation can curve the sampled
      // path. Verify the rendered anatomical front against the instantaneous
      // simulation heading, rather than treating a half-second chord as heading.
      const heading = after.players[id].angle;
      expect(
        front.x * Math.sin(heading) + front.z * Math.cos(heading),
      ).toBeGreaterThan(0.999);
      expect((front.x * dx + front.z * dz) / distance).toBeGreaterThan(0);
    }
    const cadence = () =>
      page.evaluate(() => {
        const state = (window as any).adigunMatch.snapshot();
        return state.characters.strideCycles[state.controlled];
      });
    await page.keyboard.down("ArrowRight");
    try {
      await expect.poll(cadence, { timeout: 15000 }).toBeGreaterThan(1.6);
      await page.keyboard.down("Shift");
      await expect.poll(cadence, { timeout: 15000 }).toBeGreaterThan(2);
    } finally {
      await page.keyboard.up("Shift");
      await page.keyboard.up("ArrowRight");
    }
    const b = await page.evaluate(
      () => (window as any).adigunMatch.snapshot().characters,
    );
    expect(b.animationTime).toBeGreaterThan(a.animationTime);
    if (viewport.width > 700) {
      await page.keyboard.press("c");
      await page.keyboard.press("c");
      await expect
        .poll(() =>
          page.evaluate(
            () => (window as any).adigunMatch.snapshot().camera.mode,
          ),
        )
        .toBe(2);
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
      path: `test-results/football-rigs-${viewport.width}.png`,
    });
    await page.getByLabel("Pause match").click();
    const paused = await page.evaluate(
      () => (window as any).adigunMatch.snapshot().characters.animationTime,
    );
    const paintBefore = await page.evaluate(() => ({
      draws: (window as any).adigunMatch.snapshot().renderedFrames,
      at: performance.now(),
    }));
    await page.waitForTimeout(1000);
    const paintAfter = await page.evaluate(() => ({
      draws: (window as any).adigunMatch.snapshot().renderedFrames,
      at: performance.now(),
    }));
    // A stable paused scene leaves rendering time for native controls.
    expect(paintAfter.draws - paintBefore.draws).toBeLessThanOrEqual(1);
    expect(
      await page.evaluate(
        () => (window as any).adigunMatch.snapshot().characters.animationTime,
      ),
    ).toBe(paused);
  });
test("a corrupt character asset fails integrity checks and reports actual loading failure", async ({
  page,
}) => {
  await installFootballFixture(page);
  await page.route("**/football/characters/manifest.json", async (route) => {
    const response = await route.fetch(),
      data = await response.json();
    for (const m of data.models) m.sha256 = "0".repeat(64);
    await route.fulfill({ json: data });
  });
  await page.goto("/football/?selection=real");
  await expect
    .poll(
      () =>
        page.evaluate(
          () => (window as any).adigunMatch?.snapshot().characters?.status,
        ),
      { timeout: 60000 },
    )
    .toBe("error");
  expect(
    await page.evaluate(
      () => (window as any).adigunMatch.snapshot().characters.loaded,
    ),
  ).toBe(0);
  await expect(page.locator("#model-status")).toContainText(
    "Player models failed to load",
  );
});
