import { test, expect } from "@playwright/test";
import {
  installFootballFixture,
  launchSelectedTeams,
} from "./real-data-fixture";
test.beforeEach(async ({ page }) => installFootballFixture(page));
test("opening menu staggers, selects with keyboard and retains its exact native background across panels", async ({
  page,
}) => {
  await page.goto("/");
  const background = page.locator(".stadium-backdrop");
  await background.evaluate((e) =>
    e.setAttribute("data-persistent", "opening"),
  );
  const options = page.locator(".opening-option");
  await expect(options).toHaveCount(6);
  await expect(
    page.getByRole("button", { name: "Continue match", exact: false }),
  ).toBeDisabled();
  const delay = await options.evaluateAll((es) =>
    es.map((e) => parseFloat(getComputedStyle(e).animationDelay)),
  );
  expect(delay[5]).toBeGreaterThan(delay[1]);
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("region", { name: "Real team selection" }),
  ).toBeVisible();
  await expect(background).toHaveAttribute("data-persistent", "opening");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("navigation", { name: "Football opening menu" }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", { name: "Settings", exact: false })
    .click();
  await expect(page.getByLabel("Player name", { exact: true })).toBeVisible();
  await expect(background).toHaveAttribute("data-persistent", "opening");
  await page.getByLabel("Player name", { exact: true }).fill("Adigun Matchday");
  await page.getByLabel("Close submenu").click();
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", { name: "Game saves", exact: false })
    .click();
  await expect(
    page.getByRole("button", { name: "Export save", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("No unfinished match is saved yet."),
  ).toBeVisible();
});
test("real squads enter gameplay and Continue restores the actual unfinished match", async ({
  page,
}) => {
  // Two independently loaded full-rig scenes can exceed 90 seconds under software WebGL.
  test.setTimeout(180000);
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", {
      name: "Play / select club or country",
      exact: false,
    })
    .click();
  await expect(page.getByText("David Raya", { exact: false })).toBeVisible();
  await launchSelectedTeams(page);
  const frame = page.frameLocator(".match-frame");
  await expect(frame.locator(".team.home")).toHaveText("ARS");
  await expect(frame.locator(".team.away")).toHaveText("CHE");
  await page.keyboard.down("d");
  await page.waitForTimeout(500);
  await page.keyboard.up("d");
  await frame.locator("#menu").click();
  const before = await frame
    .locator("body")
    .evaluate(() => (window as any).adigunMatch.snapshot());
  await page.getByLabel("Exit football to console").click();
  const resume = page.getByRole("button", {
    name: "Continue match",
    exact: false,
  });
  await expect(resume).toBeEnabled();
  const persisted = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("adigunfifa2027:active-match:v1")!),
  );
  expect(persisted.time).toBe(before.time);
  expect(JSON.stringify(persisted.players.map((p: any) => [p.x, p.z]))).toBe(
    JSON.stringify(before.players.map((p: any) => [p.x, p.z])),
  );
  await resume.click();
  await frame.locator("#pitch").click();
  const after = await frame
    .locator("body")
    .evaluate(() => (window as any).adigunMatch.snapshot());
  expect(after.time).toBeGreaterThanOrEqual(before.time);
  expect(after.time).toBeLessThan(before.time + 2);
  // Resumed AI can move in either direction. Bound actual movement by the
  // elapsed simulation time, while the paused save above must match exactly.
  const movementLimit = 10 * (after.time - before.time) + 1.3;
  for (let i = 0; i < 22; i++) {
    expect(
      Math.hypot(
        after.players[i].x - before.players[i].x,
        after.players[i].z - before.players[i].z,
      ),
    ).toBeLessThanOrEqual(movementLimit);
    expect(after.players[i].externalId).toBe(before.players[i].externalId);
  }
  expect(before.players[9].externalId).toBeTruthy();
  expect(after.players[9].externalId).toBe(before.players[9].externalId);
});
test("sounds require a real first interaction and muting suppresses new tones", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const Native = window.AudioContext;
    (window as any).__audio = { created: 0, tones: 0 };
    (window as any).AudioContext = class extends Native {
      constructor(...args: any[]) {
        super(...args);
        (window as any).__audio.created++;
      }
      createOscillator() {
        (window as any).__audio.tones++;
        return super.createOscillator();
      }
    };
  });
  await page.goto("/");
  expect(await page.evaluate(() => (window as any).__audio.created)).toBe(0);
  const nav = page.getByRole("navigation", { name: "Football opening menu" });
  await nav.getByRole("button", { name: "Settings", exact: false }).click();
  await expect
    .poll(() => page.evaluate(() => (window as any).__audio.created))
    .toBe(1);
  await page.getByLabel("Close submenu").click();
  await nav.locator('[data-choice="training"]').hover();
  await expect
    .poll(() => page.evaluate(() => (window as any).__audio.tones))
    .toBeGreaterThan(0);
  await page.getByLabel("Mute menu sound").click();
  const n = await page.evaluate(() => (window as any).__audio.tones);
  await nav
    .getByRole("button", { name: "Match library", exact: false })
    .hover();
  expect(await page.evaluate(() => (window as any).__audio.tones)).toBe(n);
});
for (const viewport of [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1280, height: 720 },
])
  test(`opening pointer targets and submenu close remain reachable ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Football opening menu" });
    for (const button of await nav.getByRole("button").all()) {
      await expect(button).toBeInViewport();
      const box = await button.boundingBox();
      const target = await button.evaluate(
        (el, p) => el.contains(document.elementFromPoint(p.x, p.y)),
        { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 },
      );
      expect(target).toBe(true);
    }
    await nav.getByRole("button", { name: "Settings", exact: false }).click();
    await expect(page.getByLabel("Close submenu")).toBeInViewport();
    await page.getByLabel("Close submenu").click();
    await expect(nav).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
