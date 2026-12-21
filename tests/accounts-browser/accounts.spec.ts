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
      route.fulfill({ json: { step: "guest", remainingMs: 0 } }),
    );
    await page.goto("/#profile");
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
