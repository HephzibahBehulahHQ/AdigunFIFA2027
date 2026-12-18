import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";
async function openSquads(page: any) {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Football opening menu" })
    .getByRole("button", {
      name: "Play / select club or country",
      exact: false,
    })
    .click();
}
test("cancelling an old roster body cannot replace the current squad with a connection error", async ({
  page,
}) => {
  await installFootballFixture(page);
  await page.addInitScript(() => {
    const original = window.fetch.bind(window);
    let delayed = false;
    window.fetch = async (input, init) => {
      const response = await original(input, init);
      const url = String(input);
      if (
        !delayed &&
        url.includes("action=roster") &&
        url.includes("team=359")
      ) {
        delayed = true;
        const read = response.json.bind(response);
        Object.defineProperty(response, "json", {
          value: async () => {
            (window as any).rosterBodyStarted = true;
            await new Promise((r) => setTimeout(r, 800));
            init?.signal?.throwIfAborted();
            return read();
          },
        });
      }
      return response;
    };
  });
  await openSquads(page);
  await expect
    .poll(() => page.evaluate(() => (window as any).rosterBodyStarted))
    .toBe(true);
  await page.getByLabel("Home team", { exact: true }).selectOption("363");
  await page.getByLabel("Home team", { exact: true }).selectOption("359");
  await expect(
    page.getByRole("button", { name: "Play selected real teams" }),
  ).toBeEnabled();
  await page.waitForTimeout(1000);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Play selected real teams" }),
  ).toBeEnabled();
});
test("a temporary HTML service failure reports its status and Retry recovers real squads", async ({
  page,
}) => {
  await installFootballFixture(page);
  let failed = false;
  await page.route("**/api/football?**", async (route) => {
    const u = new URL(route.request().url());
    if (u.searchParams.get("action") === "roster" && !failed) {
      failed = true;
      await route.fulfill({
        status: 503,
        contentType: "text/html",
        body: "<html>Temporarily unavailable</html>",
      });
      return;
    }
    await route.fallback();
  });
  await openSquads(page);
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("HTTP 503");
  await expect(alert).not.toContainText("not connected");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Play selected real teams" }),
  ).toBeEnabled();
  await expect(alert).toHaveCount(0);
});
