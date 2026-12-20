import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { installFootballFixture } from "./real-data-fixture";
const read = (name: string) =>
  JSON.parse(
    readFileSync(new URL("../fixtures/" + name, import.meta.url), "utf8"),
  );
const selection = read("national-kit-match.json"),
  recordings = read("national-api-recordings.json");
const catalogue = JSON.parse(
  readFileSync(
    new URL("../../football/data/kit-palettes.json", import.meta.url),
    "utf8",
  ),
);
test("all newly sourced national-kit PNGs decode in the browser", async ({
  page,
}) => {
  const images = catalogue.records
    .filter((r: any) => r.kind === "national")
    .flatMap((r: any) =>
      Object.values(r.kits).flatMap((k: any) =>
        Object.values(k.patterns).map((p: any) => p.dataUrl),
      ),
    );
  expect(images).toHaveLength(43);
  const sizes = await page.evaluate(
    async (images) =>
      Promise.all(
        images.map(async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          return [image.naturalWidth, image.naturalHeight];
        }),
      ),
    images,
  );
  for (const [w, h] of sizes) {
    expect(w).toBeGreaterThan(0);
    expect(h).toBeGreaterThan(0);
    expect(w).toBeLessThanOrEqual(1024);
    expect(h).toBeLessThanOrEqual(1024);
  }
});
for (const mobile of [false, true])
  test.describe(`national kits ${mobile ? "touch" : "desktop"}`, () => {
    test.use({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1280, height: 720 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    test("Nigeria and England keep actual kits, identities, number evidence and responsive controls", async ({
      page,
    }) => {
      test.setTimeout(180000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      if (mobile) {
        await page.addInitScript(
          (s) =>
            sessionStorage.setItem(
              "adigunfifa2027:real-match",
              JSON.stringify(s),
            ),
          selection,
        );
        await page.goto("/football/?selection=real");
      } else {
        await installFootballFixture(page);
        await page.route("**/api/football?**", async (route) => {
          const u = new URL(route.request().url()),
            a = u.searchParams.get("action");
          let data;
          if (a === "competitions") data = recordings.competitions;
          else if (u.searchParams.get("league") === "fifa.friendly")
            data =
              a === "teams"
                ? recordings.teams
                : recordings.rosters[u.searchParams.get("team") || ""];
          if (data)
            await route.fulfill({
              contentType: "application/json",
              body: JSON.stringify(data),
            });
          else await route.fallback();
        });
        await page.goto("/");
        await page
          .getByRole("navigation", { name: "Football opening menu" })
          .getByRole("button", {
            name: "Play / select club or country",
            exact: false,
          })
          .click();
        await page
          .getByLabel("Competition", { exact: true })
          .selectOption("fifa.friendly");
        await expect(
          page
            .getByLabel("Home team", { exact: true })
            .locator('option[value="657"]'),
        ).toHaveCount(1);
        await page.getByLabel("Home team", { exact: true }).selectOption("657");
        await page.getByLabel("Away team", { exact: true }).selectOption("448");
        await page.getByLabel("Match formation").selectOption("4-4-2");
        await expect(
          page.locator('a[title^="Shirt number from"]').first(),
        ).toBeVisible();
        await page
          .getByRole("button", {
            name: "Play selected real teams",
            exact: false,
          })
          .click();
      }
      const native = mobile ? page : page.frameLocator(".match-frame");
      const state = () =>
        native
          .locator("body")
          .evaluate(() => (window as any).adigunMatch?.snapshot());
      await expect
        .poll(async () => (await state())?.characters?.loaded, {
          timeout: 90000,
        })
        .toBe(22);
      const first = await state();
      expect(first.characters.kitPalettes.map((p: any) => p.season)).toEqual([
        "2026",
        "2026",
      ]);
      expect(
        first.characters.kitPalettes.map((p: any) => p.patternsLoaded),
      ).toEqual([3, 3]);
      expect(first.characters.uniformColors[1]).toMatchObject({
        shortsPattern: true,
        socksPattern: false,
        shorts: "009b68",
        socks: "009b68",
      });
      expect(first.characters.uniformColors[12]).toMatchObject({
        shortsPattern: true,
        socksPattern: true,
        shorts: "000040",
        socks: "fe080a",
      });
      expect(first.players.map((p: any) => [p.externalId, p.number])).toEqual(
        (mobile
          ? [...selection.home.lineup, ...selection.away.lineup]
          : [
              ...[
                "194669",
                "178051",
                "362266",
                "263110",
                "347628",
                "295515",
                "343114",
                "406242",
                "187638",
                "175063",
                "187647",
              ].map((id) =>
                recordings.rosters["657"].data.players.find(
                  (p: any) => p.id === id,
                ),
              ),
              ...[
                "159443",
                "198138",
                "231859",
                "267711",
                "298524",
                "238262",
                "238472",
                "251400",
                "265653",
                "142200",
                "268782",
              ].map((id) =>
                recordings.rosters["448"].data.players.find(
                  (p: any) => p.id === id,
                ),
              ),
            ]
        ).map((p: any) => [p.id, p.number]),
      );
      await native.locator("body").click({ position: { x: 200, y: 260 } });
      const before = await state(),
        id = before.controlled,
        p = before.players[id];
      if (mobile) {
        const box = await native.locator('#touch [data-key="d"]').boundingBox();
        expect(box).not.toBeNull();
        const client = await page.context().newCDPSession(page);
        try {
          await client.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [
              { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 },
            ],
          });
          await expect
            .poll(
              async () => {
                const q = (await state()).players[id];
                return Math.hypot(q.x - p.x, q.z - p.z);
              },
              { timeout: 20000 },
            )
            .toBeGreaterThan(0.2);
        } finally {
          await client.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
          await client.detach();
        }
      } else {
        await page.keyboard.down("w");
        try {
          await expect
            .poll(
              async () => {
                const q = (await state()).players[id];
                return Math.hypot(q.x - p.x, q.z - p.z);
              },
              { timeout: 20000 },
            )
            .toBeGreaterThan(0.2);
        } finally {
          await page.keyboard.up("w");
        }
      }
      await page.screenshot({
        path: `test-results/national-kits-${mobile ? 390 : 1280}.png`,
      });
      await native.getByLabel("Pause match", { exact: true }).click();
      const saved = await native
        .locator("body")
        .evaluate(() =>
          JSON.parse(
            localStorage.getItem("adigunfifa2027:active-match:v1") || "null",
          ),
        );
      expect(
        saved.selection.home.lineup.some((p: any) => p.numberSource?.eventId),
      ).toBe(true);
      if (mobile) {
        await page.reload();
        await expect
          .poll(async () => (await state())?.characters?.loaded, {
            timeout: 90000,
          })
          .toBe(22);
        expect((await state()).players.map((p: any) => p.externalId)).toEqual(
          first.players.map((p: any) => p.externalId),
        );
      }
      expect(errors).toEqual([]);
    });
  });
