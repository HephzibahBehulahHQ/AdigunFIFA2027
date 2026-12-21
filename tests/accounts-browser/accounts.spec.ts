// Synthetic transport tests exercise the real native UI. They do not certify
// hosted email delivery, database policies, or production privacy.
import { test, expect } from "@playwright/test";
const A = "11111111-1111-4111-8111-111111111111";
test("registration, separate sign-in, challenge resume and keyboard close use the native account dialog", async ({
  page,
}) => {
  let pending = false,
    mode = "",
    emails = 0;
  await page.route("**/api/account", async (route) => {
    const body = route.request().postDataJSON();
    let value: any = { step: "guest", trialAvailable: true, remainingMs: 0 };
    if (["guest", "resume"].includes(body.step) && pending)
      value = {
        ...value,
        challengePending: true,
        mode,
        challengeID: "fixture-challenge",
      };
    if (body.step === "cancel") {
      pending = false;
      value = { step: "cancelled" };
    }
    if (body.step === "begin") {
      emails++;
      pending = true;
      mode = body.mode;
      value = { step: "verify", challengeID: "fixture-challenge" };
    }
    if (body.step === "verify") {
      pending = false;
      value = {
        step: mode === "register" ? "registered" : "signed-in",
        userID: A,
        identityEpoch: "fixture-session",
        email: "fixture@example.test",
        remainingMs: 3600000,
      };
    }
    await route.fulfill({ json: value });
  });
  await page.goto("/#profile");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await dialog
    .getByLabel("Email", { exact: true })
    .fill("fixture@example.test");
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("synthetic-fixture-password");
  await dialog
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(
    dialog.getByRole("textbox", { name: "Email code", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Email code", exact: true }),
  ).toBeVisible();
  expect(emails).toBe(1);
  await page.reload();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Email code", exact: true })
    .fill("123456");
  await page
    .getByRole("button", { name: "Verify email code", exact: true })
    .click();
  await expect(dialog.getByRole("status")).toContainText("Account created");
  await expect(dialog.getByLabel("Password", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sign out", exact: true }),
  ).toHaveCount(0);
  await dialog
    .getByLabel("Email", { exact: true })
    .fill("fixture@example.test");
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("synthetic-fixture-password");
  await dialog.getByRole("button", { name: "Sign in", exact: true }).click();
  await dialog
    .getByRole("textbox", { name: "Email code", exact: true })
    .fill("123456");
  await dialog
    .getByRole("button", { name: "Verify email code", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Sign out", exact: true }),
  ).toBeVisible();
  expect(emails).toBe(2);
});
for (const [language, signIn, email, password, close] of [
  ["en", "Sign in", "Email", "Password", "Close"],
  ["de", "Anmelden", "E-Mail", "Passwort", "Schließen"],
  ["yo", "Wọlé", "Ímeèlì", "Ọ̀rọ̀ aṣínà", "Pa dé"],
  ["pcm", "Sign in", "Email", "Password", "Close"],
])
  test(`native ${language} account form remains reachable on a short phone viewport`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await page.addInitScript(
      ({ language }) =>
        localStorage.setItem(
          "adigunfifa2027:preferences",
          JSON.stringify({ language, theme: "light" }),
        ),
      { language },
    );
    await page.route("**/api/account", (route) =>
      route.fulfill({
        json: { step: "guest", remainingMs: 0, trialAvailable: true },
      }),
    );
    await page.goto("/#profile");
    const continueGuest = {
      en: "Continue as guest",
      de: "Als Gast fortfahren",
      yo: "Tẹ̀síwájú gẹ́gẹ́ bí àlejò",
      pcm: "Continue as guest",
    }[language]!;
    await expect(
      page.getByRole("button", { name: continueGuest, exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: signIn, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel(email, { exact: true })).toBeVisible();
    await expect(dialog.getByLabel(password, { exact: true })).toBeVisible();
    const bounds = await dialog.boundingBox();
    expect(bounds!.height).toBeLessThanOrEqual(296);
    await dialog.getByRole("button", { name: close, exact: true }).click();
    await expect(dialog).toHaveCount(0);
  });

test("same browser account change conceals both tabs and preserves separately scoped native progress", async ({
  page,
  context,
}) => {
  const B = "22222222-2222-4222-8222-222222222222";
  let owner: string | null = A;
  await context.addInitScript(
    ({ A }) => {
      if (
        !localStorage.getItem("adigunfifa2027:account:accepted-epoch") &&
        localStorage.getItem("adigunfifa2027:account:signed-out") !== "1"
      )
        localStorage.setItem(
          "adigunfifa2027:account:accepted-epoch",
          "fixture-" + A,
        );
    },
    { A },
  );
  await context.route("**/api/account", async (route) => {
    const body = route.request().postDataJSON();
    let value: any = { step: "guest", remainingMs: 0 };
    if (body.step === "sign-out") {
      owner = null;
      value = { step: "signed-out", remoteRevocationConfirmed: true };
    } else if (body.step === "begin")
      value = { step: "verify", challengeID: "fixture-B" };
    else if (body.step === "verify") {
      owner = B;
    } else if (body.step === "cancel") value = { step: "cancelled" };
    if (owner && (body.step === "guest" || body.step === "verify"))
      value = {
        step: "signed-in",
        userID: owner,
        identityEpoch: "fixture-" + owner,
        remainingMs: 3600000,
      };
    await route.fulfill({ json: value });
  });
  await page.goto("/#profile");
  await page
    .getByLabel("Player name", { exact: true })
    .fill("A private nickname");
  const second = await context.newPage();
  await second.goto("/#profile");
  await expect(second.getByLabel("Player name", { exact: true })).toHaveValue(
    "A private nickname",
  );
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByLabel("Player name", { exact: true })).toHaveCount(0);
  await expect(second.getByLabel("Player name", { exact: true })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Email", { exact: true })
    .fill("fixture-b@example.test");
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("synthetic-fixture-password");
  await dialog.getByRole("button", { name: "Sign in", exact: true }).click();
  await dialog
    .getByRole("textbox", { name: "Email code", exact: true })
    .fill("123456");
  await dialog
    .getByRole("button", { name: "Verify email code", exact: true })
    .click();
  await expect(page.getByLabel("Player name", { exact: true })).toHaveValue(
    "Player One",
  );
  const preserved = await page.evaluate(
    ({ A }) =>
      localStorage.getItem(
        `adigunfifa2027:owner:${A}:adigunfifa2027:console:v1`,
      ),
    { A },
  );
  expect(JSON.parse(preserved!).name).toBe("A private nickname");
  await second.close();
});

test("native named browser projects rename without losing current progress and reopen durable content", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (
      !localStorage.getItem("adigunfifa2027:account:accepted-epoch") &&
      localStorage.getItem("adigunfifa2027:account:signed-out") !== "1"
    )
      localStorage.setItem(
        "adigunfifa2027:account:accepted-epoch",
        "fixture-projects",
      );
  });
  await page.route("**/api/account", (route) =>
    route.fulfill({
      json: {
        step: "signed-in",
        userID: A,
        identityEpoch: "fixture-projects",
        email: "fixture@example.test",
        remainingMs: 3600000,
      },
    }),
  );
  await page.goto("/#profile");
  await page.getByLabel("Player name", { exact: true }).fill("Saved player");
  await page
    .getByRole("button", { name: "Save game progress", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Save game progress",
    exact: true,
  });
  await dialog.getByLabel("Project name", { exact: true }).fill("Ìrìn ⚽");
  await dialog
    .getByRole("combobox", { name: "Destination", exact: true })
    .selectOption("browser");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog.getByRole("status")).toContainText(
    "Saved in this browser",
  );
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await page
    .getByLabel("Player name", { exact: true })
    .fill("Current unsaved player");
  const projects = page.locator(".native-projects");
  await projects.getByLabel("Project name", { exact: true }).fill("Renamed ⚽");
  await projects.getByRole("button", { name: "Rename", exact: true }).click();
  await expect(projects.getByRole("status")).toContainText("Project renamed");
  await expect(page.getByLabel("Player name", { exact: true })).toHaveValue(
    "Current unsaved player",
  );
  await page.reload();
  await expect(page.getByLabel("Player name", { exact: true })).toHaveValue(
    "Current unsaved player",
  );
  await projects.getByRole("button", { name: "Reopen", exact: true }).click();
  await expect(page.getByLabel("Player name", { exact: true })).toHaveValue(
    "Saved player",
  );
  await expect(
    projects.getByLabel("Project name", { exact: true }),
  ).toHaveValue("Renamed ⚽");
});

test("mode changes fence credential editing until challenge cancellation acknowledges", async ({
  page,
}) => {
  let release!: () => void,
    observed!: () => void,
    begins = 0;
  const cancellation = new Promise<void>((resolve) => {
    release = resolve;
  });
  const started = new Promise<void>((resolve) => {
    observed = resolve;
  });
  await page.route("**/api/account", async (route) => {
    const body = route.request().postDataJSON();
    if (body.step === "cancel") {
      observed();
      await cancellation;
      await route.fulfill({ json: { step: "cancelled" } });
      return;
    }
    if (body.step === "begin") {
      begins++;
      await route.fulfill({
        json: { step: "verify", challengeID: "delayed-cancel-fixture" },
      });
      return;
    }
    await route.fulfill({ json: { step: "guest", remainingMs: 0 } });
  });
  await page.goto("/#profile");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await started;
  try {
    await expect(dialog.getByLabel("Email", { exact: true })).toBeDisabled();
    await expect(dialog.getByLabel("Password", { exact: true })).toBeDisabled();
  } finally {
    release();
  }
  await dialog
    .getByLabel("Email", { exact: true })
    .fill("fixture-mode@example.test");
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("synthetic-mode-password");
  await dialog
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(
    dialog.getByRole("textbox", { name: "Email code", exact: true }),
  ).toBeVisible();
  expect(begins).toBe(1);
});

test("offline logout intent survives reload and focus despite a still-valid provider fixture session", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (
      !localStorage.getItem("adigunfifa2027:account:accepted-epoch") &&
      localStorage.getItem("adigunfifa2027:account:signed-out") !== "1"
    )
      localStorage.setItem(
        "adigunfifa2027:account:accepted-epoch",
        "fixture-offline",
      );
  });
  let restores = 0;
  await page.route("**/api/account", async (route) => {
    const body = route.request().postDataJSON();
    if (body.step === "sign-out") {
      await route.abort();
      return;
    }
    if (body.step === "resume") {
      await route.fulfill({ json: { step: "resume" } });
      return;
    }
    if (body.step === "guest") restores++;
    await route.fulfill({
      json: {
        step: "signed-in",
        userID: A,
        identityEpoch: "fixture-offline",
        email: "fixture@example.test",
        remainingMs: 3600000,
      },
    });
  });
  await page.goto("/#profile");
  await page
    .getByLabel("Player name", { exact: true })
    .fill("A offline private workspace");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Remote sign-out could not be confirmed",
  );
  const before = restores;
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Player name", { exact: true })).toHaveCount(0);
  await page.evaluate(() => {
    window.dispatchEvent(new Event("blur"));
    window.dispatchEvent(new Event("focus"));
  });
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  expect(restores).toBe(before);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByLabel("Email", { exact: true }),
  ).toBeVisible();
  expect(restores).toBe(before);
});

test("guest continuity resumes its immutable lease, exports native progress after expiry and never becomes member recovery", async ({
  page,
}) => {
  const G = "33333333-3333-4333-8333-333333333333",
    G2 = "44444444-4444-4444-8444-444444444444";
  let now = 1800000000000,
    deadline = 0,
    member = false,
    continuity = G,
    starts = 0;
  let holdExpiredStatus = false;
  const pendingExpired: Array<() => void> = [];
  await page.clock.install({ time: new Date(now) });
  await page.route("**/api/account", async (route) => {
    const body = route.request().postDataJSON();
    let value: any = { step: "resume" };
    if (body.step === "guest") {
      if (member)
        value = {
          step: "signed-in",
          userID: A,
          identityEpoch: "fixture-member-after-guest",
          remainingMs: 3600000,
        };
      else {
        if (body.allowStart && deadline === 0) {
          deadline = now + 240000;
          starts++;
        }
        value = deadline
          ? {
              step: "guest",
              expiresAt: deadline,
              serverNow: now,
              continuityID: continuity,
              remainingMs: Math.max(0, deadline - now),
              trialAvailable: false,
            }
          : { step: "guest", remainingMs: 0, trialAvailable: true };
      }
    }
    if (body.step === "begin")
      value = { step: "verify", challengeID: "guest-followup-fixture" };
    if (body.step === "verify") {
      member = true;
      continuity = G2;
      value = {
        step: "signed-in",
        userID: A,
        identityEpoch: "fixture-member-after-guest",
        remainingMs: 3600000,
      };
    }
    if (body.step === "sign-out") {
      member = false;
      continuity = G2;
      value = { step: "signed-out", remoteRevocationConfirmed: true };
    }
    if (body.step === "guest" && holdExpiredStatus)
      await new Promise<void>((resolve) => pendingExpired.push(resolve));
    await route.fulfill({ json: value });
  });
  await page.goto("/#profile");
  await expect(page.getByLabel("Player name", { exact: true })).toHaveCount(0);
  await page
    .getByRole("button", { name: "Continue as guest", exact: true })
    .click();
  await expect(page.locator(".guest-trial-banner")).toBeVisible();
  const guestSeasonID = await page.evaluate(async () => {
    const core = await import("/src/ucl/core.js"),
      store = await import("/src/ucl/store.js");
    const teams = Array.from({ length: 36 }, (_, index) => ({
      id: String(index + 1),
      name: `Guest season fixture ${index + 1}`,
      country: `Fixture association ${index % 9}`,
      pot: Math.floor(index / 9) + 1,
    }));
    const season = core.createSeason(teams, {
      userTeamId: "1",
      season: "Guest fixture season",
      venue: "Guest fixture venue",
    });
    await store.saveSeason(season);
    return season.id;
  });
  await expect(
    page.getByRole("button", { name: "Sign out", exact: true }),
  ).toHaveCount(0);
  await page
    .getByLabel("Player name", { exact: true })
    .fill("Guest fixture player");
  await page
    .getByRole("button", { name: "Save game progress", exact: true })
    .click();
  const save = page.getByRole("dialog", {
    name: "Save game progress",
    exact: true,
  });
  await save
    .getByLabel("Project name", { exact: true })
    .fill("Guest fixture ⚽");
  await save
    .getByRole("combobox", { name: "Destination", exact: true })
    .selectOption("browser");
  await save.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator(".native-projects > article")).toContainText(
    "Guest fixture ⚽",
  );
  await save.getByRole("button", { name: "Close", exact: true }).click();
  const originalDeadline = deadline;
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const pendingForm = page.getByRole("dialog");
  await pendingForm
    .getByLabel("Email", { exact: true })
    .fill("pending-guest-fixture@example.test");
  now += 30000;
  await page.clock.fastForward(30000);
  await expect(pendingForm).toBeVisible();
  await expect(pendingForm.getByLabel("Email", { exact: true })).toHaveValue(
    "pending-guest-fixture@example.test",
  );
  await pendingForm.getByRole("button", { name: "Close", exact: true }).click();
  now += 15000;
  await page.clock.fastForward(15000);
  await page.reload();
  await expect(page.getByLabel("Player name", { exact: true })).toHaveValue(
    "Guest fixture player",
  );
  await expect(page.locator(".native-projects > article")).toContainText(
    "Guest fixture ⚽",
  );
  expect(starts).toBe(1);
  expect(deadline).toBe(originalDeadline);
  now = deadline;
  await page.clock.fastForward(195000);
  await expect(
    page.getByRole("heading", {
      name: "Keep your guest progress",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByLabel("Player name", { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Continue as guest", exact: true }),
  ).toHaveCount(0);
  await page.getByLabel("Project name", { exact: true }).fill("Guest kept ⚽");
  holdExpiredStatus = true;
  const checkingRecovery = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/account") &&
      response.request().postDataJSON()?.step === "guest",
  );
  await page.evaluate(() => dispatchEvent(new Event("focus")));
  await expect(
    page.getByText("Checking account…", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Project name", { exact: true })).toBeHidden();
  holdExpiredStatus = false;
  for (const release of pendingExpired.splice(0)) release();
  await checkingRecovery;
  await expect(
    page.getByRole("heading", {
      name: "Keep your guest progress",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByLabel("Project name", { exact: true })).toHaveValue(
    "Guest kept ⚽",
  );
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download a file", exact: true })
    .click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("Guest kept ⚽.json");
  const stream = await file.createReadStream();
  const chunks = [];
  for await (const chunk of stream!) chunks.push(chunk);
  const content = JSON.parse(Buffer.concat(chunks).toString());
  expect(content.name).toBe("Guest fixture player");
  expect(content.project.name).toBe("Guest kept ⚽");
  expect(content.project.destination).toBe("file");
  const seasonDownload = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download season file", exact: true })
    .click();
  const seasonFile = await seasonDownload;
  expect(seasonFile.suggestedFilename()).toBe("ADIGUNFIFA2027-season.json");
  const seasonStream = await seasonFile.createReadStream(),
    seasonChunks = [];
  for await (const chunk of seasonStream!) seasonChunks.push(chunk);
  const nativeSeason = JSON.parse(Buffer.concat(seasonChunks).toString());
  expect(nativeSeason.format).toBe("ucl-season");
  expect(nativeSeason.version).toBe(1);
  expect(nativeSeason.season.id).toBe(guestSeasonID);
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Keep your guest progress",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByLabel("Player name", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Email", { exact: true })
    .fill("guest-fixture@example.test");
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("synthetic-guest-fixture-password");
  await dialog.getByRole("button", { name: "Sign in", exact: true }).click();
  await dialog.getByLabel("Email code", { exact: true }).fill("123456");
  await dialog
    .getByRole("button", { name: "Verify email code", exact: true })
    .click();
  await expect(page.getByLabel("Player name", { exact: true })).not.toHaveValue(
    "Guest fixture player",
  );
  await expect(page.locator(".native-projects > article")).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Keep your guest progress",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Continue as guest", exact: true }),
  ).toHaveCount(0);
  const retiredLease = await page.evaluate(async () => {
    const response = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ step: "guest", allowStart: true }),
    });
    return response.json();
  });
  expect(retiredLease.remainingMs).toBe(0);
  expect(retiredLease.expiresAt).toBe(originalDeadline);
  expect(retiredLease.continuityID).toBe(G2);
  await expect(
    page.getByText(
      "Your four-minute guest trial has ended. Sign in to continue.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Keep your guest progress",
      exact: true,
    }),
  ).toHaveCount(0);
  expect(starts).toBe(1);
  expect(deadline).toBe(originalDeadline);
});

for (const scenario of ["file", "older-browser", "legacy"]) {
  test(`renaming a newer browser row preserves ${scenario} working provenance and requires copy`, async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem(
        "adigunfifa2027:account:accepted-epoch",
        "fixture-rename-revision",
      ),
    );
    await page.route("**/api/account", (route) =>
      route.fulfill({
        json: {
          step: "signed-in",
          userID: A,
          identityEpoch: "fixture-rename-revision",
          remainingMs: 3600000,
        },
      }),
    );
    await page.goto("/#profile");
    await page.getByLabel("Player name", { exact: true }).waitFor();
    const seeded = await page.evaluate(
      async ({ scenario, A }) => {
        const { freshSave, SAVE_KEY } = await import("/src/state.js"),
          store = await import("/src/account/projects.js");
        const original = await store.writeProject(
          { ...freshSave(), name: "Original browser content" },
          "Native earlier",
        );
        const newer = await store.writeProject(
          { ...original, name: "Newer browser content" },
          "Native newer",
        );
        const working = {
          ...original,
          name: "Working " + scenario,
          project: { ...original.project },
        };
        if (scenario === "legacy") {
          delete working.project.destination;
          working.project.revision = 3;
        }
        return {
          original,
          newer,
          working,
          key: `adigunfifa2027:owner:${A}:` + SAVE_KEY,
        };
      },
      { scenario, A },
    );
    if (scenario !== "file")
      await page.addInitScript(
        ({ key, working }) =>
          localStorage.setItem(key, JSON.stringify(working)),
        seeded,
      );
    await page.reload();
    if (scenario === "file")
      await page
        .locator('input[type="file"][accept="application/json,.json"]')
        .setInputFiles({
          name: "earlier-native.json",
          mimeType: "application/json",
          buffer: Buffer.from(JSON.stringify(seeded.working)),
        });
    await expect(page.getByLabel("Player name", { exact: true })).toHaveValue(
      "Working " + scenario,
    );
    const row = page.locator(".native-projects > article").first();
    await row
      .getByLabel("Project name", { exact: true })
      .fill("Renamed newest");
    await row.getByRole("button", { name: "Rename", exact: true }).click();
    await expect(
      page.locator('.native-projects > p[role="status"]'),
    ).toContainText("Project renamed.");
    const working = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      seeded.key,
    );
    expect(working.name).toBe("Working " + scenario);
    expect(working.project.id).toBe(seeded.original.project.id);
    expect(working.project.destination).toBe(
      scenario === "file"
        ? "file"
        : scenario === "legacy"
          ? undefined
          : "browser",
    );
    expect(working.project.revision).toBe(
      scenario === "file" ? 0 : scenario === "legacy" ? 3 : 1,
    );
    await page
      .getByRole("button", { name: "Save game progress", exact: true })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Save game progress",
      exact: true,
    });
    await dialog
      .getByLabel("Project name", { exact: true })
      .fill("Working must conflict");
    await dialog
      .getByRole("combobox", { name: "Destination", exact: true })
      .selectOption("browser");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(dialog.getByRole("status")).toContainText(
      "changed in another tab",
    );
    const preserved = await page.evaluate(
      async (id) => (await import("/src/account/projects.js")).readProject(id),
      seeded.original.project.id,
    );
    expect(preserved.name).toBe("Newer browser content");
    expect(preserved.project.name).toBe("Renamed newest");
    expect(preserved.project.revision).toBe(3);
    await dialog
      .getByRole("checkbox", { name: "Save as a separate copy", exact: true })
      .check();
    await dialog
      .getByLabel("Project name", { exact: true })
      .fill("Explicit " + scenario + " copy");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(dialog.getByRole("status")).toContainText(
      "Saved in this browser",
    );
    const copied = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      seeded.key,
    );
    expect(copied.name).toBe("Working " + scenario);
    expect(copied.project.id).not.toBe(seeded.original.project.id);
    expect(copied.project.revision).toBe(1);
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
  });
}
