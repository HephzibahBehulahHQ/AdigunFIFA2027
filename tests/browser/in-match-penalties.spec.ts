import { test, expect } from "@playwright/test";
import { penaltyScenario } from "../helpers/penalty-scenario.mjs";
import { captureMatch, ACTIVE_MATCH_KEY } from "../../football/src/saves.js";
import { installFootballFixture } from "./real-data-fixture";
for (const viewport of [
  { width: 1280, height: 720, touch: false },
  { width: 390, height: 844, touch: true },
  { width: 844, height: 390, touch: true },
])
  test.describe(`in-match penalties at ${viewport.width}`, () => {
    test.use({
      viewport: { width: viewport.width, height: viewport.height },
      hasTouch: viewport.touch,
      isMobile: viewport.touch,
    });
    test("a real AI foul creates a penalty that reloads and scores through keyboard or touch", async ({
      page,
    }) => {
      test.setTimeout(240000);
      await installFootballFixture(page);
      const saved = captureMatch(penaltyScenario());
      await page.addInitScript(
        ({ key, game }) => {
          if (!localStorage.getItem(key))
            localStorage.setItem(key, JSON.stringify(game));
        },
        { key: ACTIVE_MATCH_KEY, game: saved },
      );
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto("/football/?resume=1");
      const state = () =>
        page.evaluate(() => (window as any).adigunMatch?.snapshot());
      await expect
        .poll(async () => (await state())?.penalty?.status, { timeout: 90000 })
        .toBe("aim");
      await expect
        .poll(async () => (await state())?.characters?.loaded, {
          timeout: 90000,
        })
        .toBe(22);
      const ready = await state();
      expect(ready.cards).toHaveLength(1);
      expect(ready.cards[0]).toMatchObject({ id: 12, second: false });
      expect(ready.score).toEqual([0, 0]);
      expect(ready.ball.x).toBe(41.5);
      expect(ready.penalty.takerId).toBe(ready.controlled);
      if (viewport.touch) {
        const right = await page.locator('[data-key="d"]').boundingBox();
        expect(right).not.toBeNull();
        const touch = await page.context().newCDPSession(page);
        try {
          await touch.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [
              {
                x: right!.x + right!.width / 2,
                y: right!.y + right!.height / 2,
                id: 0,
              },
            ],
          });
          await expect
            .poll(async () => (await state()).penalty.aimZ, {
              timeout: 15000,
              intervals: [25],
            })
            .toBeGreaterThanOrEqual(2.7);
        } finally {
          await touch.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
          await touch.detach();
        }
        await expect(page.locator("#penalty-targets")).not.toBeVisible();
        await expect(page.locator("#radar")).not.toBeVisible();
        const card = await page.locator(".player-card").boundingBox();
        expect(card!.x + card!.width).toBeLessThan(viewport.width / 2 - 5);
      } else
        await page
          .getByRole("button", { name: "Aim right", exact: true })
          .click();
      const aim = (await state()).penalty.aimZ;
      expect(aim).toBeLessThan(3.66);
      await page.getByLabel("Pause match").click();
      await page.reload();
      await expect
        .poll(async () => (await state())?.penalty?.status, { timeout: 90000 })
        .toBe("aim");
      expect((await state()).penalty.aimZ).toBe(aim);
      expect((await state()).score).toEqual([0, 0]);
      await expect
        .poll(async () => (await state())?.characters?.loaded, {
          timeout: 90000,
        })
        .toBe(22);
      await expect(page.locator('[data-key="k"]')).toBeVisible({
        visible: viewport.touch,
      });
      await page.screenshot({
        path: `test-results/in-match-penalty-${viewport.width}.png`,
      });
      if (viewport.touch) await page.locator('[data-key="k"]').tap();
      else {
        await page.keyboard.down("k");
        await page.waitForTimeout(400);
        await page.keyboard.up("k");
      }
      await expect
        .poll(async () => (await state())?.score[0], { timeout: 60000 })
        .toBe(1);
      expect((await state()).stats.shots).toBe(1);
      expect(errors).toEqual([]);
    });
  });
test("a second booking removes the defender and preserves the decision on reload", async ({
  page,
}) => {
  test.setTimeout(180000);
  await installFootballFixture(page);
  const m = penaltyScenario();
  m.attemptTackle(m.players[12]);
  const next = penaltyScenario();
  next.cards = structuredClone(m.cards);
  next.time += 1;
  const game = captureMatch(next);
  await page.addInitScript(
    ({ key, game }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(game));
    },
    { key: ACTIVE_MATCH_KEY, game },
  );
  await page.goto("/football/?resume=1");
  const state = () =>
    page.evaluate(() => (window as any).adigunMatch?.snapshot());
  for (let attempt = 0; attempt < 2; attempt++) {
    await expect
      .poll(async () => (await state())?.penalty?.status, { timeout: 90000 })
      .toBe("aim");
    const result = await state();
    expect(result.cards).toHaveLength(2);
    expect(result.players[12]).toMatchObject({
      sentOff: true,
      rendered: false,
    });
    await page.getByLabel("Pause match", { exact: true }).click();
    await expect(page.locator("#card-history")).toContainText("Second yellow");
    await expect(page.locator("#card-history")).toContainText(
      m.players[12].name,
    );
    if (!attempt) await page.reload();
  }
});

test("straight red survives a saved free kick and excludes the defender from control", async ({
  page,
}) => {
  test.setTimeout(150000);
  await installFootballFixture(page);
  const m = penaltyScenario({ userTeam: 1 });
  Object.assign(m.players[9], { x: 32, z: 0 });
  Object.assign(m.players[12], { x: 31, z: 0 });
  Object.assign(m.players[11], { x: 49, z: 0 });
  m.ball.x = 32.8;
  m.action("tackle");
  const game = captureMatch(m);
  await page.addInitScript(
    ({ key, game }) => localStorage.setItem(key, JSON.stringify(game)),
    { key: ACTIVE_MATCH_KEY, game },
  );
  await page.goto("/football/?resume=1");
  const state = () =>
    page.evaluate(() => (window as any).adigunMatch?.snapshot());
  await expect
    .poll(async () => (await state())?.characters.loaded, { timeout: 90000 })
    .toBe(22);
  const result = await state();
  expect(result.players[12]).toMatchObject({ sentOff: true, rendered: false });
  expect(result.controlled).not.toBe(12);
  await page.getByLabel("Pause match", { exact: true }).click();
  await expect(page.locator("#card-history")).toContainText("Straight red");
  await expect(page.locator("#card-history")).toContainText(m.players[12].name);
  await page.locator("#player-search").fill(m.players[12].name);
  await expect(
    page.getByRole("button", { name: m.players[12].name }),
  ).toHaveCount(0);
});

test("emergency keeper defends the penalty in keeper colours after reload", async ({
  page,
}) => {
  test.setTimeout(150000);
  await installFootballFixture(page);
  const m = penaltyScenario({ userTeam: 1 });
  const keeper = m.players[11];
  Object.assign(keeper, { x: 44, z: 0, angle: m.players[9].angle });
  m.attemptTackle(keeper);
  m.phase = "playing";
  m.time += 1;
  m.ball.owner = 9;
  m.attemptTackle(keeper);
  const game = captureMatch(m);
  await page.addInitScript(
    ({ key, game }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(game));
    },
    { key: ACTIVE_MATCH_KEY, game },
  );
  await page.goto("/football/?resume=1");
  const state = () =>
    page.evaluate(() => (window as any).adigunMatch?.snapshot());
  await expect
    .poll(async () => (await state())?.characters.loaded, { timeout: 90000 })
    .toBe(22);
  await expect
    .poll(async () => (await state())?.penalty?.status, { timeout: 30000 })
    .toBe("aim");
  const result = await state();
  expect(result.controlled).toBe(12);
  expect(result.characters.keeperSlots).toEqual([0, 12]);
  expect(result.players[11]).toMatchObject({ sentOff: true, rendered: false });
  expect(result.players[12]).toMatchObject({ gk: true, rendered: true });
  await page.getByLabel("Pause match", { exact: true }).click();
  await expect(page.locator("#card-history")).toContainText(
    "In goal: " + m.players[12].name,
  );
  const reserve = m.selection.away.bench.find((p: any) => p.role === "GK");
  await page.locator("#sub-off").selectOption("12");
  await page.locator("#sub-on").selectOption(reserve.id);
  await page.locator("#sub-apply").click();
  await expect
    .poll(async () => (await state()).players[12].externalId)
    .toBe(reserve.id);
  await page.reload();
  await expect
    .poll(async () => (await state())?.characters.loaded, { timeout: 90000 })
    .toBe(22);
  const saved = await state();
  expect(saved.players[11].rendered).toBe(false);
  expect(saved.players[12]).toMatchObject({
    gk: true,
    externalId: reserve.id,
    rendered: true,
  });
  expect(saved.controlled).toBe(12);
});
