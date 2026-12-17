import { installFootballFixture } from "./real-data-fixture";
import { test, expect } from "@playwright/test";
const enter = async (page: any) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Studio ↗" }).click();
};
test.beforeEach(async ({ page }) => installFootballFixture(page));
test("current official logo, landing and native stadium load without script errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const logo = page.locator(".brand img");
  await expect(logo).toHaveAttribute(
    "src",
    "/brand/hephzibah-behulah-banner.jpg",
  );
  await expect.poll(() => logo.evaluate((e: any) => e.naturalWidth)).toBe(1280);
  await expect(
    page.getByRole("heading", { name: "The pitch is yours." }),
  ).toBeVisible();
  const frame = page.frameLocator(".stadium-backdrop");
  await expect
    .poll(() =>
      frame
        .locator("body")
        .evaluate(() => (window as any).adigunMatch?.snapshot().players.length),
    )
    .toBe(22);
  expect(errors).toEqual([]);
});
test("all four common languages and theme change and persist", async ({
  page,
}) => {
  await page.goto("/");
  const language = page.getByLabel("Language");
  for (const [id, title] of [
    ["de", "Der Platz gehört dir."],
    ["yo", "Pápá náà jẹ́ tìrẹ."],
    ["pcm", "Na your pitch be this."],
    ["en", "The pitch is yours."],
  ]) {
    await language.selectOption(id);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  }
  await language.selectOption("de");
  await page.getByLabel("Switch theme").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(language).toHaveValue("de");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Studio öffnen ↗" }).click();
  await expect(
    page.getByRole("button", { name: "Spielbibliothek", exact: true }),
  ).toBeVisible();
});
test("library search and filters return actionable original games", async ({
  page,
}) => {
  await enter(page);
  await page.getByRole("button", { name: "Game library", exact: true }).click();
  await page.getByLabel("Search games").fill("SHIFT");
  await expect(page.locator(".game-list button")).toHaveCount(1);
  await page.locator(".game-list button").click();
  await expect(page.locator(".game-detail h2")).toHaveText("SHIFT / 15");
  await page.getByLabel("Search games").fill("nothing");
  await expect(page.getByText("No games match this search.")).toBeVisible();
  await page.getByLabel("Search games").fill("");
  await page.getByRole("button", { name: "Racing", exact: true }).click();
  await expect(page.locator(".game-list button")).toHaveCount(1);
  await page.locator(".game-list button").click();
  await expect(page.locator(".game-detail h2")).toHaveText("APEX DRIVE");
});
test("settings persist and invalid imported save preserves current progress", async ({
  page,
}) => {
  await enter(page);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Player name").fill("Adigun Test");
  await page.getByLabel("Graphics", { exact: true }).selectOption("high");
  await page.reload();
  await page.getByRole("button", { name: "Open Studio ↗" }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.getByLabel("Player name")).toHaveValue("Adigun Test");
  await expect(page.getByLabel("Graphics", { exact: true })).toHaveValue(
    "high",
  );
  await page.locator("input[type=file]").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":1,"name":"tamper"}'),
  });
  await expect(page.getByRole("status")).toContainText("Invalid save");
  await expect(page.getByLabel("Player name")).toHaveValue("Adigun Test");
});
test("valid save imports real match history and exports a validated document", async ({
  page,
}) => {
  await enter(page);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const s = {
    version: 1,
    name: "Imported Player",
    volume: 0.3,
    vibration: true,
    quality: "balanced",
    minutes: { football: 12 },
    trophies: ["football"],
    best: {},
    career: [{ home: 2, away: 1, date: "2026-12-13T10:00:00Z" }],
  };
  await page.locator("input[type=file]").setInputFiles({
    name: "save.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(s)),
  });
  await expect(page.getByLabel("Player name")).toHaveValue("Imported Player");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save", exact: true }).click();
  const d = await download;
  expect(d.suggestedFilename()).toBe("adigunfifa2027-save.json");
  await page.getByRole("button", { name: "Achievements", exact: true }).click();
  await expect(page.getByText("ADG 2 — 1 CYB")).toBeVisible();
  await expect(page.getByText("UNLOCKED", { exact: true })).toBeVisible();
});
test("sliding puzzle allows native adjacent moves and exits cleanly", async ({
  page,
}) => {
  await enter(page);
  await page
    .getByRole("button", { name: "SHIFT / 15", exact: false })
    .first()
    .click();
  await page.getByRole("button", { name: "Play now" }).click();
  await expect(page.getByText("Moves: 0")).toBeVisible();
  const tiles = page.locator(".grid-cols-4 button");
  const data = await tiles.allTextContents();
  const blank = data.findIndex((x) => !x.trim()),
    target = blank % 4 ? blank - 1 : blank + 1;
  await tiles.nth(target).click();
  await expect(page.getByText("Moves: 1")).toBeVisible();
  await page.getByRole("button", { name: "Exit game", exact: true }).click();
  await expect(page.locator(".game-launcher")).toHaveCount(0);
});
for (const [title, mode] of [
  ["NIGHT RUN", "runner"],
  ["APEX DRIVE", "racing"],
  ["ORBIT GUARD", "shooter"],
])
  test(`${title} plays, pauses, retries and exits`, async ({ page }) => {
    await enter(page);
    await page
      .getByRole("button", { name: title, exact: false })
      .first()
      .click();
    await page.getByRole("button", { name: "Play now" }).click();
    await expect(page.getByLabel(`${mode} game canvas`)).toBeVisible();
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    await expect(page.getByText("Game paused", { exact: true })).toBeVisible();
    await page
      .locator(".arcade-overlay")
      .getByRole("button", { name: "Resume", exact: true })
      .click();
    await expect(page.getByText("Game paused", { exact: true })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Retry", exact: true }),
    ).toBeVisible({ timeout: 40000 });
    await page.getByRole("button", { name: "Retry", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Retry", exact: true }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Exit game", exact: true }).click();
    await expect(page.locator(".game-launcher")).toHaveCount(0);
  });
for (const viewport of [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1280, height: 720 },
])
  test(`landing controls and final console content remain reachable ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    for (const label of ["Language", "Switch theme"]) {
      await expect(page.getByLabel(label)).toBeVisible();
    }
    const enterButton = page.getByRole("button", {
      name: "Open Studio ↗",
    });
    await expect(enterButton).toBeInViewport();
    const box = await enterButton.boundingBox();
    const hit = await page.evaluate(
      ({ x, y }) =>
        document.elementFromPoint(x, y)?.closest("button")?.textContent,
      { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 },
    );
    expect(hit).toContain("Open Studio");
    await enterButton.click();
    await page
      .locator(".dashboard main")
      .evaluate((e) => e.scrollTo(0, e.scrollHeight));
    const last = page
      .getByRole("button", { name: "ORBIT GUARD", exact: false })
      .first();
    await expect(last).toBeInViewport();
    await last.click();
    await expect(page.locator(".game-detail h2")).toHaveText("ORBIT GUARD");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
test("simulated Gamepad API input connects and exits an actual arcade session", async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as any).__buttons = Array(17).fill(false);
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [
        {
          id: "Test standard controller",
          index: 0,
          connected: true,
          mapping: "standard",
          axes: [0, 0],
          buttons: (window as any).__buttons.map((pressed: boolean) => ({
            pressed,
            touched: pressed,
            value: pressed ? 1 : 0,
          })),
        },
      ],
    });
  });
  await enter(page);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(
    page.getByText("Controller connected", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page
    .getByRole("button", { name: "NIGHT RUN", exact: false })
    .first()
    .click();
  await page.getByRole("button", { name: "Play now" }).click();
  await expect(page.getByLabel("runner game canvas")).toBeVisible();
  await page.evaluate(() => ((window as any).__buttons[1] = true));
  await expect(page.locator(".game-launcher")).toHaveCount(0);
});
