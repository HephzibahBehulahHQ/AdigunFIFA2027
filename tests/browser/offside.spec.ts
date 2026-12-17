import { test, expect } from "@playwright/test";
import { Match, BALL_RADIUS } from "../../football/src/match.js";
import { captureMatch, ACTIVE_MATCH_KEY } from "../../football/src/saves.js";
import { installFootballFixture, realSelection } from "./real-data-fixture";
test("native offside judgement survives continuation and does not repeat after reload", async ({
  page,
}) => {
  test.setTimeout(150000);
  await installFootballFixture(page);
  const m = new Match({ selection: realSelection });
  for (const p of m.players) {
    p.x = p.team ? 15 : -30;
    p.z = 20 + (p.id % 11) * 0.8;
  }
  Object.assign(m.players[11], { x: 49, z: 0 });
  Object.assign(m.players[12], { x: 30, z: 20 });
  Object.assign(m.players[9], { x: 10, z: 0 });
  Object.assign(m.players[8], { x: 40, z: 0 });
  Object.assign(m.ball, { owner: 9, x: 10, z: 0, y: BALL_RADIUS });
  m.controlled = 9;
  m.kick(m.players[9], 18, { x: 40, z: 0 });
  Object.assign(m.ball, {
    owner: null,
    x: 40,
    z: 0,
    y: BALL_RADIUS,
    vx: 0,
    vz: 0,
    vy: 0,
    cooldown: 0,
  });
  const saved = captureMatch(m);
  await page.addInitScript(
    ({ key, saved }) => {
      if (window === window.top && !localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(saved));
    },
    { key: ACTIVE_MATCH_KEY, saved },
  );
  await page.goto("/football/?selection=real&resume=1");
  await expect
    .poll(
      () =>
        page.evaluate(
          () => (window as any).adigunMatch?.snapshot().offside.calls[0],
        ),
      { timeout: 30000 },
    )
    .toBe(1);
  await expect(page.locator("#announcement")).toContainText("OFFSIDE");
  await page.getByLabel("Pause match").click();
  await expect
    .poll(
      () =>
        page.evaluate(
          (key) => JSON.parse(localStorage.getItem(key) || "null")?.offsides[0],
          ACTIVE_MATCH_KEY,
        ),
      { timeout: 15000 },
    )
    .toBe(1);
  await page.reload();
  await expect
    .poll(
      () =>
        page.evaluate(
          () => (window as any).adigunMatch?.snapshot().offside.calls[0],
        ),
      { timeout: 30000 },
    )
    .toBe(1);
  expect(
    await page.evaluate(() => (window as any).adigunMatch.snapshot().score),
  ).toEqual([0, 0]);
});
