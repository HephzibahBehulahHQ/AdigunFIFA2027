import { test, expect } from "@playwright/test";
test("an unavailable first-visit source shows an honest error instead of fictional backdrop teams", async ({
  page,
}) => {
  await page.route("**/football/footage/*.mp4", (route) => route.abort());
  await page.route("**/api/football?**", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Provider unavailable" }),
    }),
  );
  await page.goto("/");
  const frame = page.frameLocator("iframe.stadium-backdrop");
  await expect(frame.locator("#error")).toContainText(
    "sourced football backdrop is unavailable",
  );
  await expect(frame.locator("#hud")).not.toBeVisible();
  expect(
    await frame.locator("body").evaluate(() => !!(window as any).adigunMatch),
  ).toBe(false);
  await expect(page.locator(".opening-option")).toHaveCount(6);
  await expect(
    page.getByRole("navigation", { name: "Football opening menu" }),
  ).toBeVisible();
});
