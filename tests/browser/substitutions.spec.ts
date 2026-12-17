import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { Match } from "../../football/src/match.js";
import { captureMatch } from "../../football/src/saves.js";
import { chooseMatchSquad } from "../../server/football-provider.mjs";
import { installFootballFixture, realSelection } from "./real-data-fixture";
const read = (name: string) =>
  JSON.parse(
    readFileSync(new URL("../fixtures/" + name, import.meta.url), "utf8"),
  );
const selection = {
  ...realSelection,
  home: {
    ...realSelection.home,
    ...chooseMatchSquad(read("arsenal-roster.json").data),
  },
  away: {
    ...realSelection.away,
    ...chooseMatchSquad(read("chelsea-roster.json").data),
  },
};
async function setPadButton(frame: any, index: number, pressed: boolean) {
  await frame.locator("body").evaluate(
    (_, { index, pressed }: any) => {
      const w = window as any;
      if (!w.substitutionTestPad) {
        w.substitutionTestPad = {
          id: "Standard API test controller",
          index: 0,
          connected: true,
          mapping: "standard",
          axes: [0, 0],
          buttons: Array.from({ length: 17 }, () => ({
            pressed: false,
            value: 0,
            touched: false,
          })),
        };
        Object.defineProperty(navigator, "getGamepads", {
          configurable: true,
          value: () => [w.substitutionTestPad],
        });
      }
      w.substitutionTestPad.buttons[index].pressed = pressed;
      w.substitutionTestPad.buttons[index].value = pressed ? 1 : 0;
    },
    { index, pressed },
  );
}
async function pressPad(
  frame: any,
  index: number,
  verify: () => Promise<unknown>,
) {
  await setPadButton(frame, index, false);
  await frame.locator("body").evaluate(async (_, index) => {
    const pad = (window as any).substitutionTestPad;
    pad.buttons[index].pressed = true;
    pad.buttons[index].value = 1;
    await new Promise(requestAnimationFrame);
    pad.buttons[index].pressed = false;
    pad.buttons[index].value = 0;
    await new Promise(requestAnimationFrame);
  }, index);
  await verify();
}
test.beforeEach(async ({ page }) => installFootballFixture(page));
test("phone halftime changes update actual source identity, shirt, saved bench and localized controls", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 390, height: 844 });
  const match = new Match({ selection });
  match.time = 89.99;
  match.tick(0.02);
  const save = JSON.parse(JSON.stringify(captureMatch(match)));
  await page.addInitScript(
    ({ selection, save }) => {
      if (window !== window.top) return;
      sessionStorage.setItem(
        "adigunfifa2027:real-match",
        JSON.stringify(selection),
      );
      if (!localStorage.getItem("adigunfifa2027:active-match:v1"))
        localStorage.setItem(
          "adigunfifa2027:active-match:v1",
          JSON.stringify(save),
        );
    },
    { selection, save },
  );
  await page.goto("/");
  await page
    .getByRole("button", { name: "Continue match", exact: false })
    .click();
  const frame = page.frameLocator(".match-frame");
  await expect(frame.locator("#pause")).toBeVisible();
  await frame.locator("#sub-off").selectOption("1");
  const incoming = selection.home.bench.find((p: any) => p.role !== "GK")!;
  await frame.locator("#sub-on").selectOption(incoming.id);
  await frame.locator("#sub-off").focus();
  await pressPad(frame, 13, async () =>
    expect
      .poll(() =>
        frame.locator("body").evaluate(() => document.activeElement?.id),
      )
      .toBe("sub-on"),
  );
  await pressPad(frame, 15, async () =>
    expect(frame.locator("#sub-on")).not.toHaveValue(incoming.id),
  );
  await pressPad(frame, 14, async () =>
    expect(frame.locator("#sub-on")).toHaveValue(incoming.id),
  );
  await pressPad(frame, 13, async () =>
    expect
      .poll(() =>
        frame.locator("body").evaluate(() => document.activeElement?.id),
      )
      .toBe("sub-apply"),
  );
  await pressPad(frame, 0, async () =>
    expect(frame.locator("#sub-status")).toContainText("1/5 Changes"),
  );
  await expect(frame.locator("#sub-status")).toContainText(
    "1/5 Changes · 0/3 Windows",
  );
  const snapshot = () =>
    frame
      .locator("body")
      .evaluate(() => (window as any).adigunMatch.snapshot());
  await expect
    .poll(async () => (await snapshot()).players[1].externalId)
    .toBe(incoming.id);
  await expect
    .poll(async () => (await snapshot()).characters.jerseyIdentities)
    .toContain(JSON.stringify([incoming.id, incoming.name, incoming.number]));
  const changedHeight = (await snapshot()).characters.playerHeights[1];
  expect(changedHeight.sourceMetres).toBeNull();
  expect(changedHeight.scale).toBeCloseTo(1, 6);
  expect((await snapshot()).paused).toBe(true);
  expect((await snapshot()).phase).toBe("halftime");
  const widths = await frame.locator("#pause").evaluate((e) => ({
    dialog: e.clientHeight,
    limit: innerHeight * 0.88,
    width: document.documentElement.scrollWidth,
    viewport: innerWidth,
  }));
  expect(widths.dialog).toBeLessThanOrEqual(widths.limit + 1);
  expect(widths.width).toBeLessThanOrEqual(widths.viewport);
  await frame.locator("#studio-language").selectOption("de");
  await expect(frame.locator("#sub-title")).toHaveText("Auswechslungen");
  await expect(frame.getByLabel("Spieler auswechseln")).toBeVisible();
  await page.getByLabel("Exit football to console").click();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("adigunfifa2027:active-match:v1")!),
  );
  expect(saved.substitutions[0].changes[0].inId).toBe(incoming.id);
  await page
    .getByRole("button", { name: /Continue match|Spiel fortsetzen/ })
    .click();
  await expect(frame.locator("#pause")).toBeVisible();
  await expect
    .poll(async () => (await snapshot()).players[1].externalId)
    .toBe(incoming.id);
  await frame.locator("#sub-off").selectOption("1");
  await expect(
    frame.locator(`#sub-on option[value="${incoming.id}"]`),
  ).toHaveCount(0);
  await expect(frame.locator("#sub-status")).toContainText("1/5");
  await page.evaluate(() =>
    window.postMessage({ type: "adigun-request-exit" }, location.origin),
  );
  await expect(page.locator(".match-frame")).toHaveCount(1);
  await frame.locator('#pause a[href="/"]').focus();
  await setPadButton(frame, 0, true);
  await expect(page.locator(".match-frame")).toHaveCount(0);
  await expect(
    page.getByRole("navigation", { name: "Football opening menu" }),
  ).toBeVisible();
});
test("fresh source-selected teams include a bench but cannot change players during active play", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", {
      name: "Play / select club or country",
      exact: false,
    })
    .click();
  await expect(
    page.getByRole("button", { name: "Play selected real teams" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Play selected real teams" }).click();
  const frame = page.frameLocator(".match-frame");
  await frame.locator("#menu").click();
  await expect(frame.locator("#sub-off option")).toHaveCount(11);
  await expect(frame.locator("#sub-apply")).toBeDisabled();
  await expect(frame.locator("#sub-status")).toContainText(
    "Changes require a stoppage",
  );
  await pressPad(frame, 1, async () =>
    expect(frame.locator("#pause")).not.toBeVisible(),
  );
  await pressPad(frame, 9, async () =>
    expect(frame.locator("#pause")).toBeVisible(),
  );
  await expect(frame.locator("#pause")).toBeVisible();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("adigunfifa2027:active-match:v1")!),
  );
  expect(saved.selection.home.bench.length).toBeGreaterThan(5);
});
