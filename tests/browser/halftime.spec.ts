import { test, expect } from "@playwright/test";
import { Match } from "../../football/src/match.js";
import { captureMatch, ACTIVE_MATCH_KEY } from "../../football/src/saves.js";
import { installFootballFixture, realSelection } from "./real-data-fixture";
for (const extra of [false, true])
  test(`native ${extra ? "extra-time" : "regular"} interval restores and starts the correct second half`, async ({
    page,
  }) => {
    test.setTimeout(150000);
    await installFootballFixture(page);
    const selection = extra
      ? { ...realSelection, ucl: { stage: "extra-time" } }
      : realSelection;
    const m = new Match({ selection, duration: extra ? 60 : 180 });
    m.time = m.duration / 2 - 0.01;
    m.score = [2, 1];
    m.players[9].stamina = 0.37;
    const saved = captureMatch(m);
    await page.addInitScript(
      ({ key, saved }) => {
        if (window === window.top && !localStorage.getItem(key))
          localStorage.setItem(key, JSON.stringify(saved));
      },
      { key: ACTIVE_MATCH_KEY, saved },
    );
    await page.goto("/football/?selection=real&resume=1");
    await expect(
      page.getByRole("heading", {
        name: extra ? "Extra-time interval" : "Half time",
        exact: true,
      }),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => (window as any).adigunMatch?.snapshot().phase),
      )
      .toBe("halftime");
    await expect(page.locator("#clock")).toHaveText(extra ? "105:00" : "45:00");
    if (!extra) {
      await page.getByLabel("Language", { exact: true }).selectOption("de");
      await expect(
        page.getByRole("heading", { name: "Halbzeit", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", {
          name: "Zweite Halbzeit starten",
          exact: true,
        }),
      ).toBeVisible();
      await page.getByLabel("Language", { exact: true }).selectOption("en");
    }
    const time = await page.evaluate(
      () => (window as any).adigunMatch.snapshot().time,
    );
    await page.waitForTimeout(300);
    expect(
      await page.evaluate(() => (window as any).adigunMatch.snapshot().time),
    ).toBe(time);
    await page.reload();
    await expect(
      page.getByRole("button", {
        name: extra ? "Start second extra-time half" : "Start second half",
        exact: true,
      }),
    ).toBeVisible();
    if (!extra) {
      await page
        .getByLabel("Player search", { exact: true })
        .fill(realSelection.home.lineup[1].name);
      await page.locator("#search-results button").click();
      expect(
        await page.evaluate(() => (window as any).adigunMatch.snapshot().phase),
      ).toBe("halftime");
      await expect(page.locator("#pause")).toBeVisible();
    }
    if (extra)
      await page
        .getByRole("button", {
          name: "Start second extra-time half",
          exact: true,
        })
        .click();
    else await page.keyboard.press("Space");
    await expect
      .poll(() =>
        page.evaluate(() => (window as any).adigunMatch.snapshot().half),
      )
      .toBe(2);
    const state = await page.evaluate(() =>
      (window as any).adigunMatch.snapshot(),
    );
    expect(state.attackDirections).toEqual([-1, 1]);
    expect(state.score).toEqual([2, 1]);
    await expect(page.locator("#pause")).not.toBeVisible();
  });
test("second-half pro camera movement follows its actual screen-right direction", async ({
  page,
}) => {
  test.setTimeout(150000);
  await installFootballFixture(page);
  const m = new Match({ selection: realSelection });
  m.time = 89.99;
  m.tick(0.02);
  m.startSecondHalf();
  m.time = 100;
  Object.assign(m.players[20], { x: -40, z: 30 });
  Object.assign(m.ball, { owner: 20, x: -39, z: 30 });
  const saved = captureMatch(m);
  await page.addInitScript(
    ({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)),
    { key: ACTIVE_MATCH_KEY, saved },
  );
  await page.goto("/football/?selection=real&resume=1");
  await expect
    .poll(
      () =>
        page.evaluate(
          () => (window as any).adigunMatch?.snapshot().characters?.status,
        ),
      { timeout: 60000 },
    )
    .toBe("ready");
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
  const before = await page.evaluate(() =>
    (window as any).adigunMatch.snapshot(),
  );
  await page.keyboard.down("d");
  await page.waitForTimeout(700);
  await page.keyboard.up("d");
  const after = await page.evaluate(() =>
    (window as any).adigunMatch.snapshot(),
  );
  const a = before.players[before.controlled],
    b = after.players[before.controlled],
    dx = b.x - a.x,
    dz = b.z - a.z,
    [rx, rz] = before.camera.right;
  expect(Math.hypot(dx, dz)).toBeGreaterThan(0.1);
  expect(
    (dx * rx + dz * rz) / (Math.hypot(dx, dz) * Math.hypot(rx, rz)),
  ).toBeGreaterThan(0.85);
});
