import { chromium } from "@playwright/test";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
mkdirSync("docs/previews", { recursive: true });
mkdirSync("public/media", { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const context = await b.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: {
      dir: "docs/previews/raw-video",
      size: { width: 1280, height: 720 },
    },
  });
  const p = await context.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://127.0.0.1:3000");
  await p.frameLocator(".stadium-backdrop").locator("#pitch").waitFor();
  await p.waitForTimeout(1400);
  await p.screenshot({ path: "docs/previews/landing.png" });
  await p.getByRole("button", { name: "Enter your console" }).click();
  await p.screenshot({ path: "docs/previews/console.png" });
  await p.getByRole("button", { name: "Kick off", exact: false }).click();
  const f = p.frameLocator(".match-frame");
  await f.locator("#pitch").click();
  await p.keyboard.down("d");
  await p.waitForTimeout(800);
  await p.keyboard.up("d");
  await p.keyboard.press("j");
  await p.waitForTimeout(700);
  await p.screenshot({ path: "docs/previews/match.png" });
  const snapshot = await f
    .locator("body")
    .evaluate(() => window.adigunMatch.snapshot());
  await p.getByLabel("Exit football to console").click();
  await p.getByRole("button", { name: "Settings", exact: true }).click();
  await p.screenshot({ path: "docs/previews/settings.png" });
  const video = p.video();
  await context.close();
  renameSync(await video.path(), "public/media/gameplay.webm");
  const mobile = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  mobile.on("pageerror", (e) => errors.push(e.message));
  await mobile.goto("http://127.0.0.1:3000");
  await mobile.waitForTimeout(1800);
  await mobile.screenshot({ path: "docs/previews/mobile-landing.png" });
  await mobile.getByRole("button", { name: "Quick kick-off" }).click();
  await mobile.frameLocator(".match-frame").locator("#pitch").click();
  await mobile.waitForTimeout(1200);
  await mobile.screenshot({ path: "docs/previews/mobile-match.png" });
  await mobile.close();
  writeFileSync(
    "docs/previews/capture-evidence.json",
    JSON.stringify(
      {
        viewports: [
          { width: 1280, height: 720 },
          { width: 390, height: 844 },
        ],
        nativePlayers: snapshot.players.length,
        actualPasses: snapshot.stats.passes,
        renderBuffer: snapshot.renderer,
        scriptErrors: errors,
        video: "public/media/gameplay.webm",
        note: "Actual browser captures, software-rendered. Not proof of physical controller support or hardware frame rate.",
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    "Captured current official-logo landing, console, match, settings and mobile views; native players:",
    snapshot.players.length,
    "script errors:",
    errors.length,
  );
  if (errors.length) process.exitCode = 1;
} finally {
  await b.close();
}
