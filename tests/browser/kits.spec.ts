import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";
for (const viewport of [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
])
  test(`season-matched kit patterns and actual uniform materials load at ${viewport.width}`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    await page.setViewportSize(viewport);
    await installFootballFixture(page);
    await page.goto("/football/?selection=real");
    await expect
      .poll(
        () =>
          page.evaluate(
            () => (window as any).adigunMatch?.snapshot().characters?.loaded,
          ),
        { timeout: 90000 },
      )
      .toBe(22);
    const characters = await page.evaluate(
      () => (window as any).adigunMatch.snapshot().characters,
    );
    expect(characters.kitPalettes[0].season).toBe("2026-27");
    expect(characters.kitPalettes[0].patternsLoaded).toBeGreaterThan(0);
    expect(characters.kitPalettes[1].patternsLoaded).toBeGreaterThan(0);
    expect(characters.uniformColors[1].shorts).toBe("ffffff");
    expect(characters.uniformColors[1].socks).toBe("f00000");
    expect(JSON.stringify(characters.kitPalettes)).not.toContain("data:image");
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
      path: `test-results/sourced-kits-${viewport.width}.png`,
    });
    await page.getByLabel("Pause match").click();
    await expect(
      page.getByRole("link", {
        name: "Kit colour/pattern sources and coverage",
      }),
    ).toHaveAttribute("href", "/licenses/kit-sources.md");
  });
