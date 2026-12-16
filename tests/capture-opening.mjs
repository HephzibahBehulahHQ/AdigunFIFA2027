import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
mkdirSync("docs/previews/opening", { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
let errors = [];
try {
  for (const [width, height, name] of [
    [1440, 900, "desktop"],
    [390, 844, "phone"],
    [844, 390, "landscape"],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 900,
    });
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://127.0.0.1:3002");
    await p.waitForTimeout(1700);
    await p.screenshot({ path: `docs/previews/opening/${name}.png` });
    const menu = p.getByRole("navigation", { name: "Football opening menu" });
    const settings = menu.getByRole("button", {
      name: "Settings",
      exact: false,
    });
    await settings.click();
    await p.screenshot({ path: `docs/previews/opening/${name}-settings.png` });
    await p.getByLabel("Close submenu").click();
    if (width === 1440) {
      await menu
        .getByRole("button", {
          name: "Play / select club or country",
          exact: false,
        })
        .click();
      await p.getByLabel("Home team", { exact: true }).selectOption("359");
      await p.getByLabel("Away team", { exact: true }).selectOption("363");
      await p
        .getByRole("button", { name: "Play selected real teams" })
        .waitFor({ state: "visible" });
      await p.waitForFunction(
        () => !document.querySelector(".world-launch button").disabled,
      );
      await p.screenshot({ path: "docs/previews/opening/real-squads.png" });
      await p.getByRole("button", { name: "Play selected real teams" }).click();
      await p.frameLocator(".match-frame").locator("#pitch").click();
      await p.waitForTimeout(1000);
      await p.screenshot({
        path: "docs/previews/opening/real-match-development.png",
      });
    }
    await p.close();
  }
  console.log(JSON.stringify({ scriptErrors: errors }));
} finally {
  await browser.close();
}
