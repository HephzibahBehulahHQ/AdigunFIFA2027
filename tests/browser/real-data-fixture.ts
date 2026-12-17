import { readFileSync } from "node:fs";
export const realSelection = JSON.parse(
  readFileSync(new URL("../fixtures/real-match.json", import.meta.url), "utf8"),
);
const envelope = (name: string) =>
  JSON.parse(
    readFileSync(new URL("../fixtures/" + name, import.meta.url), "utf8"),
  );
export async function installFootballFixture(page: any) {
  await page.addInitScript((selection) => {
    if (window !== window.top) return;
    sessionStorage.setItem(
      "adigunfifa2027:real-match",
      JSON.stringify(selection),
    );
  }, realSelection);
  await page.route("**/api/football?**", async (route: any) => {
    const u = new URL(route.request().url()),
      action = u.searchParams.get("action");
    let data: any;
    if (action === "competitions")
      data = {
        source: realSelection.source,
        retrievedAt: realSelection.retrievedAt,
        data: [
          realSelection.competition,
          { id: "nga.1", name: "Nigerian Premier Football League" },
        ],
      };
    else if (action === "teams") data = envelope("real-teams.json");
    else if (action === "roster")
      data = envelope(
        u.searchParams.get("team") === "359"
          ? "arsenal-roster.json"
          : "chelsea-roster.json",
      );
    else
      data = {
        source: realSelection.source,
        retrievedAt: realSelection.retrievedAt,
        data: [],
      };
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(data),
    });
  });
}
export async function launchSelectedTeams(page: any) {
  await page.getByRole("button", { name: "Play selected real teams" }).click();
  await page.frameLocator(".match-frame").locator("#pitch").click();
}
