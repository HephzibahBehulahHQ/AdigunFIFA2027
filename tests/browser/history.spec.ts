import { test, expect } from "@playwright/test";
import { installFootballFixture } from "./real-data-fixture";
for (const viewport of [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
])
  test(`historical archive filters real records and preserves shootout results at ${viewport.width}`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    await page.setViewportSize(viewport);
    await installFootballFixture(page);
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "Football opening menu" })
      .getByRole("button", { name: "Match library", exact: false })
      .click();
    await page
      .getByRole("button", {
        name: "Historical World Cup matches",
        exact: false,
      })
      .click();
    await expect(
      page.getByRole("region", {
        name: "Historical World Cup matches",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByText("424 MATCH RECORDS", { exact: false }),
    ).toBeVisible();
    await page
      .getByLabel("World Cup year", { exact: true })
      .selectOption("2022");
    await page.getByLabel("Search historical matches").fill("Argentina");
    await expect(
      page.getByRole("status").filter({ hasText: "7 matching records" }),
    ).toBeVisible();
    const final = page
      .getByRole("row")
      .filter({ hasText: "Argentina vs France" });
    await expect(final).toContainText(
      "3 – 3 after extra time · penalties 4 – 2",
    );
    await expect(final).toContainText("Lusail");
    await expect(
      page.getByRole("link", { name: "OpenFootball community results" }),
    ).toHaveAttribute("href", /80111f3af1dc58cadda66ac90f139cd440ad1dd4/);
    await page
      .getByLabel("Search historical matches")
      .fill("not a real country");
    await expect(
      page.getByText("No published records match these filters."),
    ).toBeVisible();
    let failDomesticOnce = true;
    await page.route("**/football/history/en.1.json", async (route) => {
      if (failDomesticOnce) {
        failDomesticOnce = false;
        await route.fulfill({ status: 503, body: "Temporarily unavailable" });
      } else await route.continue();
    });
    await page.getByLabel("Archive competition").selectOption("en.1");
    await expect(page.getByRole("alert")).toContainText(
      "Historical match archive could not load.",
    );
    await expect(
      page.getByText("424 MATCH RECORDS", { exact: false }),
    ).not.toBeVisible();
    await page.getByRole("button", { name: "Retry archive" }).click();
    await expect(
      page.getByRole("region", {
        name: "Historical domestic league matches",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByText("6130 MATCH RECORDS", { exact: false }),
    ).toBeVisible();
    await expect(
      page.getByText("Latest recorded result: 2026-09-20."),
    ).toBeVisible();
    await page.getByLabel("Match year", { exact: true }).selectOption("2011");
    await page.getByLabel("Search historical matches").fill("Arsenal");
    await expect(
      page
        .getByRole("row")
        .filter({ hasText: "Manchester United vs Arsenal FC" }),
    ).toContainText("8 – 2");
    await expect(
      page.getByRole("link", { name: "Data licence" }),
    ).toHaveAttribute("href", "/licenses/domestic-results.txt");
    await page.getByLabel("Archive competition").selectOption("worldcups");
    await expect(
      page.getByText("424 MATCH RECORDS", { exact: false }),
    ).toBeVisible();
    await expect(page.getByLabel("Search historical matches")).toHaveValue("");
    await expect(
      page.getByLabel("World Cup year", { exact: true }),
    ).toHaveValue("");
    const fits = await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    );
    expect(fits).toBe(true);
  });
