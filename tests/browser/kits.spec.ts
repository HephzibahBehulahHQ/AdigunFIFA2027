import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";
import { readFileSync } from "node:fs";
const europeanSelection = JSON.parse(
  readFileSync(
    new URL("../fixtures/european-kit-match.json", import.meta.url),
    "utf8",
  ),
);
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
    expect(characters.goalkeeperKits[0]).toMatchObject({
      shirt: "#16AD6C",
      variant: 5,
      loaded: 5,
    });
    expect(characters.uniformColors[0]).toMatchObject({
      shorts: "118855",
      socks: "118855",
      shortsPattern: true,
      socksPattern: true,
    });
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

for (const width of [1280, 390])
  test(`German and French sourced strips render in a European match at ${width}`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 720 });
    await page.addInitScript((selection) => {
      sessionStorage.setItem(
        "adigunfifa2027:real-match",
        JSON.stringify(selection),
      );
    }, europeanSelection);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/football/?selection=real");
    const state = () =>
      page.evaluate(() => (window as any).adigunMatch?.snapshot());
    await expect
      .poll(async () => (await state())?.characters.loaded, { timeout: 90000 })
      .toBe(22);
    const match = await state();
    expect(
      match.characters.kitPalettes.map((p: any) => p.sourceCompetition),
    ).toEqual(["ger.1", "fra.1"]);
    for (const palette of match.characters.kitPalettes) {
      expect(palette.season).toBe("2026-27");
      expect(palette.patternsLoaded).toBe(3);
      expect(palette.source.url).toMatch(/oldid=\d+/);
    }
    expect(match.characters.uniformColors[1]).toMatchObject({
      shorts: "ff0000",
      socks: "ff0000",
    });
    expect(match.characters.uniformColors[12]).toMatchObject({
      shorts: "0000cc",
      socks: "0000cc",
    });
    expect(match.players.map((p: any) => p.externalId)).toEqual(
      [...europeanSelection.home.lineup, ...europeanSelection.away.lineup].map(
        (p: any) => p.id,
      ),
    );
    if (width === 1280) {
      await page.keyboard.press("c");
      await page.keyboard.press("c");
      await expect
        .poll(async () => (await state()).camera.position[1], {
          timeout: 20000,
        })
        .toBeLessThan(3.5);
    }
    await page.screenshot({ path: `test-results/european-kits-${width}.png` });
    expect(errors).toEqual([]);
  });
