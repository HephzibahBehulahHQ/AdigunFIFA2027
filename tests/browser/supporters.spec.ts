import { test, expect } from "@playwright/test";
import { Match, BALL_RADIUS } from "../../football/src/match.js";
import { ACTIVE_MATCH_KEY, captureMatch } from "../../football/src/saves.js";
import { installFootballFixture, realSelection } from "./real-data-fixture";

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
]) {
  test(`licensed human supporters render all stadium sides and pause correctly at ${viewport.width}`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    await page.setViewportSize(viewport);
    await installFootballFixture(page);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (e) => {
      if (e.type() === "error" && /shader|WebGLProgram/i.test(e.text()))
        errors.push(e.text());
    });
    await page.goto("/football/?selection=real");
    const state = () =>
      page.evaluate(() => (window as any).adigunMatch?.snapshot());
    await expect
      .poll(async () => (await state())?.supporters?.status, { timeout: 60000 })
      .toBe("ready");
    expect((await state()).supporters).toMatchObject({
      count: 3600,
      actors: 4,
      poses: 2,
      views: 4,
      visible: true,
      fallbackVisible: false,
      source: "Microsoft Rocketbox · MIT",
    });
    await expect
      .poll(async () => (await state())?.characters?.loaded, { timeout: 90000 })
      .toBe(22);
    const before = (await state()).supporters.animationTime;
    await expect
      .poll(async () => (await state()).supporters.animationTime)
      .toBeGreaterThan(before);
    await page.screenshot({
      path: `test-results/human-supporters-${viewport.width}.png`,
    });
    await page.getByLabel("Pause match").click();
    await expect(
      page.getByRole("link", { name: "Supporter models · Microsoft MIT" }),
    ).toHaveAttribute("href", "/licenses/rocketbox-supporters.txt");
    const paused = await state();
    await page.waitForTimeout(600);
    const after = await state();
    expect(after.supporters.animationTime).toBe(
      paused.supporters.animationTime,
    );
    expect(after.renderedFrames - paused.renderedFrames).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test("corrupt supporter imagery retains the existing scene instead of displaying unverified people", async ({
  page,
}) => {
  await installFootballFixture(page);
  await page.route("**/football/supporters/supporters.png", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: "corrupt" }),
  );
  await page.goto("/football/?selection=real");
  const state = () =>
    page.evaluate(() => (window as any).adigunMatch?.snapshot()?.supporters);
  await expect.poll(async () => (await state())?.status).toBe("error");
  expect(await state()).toMatchObject({
    visible: false,
    fallbackVisible: true,
    count: 0,
    error: "Supporter image integrity mismatch",
  });
  await expect(page.getByLabel("Pause match")).toBeEnabled();
});

test("supporters react to a goal actually scored by native match physics", async ({
  page,
}) => {
  test.setTimeout(180000);
  await installFootballFixture(page);
  const match = new Match({ selection: realSelection });
  for (const p of match.players) {
    p.x = p.team ? -25 : 0;
    p.z = 20 + (p.id % 10);
  }
  Object.assign(match.ball, {
    owner: null,
    x: 52.1,
    z: 0,
    y: BALL_RADIUS,
    vx: 8,
    vz: 0,
    vy: 0,
    last: 0,
    cooldown: 1,
  });
  const saved = captureMatch(match);
  await page.addInitScript(
    ({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)),
    { key: ACTIVE_MATCH_KEY, saved },
  );
  await page.goto("/football/?selection=real&resume=1");
  const state = () =>
    page.evaluate(() => (window as any).adigunMatch?.snapshot());
  await expect.poll(async () => (await state())?.score?.[0]).toBe(1);
  await expect
    .poll(async () => (await state())?.supporters?.status, { timeout: 60000 })
    .toBe("ready");
  expect((await state()).supporters.goalReactions).toBe(1);
});
