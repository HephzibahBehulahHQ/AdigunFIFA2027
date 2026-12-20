import { test, expect } from "@playwright/test";
// These checks use the deployed data service; no API routes or squads are mocked.
test("licensed archive opens and plays from the canonical deployment", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", { name: "Match library", exact: false })
    .click();
  await page
    .getByRole("button", { name: "Watch real football highlights" })
    .click();
  const cards = page.locator(".highlight-card");
  await expect(cards).toHaveCount(10);
  await cards.filter({ hasText: "Shkëndija" }).click();
  const player = page.getByRole("article", { name: "Selected highlight" });
  const video = player.locator("video");
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState))
    .toBeGreaterThanOrEqual(2);
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0.1);
  expect(
    await video.evaluate((v: HTMLVideoElement) => [
      v.videoWidth,
      v.videoHeight,
    ]),
  ).toEqual([1280, 720]);
  await expect(
    player.getByRole("link", { name: "CC BY-SA 4.0", exact: true }),
  ).toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/4.0/");
});
async function launchRealMatch(
  page: any,
  mobile: boolean,
  clubs?: { competition: string; home: string; away: string },
  expectedSupporters = 3600,
) {
  await page.goto("/");
  const background = page.locator("video.stadium-backdrop");
  await expect
    .poll(() => background.evaluate((v: HTMLVideoElement) => v.readyState))
    .toBeGreaterThanOrEqual(2);
  await expect
    .poll(() => background.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0.1);
  expect(
    await background.evaluate(
      (v: HTMLVideoElement) => v.muted && v.loop && v.playsInline,
    ),
  ).toBe(true);
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", {
      name: "Play / select club or country",
      exact: false,
    })
    .click();
  if (clubs) {
    await page
      .getByLabel("Competition", { exact: true })
      .selectOption(clubs.competition);
    await expect(
      page
        .getByLabel("Home team", { exact: true })
        .locator(`option[value="${clubs.home}"]`),
    ).toHaveCount(1);
    await page
      .getByLabel("Home team", { exact: true })
      .selectOption(clubs.home);
    await page
      .getByLabel("Away team", { exact: true })
      .selectOption(clubs.away);
  }
  const launch = page.getByRole("button", { name: "Play selected real teams" });
  await expect(launch).toBeEnabled();
  await launch.click();
  const selection = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("adigunfifa2027:real-match")!),
  );
  expect(selection.source).toBe("ESPN public football data");
  expect(Date.now() - Date.parse(selection.retrievedAt)).toBeLessThan(600000);
  expect(selection.home.id).not.toBe(selection.away.id);
  const frame = page.frameLocator(".match-frame");
  const snapshot = () =>
    frame
      .locator("body")
      .evaluate(() => (window as any).adigunMatch?.snapshot());
  const modelLoadingStarted = Date.now();
  await expect
    .poll(async () => (await snapshot())?.characters?.status, {
      timeout: expectedSupporters === 9000 ? 90000 : 30000,
    })
    .toBe("ready");
  console.log(
    "Canonical player rig readiness:",
    ((Date.now() - modelLoadingStarted) / 1000).toFixed(1),
    "seconds",
  );
  await expect
    .poll(async () => (await snapshot())?.supporters?.status)
    .toBe("ready");
  const state = await snapshot();
  expect(state.supporters).toMatchObject({
    count: expectedSupporters,
    actors: 4,
    poses: 2,
    views: 4,
    visible: true,
    fallbackVisible: false,
  });
  expect(state.characters.loaded).toBe(22);
  expect(state.characters.independentSkeletons).toBe(22);
  expect(state.characters.model).toBe(
    mobile ? "football-player-mobile.glb" : "football-player.glb",
  );
  expect(
    state.players.map((p: any) => [p.externalId, p.name, p.number]),
  ).toEqual(
    [...selection.home.lineup, ...selection.away.lineup].map((p: any) => [
      p.id,
      p.name,
      p.number,
    ]),
  );
  await expect(frame.locator("#model-status")).not.toBeVisible();
  await page.screenshot({
    path: `test-results/live-${mobile ? "phone" : "desktop"}${clubs ? `-${clubs.competition}-${clubs.home}-${clubs.away}` : ""}.png`,
  });
  return { frame, snapshot, selection };
}
test("real production squads enter gameplay and Continue restores the paused match", async ({
  page,
}) => {
  const { frame, snapshot, selection } = await launchRealMatch(page, false);
  await frame.locator("#pitch").click();
  await page.keyboard.down("d");
  await page.waitForTimeout(400);
  await page.keyboard.up("d");
  await frame.locator("#menu").click();
  const before = await snapshot();
  await page.getByLabel("Exit football to console").click();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("adigunfifa2027:active-match:v1")!),
  );
  expect(saved.time).toBe(before.time);
  expect(JSON.stringify(saved.players.map((p: any) => [p.x, p.z]))).toBe(
    JSON.stringify(before.players.map((p: any) => [p.x, p.z])),
  );
  await page
    .getByRole("button", { name: "Continue match", exact: false })
    .click();
  await expect.poll(async () => (await snapshot())?.players?.length).toBe(22);
  const after = await snapshot();
  expect(after.time).toBeGreaterThanOrEqual(before.time);
  expect(after.players.map((p: any) => p.externalId)).toEqual(
    [...selection.home.lineup, ...selection.away.lineup].map((p: any) => p.id),
  );
});
test.describe("phone production", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  test("real squads and compact human rigs load through the public service", async ({
    page,
  }) => {
    const { frame } = await launchRealMatch(page, true);
    await expect(frame.locator("#touch")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
});

test("published source-backed UEFA campaign launches actual current squads", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Match library", exact: false })
    .click();
  await page
    .getByRole("button", { name: "UEFA season hub · saved campaigns" })
    .click();
  await expect(
    page.getByLabel("Campaign club", { exact: true }).locator("option"),
  ).toHaveCount(36);
  await page
    .getByRole("button", { name: "Create 2026–27 game campaign" })
    .click();
  await expect(
    page.getByRole("heading", { name: "2026–27 · Arsenal", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Play your next fixture", exact: true })
    .click();
  const frame = page.frameLocator(".match-frame");
  await expect
    .poll(() =>
      frame
        .locator("body")
        .evaluate(
          () => (window as any).adigunMatch?.snapshot().characters?.loaded,
        ),
    )
    .toBe(22);
  const selection = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("adigunfifa2027:real-match")!),
  );
  expect(selection.source).toBe("ESPN public football data");
  expect(Date.now() - Date.parse(selection.retrievedAt)).toBeLessThan(600000);
  expect([selection.home.id, selection.away.id]).toEqual(["114", "359"]);
  expect(selection.controlledTeam).toBe(1);
  const state = await frame
    .locator("body")
    .evaluate(() => (window as any).adigunMatch.snapshot());
  expect(state.controlled).toBeGreaterThanOrEqual(11);
  expect(state.players.map((p: any) => p.externalId)).toEqual(
    [...selection.home.lineup, ...selection.away.lineup].map((p: any) => p.id),
  );
});

test("actual German squads use sourced strips and the reconstructed home venue", async ({
  page,
}) => {
  const { snapshot, selection } = await launchRealMatch(
    page,
    false,
    {
      competition: "ger.1",
      home: "132",
      away: "124",
    },
    9000,
  );
  expect([selection.home.id, selection.away.id]).toEqual(["132", "124"]);
  const characters = (await snapshot()).characters;
  for (const palette of characters.kitPalettes) {
    expect(palette.sourceCompetition).toBe("ger.1");
    expect(palette.season).toBe("2026-27");
    expect(palette.patternsLoaded).toBe(3);
  }
  expect(characters.uniformColors[1]).toMatchObject({
    shorts: "ff0000",
    socks: "ff0000",
  });
  expect(characters.uniformColors[12]).toMatchObject({
    shorts: "000000",
    socks: "ffdd00",
  });
  await expect
    .poll(async () => (await snapshot()).portrait.status)
    .toBe("ready");
  await expect
    .poll(async () => (await snapshot()).supporters.status)
    .toBe("ready");
  const state = await snapshot();
  expect(state.venue).toMatchObject({
    id: "allianz-arena",
    status: "ready",
    tiers: 3,
    sourceCommit: "24ef369da726b948f7b523b0eb68028408109225",
  });
  expect(state.supporters.count).toBe(9000);
  expect(state.camera.position[1]).toBeLessThan(31);
  expect(state.portrait.displayedId).toBe(
    state.players[state.controlled].externalId,
  );
  expect(state.portrait.visible).toBe(true);
});

test("actual national squads use licensed country kits and real shirt numbers", async ({
  page,
}) => {
  const { snapshot, selection } = await launchRealMatch(page, false, {
    competition: "fifa.friendly",
    home: "657",
    away: "448",
  });
  const state = await snapshot();
  expect(state.characters.kitPalettes.map((p: any) => p.season)).toEqual([
    "2026",
    "2026",
  ]);
  expect(
    state.characters.kitPalettes.map((p: any) => p.patternsLoaded),
  ).toEqual([3, 3]);
  expect(state.characters.uniformColors[1]).toMatchObject({
    shortsPattern: true,
    socksPattern: false,
    shorts: "009b68",
    socks: "009b68",
  });
  expect(state.characters.uniformColors[12]).toMatchObject({
    shortsPattern: true,
    socksPattern: true,
    shorts: "000040",
    socks: "fe080a",
  });
  for (const team of [selection.home, selection.away]) {
    expect(new Set(team.lineup.map((p: any) => p.number)).size).toBe(11);
    for (const p of team.lineup) {
      if (!p.numberSource) continue;
      expect(p.numberSource.teamId).toBe(team.id);
      expect(Date.parse(p.numberSource.date)).toBeLessThanOrEqual(Date.now());
      expect(p.numberSource.url).toMatch(
        /^https:\/\/www\.espn\.com\/soccer\/match\/_\/gameId\/\d+$/,
      );
    }
  }
});

test("Manchester United host Arsenal at Old Trafford", async ({ page }) => {
  const { snapshot } = await launchRealMatch(
    page,
    false,
    { competition: "eng.1", home: "360", away: "359" },
    9000,
  );
  expect((await snapshot()).venue).toMatchObject({
    id: "old-trafford",
    status: "ready",
    supporters: 9000,
    sourceCommit: "24ef369da726b948f7b523b0eb68028408109225",
  });
});

test("Real Madrid host Barcelona at the renovated Bernabéu", async ({
  page,
}) => {
  const { snapshot } = await launchRealMatch(
    page,
    false,
    { competition: "esp.1", home: "86", away: "83" },
    9000,
  );
  const madrid = await snapshot();
  expect(madrid.characters.goalkeeperKits[0]).toMatchObject({
    shirt: "#FFF900",
    loaded: 5,
  });
  expect(madrid.characters.uniformColors[0]).toMatchObject({
    shorts: "fff900",
    socks: "fff900",
    shortsPattern: true,
    socksPattern: true,
  });
  expect(madrid.venue).toMatchObject({
    id: "bernabeu",
    status: "ready",
    tiers: 4,
    supporters: 9000,
    sourceCommit: "24ef369da726b948f7b523b0eb68028408109225",
  });
});
