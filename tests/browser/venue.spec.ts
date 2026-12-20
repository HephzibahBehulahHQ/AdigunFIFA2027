import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
for (const [id, title, file, credit, tiers] of [
  ["allianz-arena", "Bayern", "european-kit", "Allianz", 3],
  ["old-trafford", "United", "old-trafford", "Old Trafford", 3],
  ["bernabeu", "Madrid", "bernabeu", "Bernabéu", 4],
] as const)
  for (const mobile of [false, true])
    test.describe(`${title} sourced home venue ${mobile ? "touch" : "desktop"}`, () => {
      test.use({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1280, height: 720 },
        hasTouch: mobile,
        isMobile: mobile,
      });
      test("source venue preserves native players, controls and saved club identity", async ({
        page,
      }) => {
        const selection = JSON.parse(
          readFileSync(
            new URL("../fixtures/" + file + "-match.json", import.meta.url),
            "utf8",
          ),
        );
        test.setTimeout(180000);
        await page.addInitScript(
          (selection) =>
            sessionStorage.setItem(
              "adigunfifa2027:real-match",
              JSON.stringify(selection),
            ),
          selection,
        );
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
          .poll(async () => (await state())?.characters?.loaded, {
            timeout: 90000,
          })
          .toBe(22);
        await expect
          .poll(async () => (await state())?.supporters?.status, {
            timeout: 60000,
          })
          .toBe("ready");
        if (!mobile)
          await expect
            .poll(async () => (await state()).camera.position[1])
            .toBeLessThan(31);
        const first = await state();
        expect(first.venue).toMatchObject({
          id: id,
          status: "ready",
          tiers,
          sourceCommit: "24ef369da726b948f7b523b0eb68028408109225",
          supporters: 9000,
        });
        expect(first.supporters.count).toBe(9000);
        expect(first.players.map((p: any) => p.externalId)).toEqual(
          [...selection.home.lineup, ...selection.away.lineup].map((p) => p.id),
        );
        const controlled = first.controlled,
          before = first.players[controlled];
        if (mobile) {
          const target = await page
            .locator('#touch [data-key="d"]')
            .boundingBox();
          expect(target).not.toBeNull();
          const client = await page.context().newCDPSession(page);
          try {
            await client.send("Input.dispatchTouchEvent", {
              type: "touchStart",
              touchPoints: [
                {
                  x: target!.x + target!.width / 2,
                  y: target!.y + target!.height / 2,
                },
              ],
            });
            await expect
              .poll(
                async () => {
                  const p = (await state()).players[controlled];
                  return Math.hypot(p.x - before.x, p.z - before.z);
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
                  const p = (await state()).players[controlled];
                  return Math.hypot(p.x - before.x, p.z - before.z);
                },
                { timeout: 20000 },
              )
              .toBeGreaterThan(0.2);
          } finally {
            await page.keyboard.up("w");
          }
        }
        await page.screenshot({
          path: `test-results/${id}-venue-${mobile ? 390 : 1280}.png`,
        });
        await page.getByLabel("Pause match", { exact: true }).click();
        await expect(page.locator("#venue-summary")).toContainText(
          "dimensions estimated",
        );
        await expect(
          page.getByRole("link", {
            name: credit + " reconstruction · source and limits",
          }),
        ).toHaveAttribute(
          "href",
          id === "allianz-arena"
            ? "/licenses/allianz-venue.md"
            : "/licenses/" + id + ".md",
        );
        await page.reload();
        await expect
          .poll(async () => (await state())?.venue?.id, { timeout: 60000 })
          .toBe(id);
        expect(errors).toEqual([]);
      });
    });
