import {
  installFootballFixture,
  realSelection,
  launchSelectedTeams,
} from "./real-data-fixture";
import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => installFootballFixture(page));
async function snapshot(page: any) {
  return page.evaluate(() => (window as any).adigunMatch.snapshot());
}
test("actual 22-player match moves, passes, shoots, pauses and replays", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/football/");
  await expect
    .poll(async () => {
      try {
        return (await snapshot(page)).players.length;
      } catch {
        return 0;
      }
    })
    .toBe(22);
  await page.locator("#pitch").click();
  let a = await snapshot(page);
  await page.keyboard.down("d");
  await page.waitForTimeout(1000);
  await page.keyboard.up("d");
  let b = await snapshot(page);
  expect(b.players[b.controlled].x).toBeGreaterThan(a.players[a.controlled].x);
  await page.keyboard.press("j");
  await expect.poll(async () => (await snapshot(page)).stats.passes).toBe(1);
  await page.getByLabel("Pause match").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const paused = (await snapshot(page)).time;
  await page.waitForTimeout(300);
  expect((await snapshot(page)).time).toBe(paused);
  await page.getByRole("button", { name: "Resume match" }).click();
  await page.getByRole("button", { name: "Camera", exact: true }).click();
  await page.getByRole("button", { name: "Replay", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("REPLAY");
  const clip = await snapshot(page);
  expect(clip.replaying).toBe(true);
  await expect
    .poll(async () => (await snapshot(page)).replayTime)
    .toBeGreaterThan(clip.replayTime);
  expect((await snapshot(page)).time).toBe(clip.time);
  await page.keyboard.press("r");
  await expect
    .poll(async () => (await snapshot(page)).time)
    .toBeGreaterThan(clip.time);
  expect(errors).toEqual([]);
});
test("match restart clears score, stats and timer", async ({ page }) => {
  await page.goto("/football/");
  await expect
    .poll(async () => {
      try {
        return (await snapshot(page)).time;
      } catch {
        return -1;
      }
    })
    .toBeGreaterThan(0);
  await page.locator("#pitch").click();
  await page.keyboard.press("j");
  await page.getByLabel("Pause match").click();
  await page
    .getByRole("button", { name: "Restart match", exact: true })
    .click();
  const s = await snapshot(page);
  expect(s.score).toEqual([0, 0]);
  expect(s.stats.passes).toBe(0);
  expect(s.time).toBeLessThan(1);
});
test("touch controls move actual player and release a charged shot", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
    baseURL: process.env.TEST_BASE_URL || "http://127.0.0.1:3000",
  });
  const page = await context.newPage();
  await installFootballFixture(page);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto("/football/");
    await expect
      .poll(async () => {
        try {
          return (await snapshot(page)).players.length;
        } catch {
          return 0;
        }
      })
      .toBe(22);
    const shoot = page.locator("[data-key=k]");
    await expect(shoot).toBeVisible();
    const before = await snapshot(page);
    const move = await page.locator("[data-key=d]").boundingBox();
    await page.mouse.move(
      move!.x + move!.width / 2,
      move!.y + move!.height / 2,
    );
    await page.mouse.down();
    await page.waitForTimeout(600);
    await page.mouse.up();
    const after = await snapshot(page);
    expect(after.players[9].x).toBeGreaterThan(before.players[9].x);
    const shot = await shoot.boundingBox();
    await page.mouse.move(
      shot!.x + shot!.width / 2,
      shot!.y + shot!.height / 2,
    );
    await page.mouse.down();
    await page.waitForTimeout(350);
    await page.mouse.up();
    await expect.poll(async () => (await snapshot(page)).stats.shots).toBe(1);
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});
test("native search, four-language preferences and profile entry work", async ({
  page,
}) => {
  await page.goto("/football/");
  await expect
    .poll(async () => {
      try {
        return (await snapshot(page)).players.length;
      } catch {
        return 0;
      }
    })
    .toBe(22);
  await page.getByLabel("Pause match").click();
  await page
    .getByLabel("Player search", { exact: true })
    .fill(realSelection.home.lineup[1].name);
  await expect(page.locator("#search-results button")).toHaveCount(1);
  await page.locator("#search-results button").click();
  expect((await snapshot(page)).controlled).toBe(1);
  await page.getByLabel("Pause match").click();
  for (const [id, title] of [
    ["de", "Zeit zum Durchatmen."],
    ["yo", "Sinmi díẹ̀."],
    ["pcm", "Rest small."],
    ["en", "Take a breath."],
  ]) {
    await page.getByLabel("Language", { exact: true }).selectOption(id);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  }
  await page.getByLabel("Switch theme").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Account", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your player profile." }),
  ).toBeVisible();
});
test("native match preferences survive return to the already mounted console", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open Studio ↗" }).click();
  await page.getByRole("button", { name: "Kick off", exact: false }).click();
  await launchSelectedTeams(page);
  const match = page.frameLocator(".match-frame");
  await match.getByLabel("Pause match").click();
  await match.getByLabel("Language", { exact: true }).selectOption("yo");
  await match.getByLabel("Switch theme").click();
  await match.getByRole("button", { name: "Àkọọ́lẹ̀", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Àkọsílẹ̀ eléré rẹ." }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByLabel("Language", { exact: true })).toHaveValue("yo");
});
