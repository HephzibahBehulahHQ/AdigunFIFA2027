// Actual disposable Supabase Auth/PostgREST/Storage + Mailpit and native UI.
// This runner intentionally has no screenshots, traces, videos or DOM dumps.
import { createServer } from "node:https";
import { request as httpRequest } from "node:http";
import { readFile, unlink } from "node:fs/promises";
import { spawn, execFileSync } from "node:child_process";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
const root = new URL("../", import.meta.url);
const expected = {
  FIFA_TEST_APP_URL: "https://127.0.0.1:54443",
  FIFA_TEST_SUPABASE_URL: "https://127.0.0.1:54444",
  FIFA_TEST_SUPABASE_HTTP_URL: "http://127.0.0.1:54321",
  FIFA_TEST_MAILPIT_URL: "http://127.0.0.1:54324",
};
let phase = "preflight",
  runtime,
  browser,
  preview,
  appServer,
  providerServer;
const fatal = (error) => {
  if (
    [
      "mail-delivery-failed",
      "readiness-failed",
      "native-credential-fields-changed",
      "native-credential-form-invalid",
      "native-credential-submit-not-observed",
      "native-credential-begin-not-observed",
    ].includes(error?.message)
  )
    log("fixed failure reason: " + error.message);
  console.error(
    "FIFA isolated provider FAILED at " +
      phase +
      " (" +
      (error?.name || "Error") +
      "); no credentials emitted.",
  );
  process.exit(1);
};
process.on("uncaughtException", fatal);
process.on("unhandledRejection", fatal);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const nativeFetch = globalThis.fetch,
  verifiedTokens = new Map(),
  contextEpoch = new WeakMap();
function log(text) {
  console.log("FIFA isolated provider: " + text);
}
function quietSQL(sql, credentials) {
  execFileSync("psql", ["--no-psqlrc", "--quiet", "--set", "ON_ERROR_STOP=1"], {
    input: sql,
    stdio: ["pipe", "pipe", "pipe"],
    env: {
      ...process.env,
      PGHOST: "127.0.0.1",
      PGPORT: "54322",
      PGDATABASE: "postgres",
      PGUSER: credentials.username,
      PGPASSWORD: credentials.password,
    },
  });
}
function proxy(req, res, target) {
  const path = new URL(req.url, target);
  const upstream = httpRequest(
    {
      hostname: "127.0.0.1",
      port: new URL(target).port,
      method: req.method,
      path: path.pathname + path.search,
      headers: { ...req.headers, host: new URL(target).host },
    },
    (answer) => {
      res.writeHead(answer.statusCode, answer.headers);
      answer.pipe(res);
    },
  );
  upstream.on("error", () => {
    res.writeHead(502);
    res.end();
  });
  req.pipe(upstream);
}
async function listen(server, url) {
  server.listen(Number(new URL(url).port), "127.0.0.1");
  await once(server, "listening");
}
async function ready(url) {
  for (let n = 0; n < 60; n++) {
    try {
      const result = await nativeFetch(url);
      if (result.ok) return;
    } catch {}
    await delay(250);
  }
  throw Error("readiness-failed");
}
async function messages(email) {
  const response = await nativeFetch(
    expected.FIFA_TEST_MAILPIT_URL + "/api/v1/messages?limit=100",
  );
  assert.ok(response.ok);
  const value = await response.json();
  return (value.messages || []).filter((message) =>
    (message.To || []).some((to) => to.Address?.toLowerCase() === email),
  );
}
async function codeFromMail(email, previous) {
  for (let n = 0; n < 60; n++) {
    const found = (await messages(email))[0];
    if (found && found.ID !== previous) {
      const response = await nativeFetch(
        expected.FIFA_TEST_MAILPIT_URL +
          "/api/v1/message/" +
          encodeURIComponent(found.ID),
      );
      assert.ok(response.ok);
      const message = await response.json();
      const code = (message.HTML || message.Text || "").match(
        /<strong>\s*(\d{6,10})\s*<\/strong>/i,
      )?.[1];
      assert.ok(code, "Provider template must contain an actual email OTP");
      return { id: found.ID, code };
    }
    await delay(250);
  }
  throw Error("mail-delivery-failed");
}
async function quotaWindow() {
  log(
    "respecting the unchanged native rate-limit window before the next account phase",
  );
  await delay(31000);
  await delay(31000);
}
async function post(context, path, body, epochOverride) {
  const headers = { Origin: expected.FIFA_TEST_APP_URL };
  const storedEpoch = await context
    .pages()[0]
    .evaluate(() =>
      localStorage.getItem("adigunfifa2027:account:accepted-epoch"),
    );
  if (storedEpoch) headers["X-Account-Epoch"] = storedEpoch;
  if (path.startsWith("/api/account/")) {
    headers["X-Account-Epoch"] =
      epochOverride || storedEpoch || contextEpoch.get(context);
    assert.ok(headers["X-Account-Epoch"]);
  }
  const response = await context.request.post(
    expected.FIFA_TEST_APP_URL + path,
    { headers, data: body },
  );
  const result = { status: response.status(), value: await response.json() };
  if (path === "/api/account" && result.value.step === "signed-in")
    contextEpoch.set(context, result.value.identityEpoch);
  return result;
}
async function verifyMail(page, email, previous) {
  await page
    .getByRole("textbox", { name: "Email code", exact: true })
    .waitFor();
  const mail = await codeFromMail(email, previous);
  await page
    .getByRole("textbox", { name: "Email code", exact: true })
    .fill(mail.code);
  await page
    .getByRole("button", { name: "Verify email code", exact: true })
    .click();
  mail.code = "";
  return mail.id;
}
async function credentials(page, email, password, button) {
  const dialog = page.getByRole("dialog"),
    emailField = dialog.getByLabel("Email", { exact: true }),
    passwordField = dialog.getByLabel(/^(New password|Password)$/);
  await emailField.fill(email);
  await passwordField.fill(password);
  await delay(1100);
  const emailMatches = (await emailField.inputValue()) === email,
    passwordMatches = (await passwordField.inputValue()) === password;
  const valid = await dialog
    .locator("form")
    .evaluate((form) => form.checkValidity());
  log(
    "credential readiness emailMatches=" +
      emailMatches +
      " passwordMatches=" +
      passwordMatches +
      " nativeValid=" +
      valid,
  );
  if (!emailMatches || !passwordMatches)
    throw Error("native-credential-fields-changed");
  if (!valid) throw Error("native-credential-form-invalid");
  await dialog.locator("form").evaluate((form) => {
    form.dataset.fifaSubmitObserved = "0";
    form.addEventListener(
      "submit",
      () => {
        form.dataset.fifaSubmitObserved = "1";
      },
      { once: true },
    );
  });
  let requested = false;
  const isBegin = (request) => {
    try {
      return (
        new URL(request.url()).pathname === "/api/account" &&
        request.method() === "POST" &&
        request.postDataJSON()?.step === "begin"
      );
    } catch {
      return false;
    }
  };
  const observe = (request) => {
    if (isBegin(request)) requested = true;
  };
  page.on("request", observe);
  const begun = page
    .waitForResponse((response) => isBegin(response.request()))
    .then(
      (response) => response,
      () => null,
    );
  try {
    await dialog.getByRole("button", { name: button, exact: true }).click();
    const submitted = await dialog
      .locator("form")
      .evaluate((form) => form.dataset.fifaSubmitObserved === "1");
    log("native submit event observed=" + submitted);
    if (!submitted) throw Error("native-credential-submit-not-observed");
    const response = await begun;
    log(
      "native begin request observed=" +
        requested +
        " responseObserved=" +
        Boolean(response),
    );
    if (!response) throw Error("native-credential-begin-not-observed");
  } finally {
    page.off("request", observe);
  }
}
async function signOut(page) {
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByRole("button", { name: "Sign in", exact: true }).waitFor();
  assert.equal(
    await page.getByLabel("Player name", { exact: true }).count(),
    0,
  );
  assert.equal(await page.locator(".private-avatar").count(), 0);
}
async function signIn(page, email, password, previous) {
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await credentials(page, email, password, "Sign in");
  const mail = await verifyMail(page, email, previous);
  await page.getByRole("button", { name: "Sign out", exact: true }).waitFor();
  return mail;
}
async function register(page, email, password, closeResume = false) {
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await credentials(page, email, password, "Create account");
  await page
    .getByRole("textbox", { name: "Email code", exact: true })
    .waitFor();
  if (closeResume) {
    const first = await codeFromMail(email);
    const count = (await messages(email)).length;
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Close", exact: true })
      .click();
    await page.reload();
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page
      .getByRole("textbox", { name: "Email code", exact: true })
      .waitFor();
    assert.equal(
      (await messages(email)).length,
      count,
      "Close/refresh must not resend mail",
    );
    await page
      .getByRole("textbox", { name: "Email code", exact: true })
      .fill(first.code);
    await page
      .getByRole("button", { name: "Verify email code", exact: true })
      .click();
    first.code = "";
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Sign in", exact: true })
      .waitFor();
    assert.equal(
      await page.getByRole("button", { name: "Sign out", exact: true }).count(),
      0,
    );
    return first.id;
  }
  const mail = await verifyMail(page, email);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Sign in", exact: true })
    .waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Sign out", exact: true }).count(),
    0,
  );
  return mail;
}
async function registeredSignIn(page, email, password, previous) {
  await credentials(page, email, password, "Sign in");
  const mail = await verifyMail(page, email, previous);
  await page.getByRole("button", { name: "Sign out", exact: true }).waitFor();
  return mail;
}
async function storage(url, token, key, method = "GET", body, headers = {}) {
  return nativeFetch(expected.FIFA_TEST_SUPABASE_URL + url, {
    method,
    headers: { apikey: key, Authorization: "Bearer " + token, ...headers },
    body,
  });
}
try {
  for (const [key, value] of Object.entries(expected))
    assert.equal(
      process.env[key],
      value,
      "Only the dedicated loopback provider is allowed",
    );
  assert.ok(
    process.env.FIFA_TEST_STACK_DIR &&
      process.env.FIFA_TEST_CERT_DIR &&
      process.env.NODE_EXTRA_CA_CERTS,
    "Explicit disposable setup and trusted local CA are required",
  );
  const text = await readFile(
    process.env.FIFA_TEST_STACK_DIR + "/status-private.env",
    "utf8",
  );
  const status = Object.fromEntries(
    text
      .split(/\r?\n/)
      .filter((line) => /^[A-Z_]+=/.test(line))
      .map((line) => {
        const split = line.indexOf("=");
        return [line.slice(0, split), JSON.parse(line.slice(split + 1))];
      }),
  );
  assert.equal(status.API_URL, expected.FIFA_TEST_SUPABASE_HTTP_URL);
  const database = new URL(status.DB_URL);
  assert.equal(database.hostname, "127.0.0.1");
  assert.equal(database.port, "54322");
  assert.equal(database.search, "");
  assert.equal(database.pathname, "/postgres");
  const publishable = status.PUBLISHABLE_KEY || status.ANON_KEY;
  assert.ok(
    typeof publishable === "string" &&
      publishable.length > 20 &&
      publishable !== status.SERVICE_ROLE_KEY &&
      publishable !== status.SECRET_KEY,
    "Local CLI public client key is required",
  );
  if (!publishable.startsWith("sb_publishable_"))
    assert.equal(
      JSON.parse(Buffer.from(publishable.split(".")[1], "base64url").toString())
        .role,
      "anon",
      "Only the local public client role is allowed",
    );
  await unlink(process.env.FIFA_TEST_STACK_DIR + "/status-private.env");
  phase = "apply-disposable-product-only-schemas";
  for (const [path, hash] of [
    [
      "supabase/migrations/20261220122000_adigunfifa2027_product_accounts.sql",
      "7a16ffeffeacd559974c16dddce098fcabf860a6ecb5749a12ab65900b06a0d9",
    ],
    [
      "development/proposals/fifa-private-projects-profile.sql",
      "02e3c40388dd488a32f26cac827d60813fd24c6c7a443571bd6982cd9a260f63",
    ],
  ]) {
    const sql = await readFile(new URL(path, root), "utf8");
    assert.equal(
      createHash("sha256").update(sql).digest("hex"),
      hash,
      "Only the source-reviewed product SQL allowlist is accepted",
    );
    quietSQL(sql, database);
  }
  const proof = randomBytes(36).toString("hex"),
    proofHash = createHash("sha256").update(proof).digest("hex"),
    secret = randomBytes(48).toString("hex");
  quietSQL(
    "insert into adigunfifa2027_private.account_worker_key(proof_hash) values(decode('" +
      proofHash +
      "','hex')); notify pgrst, 'reload schema';",
    database,
  );
  phase = "trusted-TLS-and-native-edge-setup";
  const tls = {
    key: await readFile(process.env.FIFA_TEST_CERT_DIR + "/server.key"),
    cert: await readFile(process.env.FIFA_TEST_CERT_DIR + "/server.pem"),
  };
  providerServer = createServer(tls, (req, res) =>
    proxy(req, res, expected.FIFA_TEST_SUPABASE_HTTP_URL),
  );
  await listen(providerServer, expected.FIFA_TEST_SUPABASE_URL);
  const providerHealth = await nativeFetch(
    expected.FIFA_TEST_SUPABASE_URL + "/auth/v1/health",
    { headers: { apikey: publishable } },
  );
  assert.ok(providerHealth.ok, "TLS-verified local Auth must be healthy");
  let dataReady = false;
  for (let n = 0; n < 40; n++) {
    const response = await nativeFetch(
      expected.FIFA_TEST_SUPABASE_URL +
        "/rest/v1/rpc/adigunfifa2027_check_product_password",
      {
        method: "POST",
        headers: {
          apikey: publishable,
          "Content-Type": "application/json",
          "Content-Profile": "public",
        },
        body: JSON.stringify({
          worker_proof: proof,
          email_address: "fifa-readiness@example.test",
          password_proof: "a".repeat(64),
        }),
      },
    );
    if (response.ok && (await response.json()) === false) {
      dataReady = true;
      break;
    }
    await delay(250);
  }
  assert.ok(
    dataReady,
    "The actual local Data API must expose this product's source SQL before account tests begin",
  );
  phase = "bundle-actual-account-worker";
  const bundleDir = process.env.FIFA_TEST_STACK_DIR + "/worker-bundle";
  execFileSync(
    process.execPath,
    [
      new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url)
        .pathname,
      "deploy",
      "--config",
      "wrangler.accounts.toml",
      "--dry-run",
      "--outdir",
      bundleDir,
    ],
    {
      cwd: root,
      env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  phase = "start-native-account-worker";
  runtime = new Miniflare(
    convertV4MiniflareOptions({
      workers: [
        {
          name: "fifa-local-accounts",
          modules: true,
          modulesRoot: bundleDir,
          scriptPath: bundleDir + "/index.js",
          compatibilityDate: "2026-12-01",
          bindings: {
            SUPABASE_URL: expected.FIFA_TEST_SUPABASE_URL,
            SUPABASE_PUBLISHABLE_KEY: publishable,
            ACCOUNT_SECRET: secret,
            ACCOUNT_RPC_PROOF: proof,
            PRODUCT_ACCOUNT_PREFIX: "adigunfifa2027",
            PRIVATE_DATA_ENABLED: "true",
          },
          ratelimits: {
            ACCOUNT_LIMITER: {
              namespace_id: "2027102",
              simple: { limit: 12, period: 60 },
            },
          },
          outboundService: async (request) => {
            const url = new URL(request.url);
            assert.equal(
              url.origin,
              expected.FIFA_TEST_SUPABASE_URL,
              "Worker must never contact hosted providers in this test",
            );
            const response = await nativeFetch(url, {
              method: request.method,
              headers: request.headers,
              body: ["GET", "HEAD"].includes(request.method)
                ? undefined
                : await request.arrayBuffer(),
              redirect: "error",
              signal: AbortSignal.timeout(10000),
            });
            const bearer = request.headers.get("Authorization");
            if (
              url.pathname === "/auth/v1/user" &&
              response.ok &&
              bearer?.startsWith("Bearer ")
            ) {
              const user = await response.clone().json();
              verifiedTokens.set(user.id, bearer.slice(7));
            }
            if (!response.ok)
              log(
                "local " +
                  (url.pathname.startsWith("/rest/")
                    ? "data-rpc"
                    : url.pathname.startsWith("/storage/")
                      ? "storage"
                      : "auth") +
                  " status " +
                  response.status,
              );
            return response;
          },
        },
      ],
    }),
  );
  preview = spawn(
    process.execPath,
    [
      new URL("../node_modules/vite/bin/vite.js", import.meta.url).pathname,
      "preview",
      "--host",
      "127.0.0.1",
      "--port",
      "3004",
      "--strictPort",
    ],
    { cwd: new URL("../", import.meta.url), detached: true, stdio: "ignore" },
  );
  await ready("http://127.0.0.1:3004/");
  appServer = createServer(tls, async (req, res) => {
    if (!req.url.startsWith("/api/account")) {
      proxy(req, res, "http://127.0.0.1:3004");
      return;
    }
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const response = await runtime.dispatchFetch(
        new URL(req.url, expected.FIFA_TEST_APP_URL),
        {
          method: req.method,
          headers: { ...req.headers, "CF-Connecting-IP": "127.0.0.1" },
          body: ["GET", "HEAD"].includes(req.method)
            ? undefined
            : Buffer.concat(chunks),
        },
      );
      const endpoint = new URL(req.url, expected.FIFA_TEST_APP_URL).pathname
        .split("/")
        .at(-1);
      let action = "invalid";
      try {
        const data = JSON.parse(Buffer.concat(chunks).toString());
        const candidate = data.step || data.operation;
        if (
          [
            "guest",
            "resume",
            "begin",
            "verify",
            "cancel",
            "sign-out",
            "list",
            "read",
            "save",
            "rename",
            "delete",
            "upload",
          ].includes(candidate)
        )
          action = candidate;
        if (
          candidate === "begin" &&
          ["register", "sign-in", "reset-password"].includes(data.mode)
        )
          action += "-" + data.mode;
      } catch {}
      log(
        "native " +
          (["account", "projects", "profile", "avatar"].includes(endpoint)
            ? endpoint
            : "unknown") +
          "/" +
          action +
          " status " +
          response.status,
      );
      const headers = Object.fromEntries(response.headers);
      const cookies = response.headers.getSetCookie();
      if (cookies.length) headers["set-cookie"] = cookies;
      res.writeHead(response.status, headers);
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      log("native gateway error category " + (error?.name || "Error"));
      res.writeHead(503, { "Cache-Control": "no-store" });
      res.end();
    }
  });
  await listen(appServer, expected.FIFA_TEST_APP_URL);
  browser = await chromium.launch({ args: ["--no-sandbox"] });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === expected.FIFA_TEST_APP_URL ||
      ["data:", "blob:"].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
  await page.goto(expected.FIFA_TEST_APP_URL + "/#profile");
  const run = randomBytes(6).toString("hex"),
    emailA = "fifa-a-" + run + "@example.test",
    emailB = "fifa-b-" + run + "@example.test",
    passwordA = "Fifa-A-" + randomBytes(18).toString("hex"),
    passwordB = "Fifa-B-" + randomBytes(18).toString("hex"),
    replacement = "Fifa-new-" + randomBytes(18).toString("hex");
  phase = "native-guest-continuity-before-member";
  await page
    .getByRole("button", { name: "Continue as guest", exact: true })
    .click();
  await page.locator(".guest-trial-banner").waitFor();
  assert.equal(await page.locator(".cloud-projects").count(), 0);
  assert.equal(await page.locator(".private-avatar").count(), 0);
  assert.equal(
    await page.getByRole("button", { name: "Sign out", exact: true }).count(),
    0,
  );
  await page
    .getByLabel("Player name", { exact: true })
    .fill("Provider guest before member");
  await page
    .getByRole("button", { name: "Save game progress", exact: true })
    .click();
  const guestSave = page.getByRole("dialog", {
    name: "Save game progress",
    exact: true,
  });
  await guestSave
    .getByLabel("Project name", { exact: true })
    .fill("Provider guest browser ⚽");
  await guestSave
    .getByRole("combobox", { name: "Destination", exact: true })
    .selectOption("browser");
  assert.equal(
    await guestSave
      .getByRole("option", { name: "Save to my cloud", exact: true })
      .count(),
    0,
  );
  await guestSave.getByRole("button", { name: "Save", exact: true }).click();
  await guestSave
    .getByRole("status")
    .filter({ hasText: "Saved in this browser" })
    .waitFor();
  await guestSave.getByRole("button", { name: "Close", exact: true }).click();
  const guestLease = (
    await post(context, "/api/account", { step: "guest", allowStart: false })
  ).value;
  assert.equal(guestLease.step, "guest");
  assert.ok(guestLease.remainingMs > 0);
  const guestPrivate = await context.request.post(
    expected.FIFA_TEST_APP_URL + "/api/account/projects",
    {
      headers: {
        Origin: expected.FIFA_TEST_APP_URL,
        "X-Account-Epoch": guestLease.continuityID,
      },
      data: { operation: "list" },
    },
  );
  assert.equal(guestPrivate.status(), 401);
  await page.reload();
  await page.getByLabel("Player name", { exact: true }).waitFor();
  assert.equal(
    await page.getByLabel("Player name", { exact: true }).inputValue(),
    "Provider guest before member",
  );
  const resumedGuest = (
    await post(context, "/api/account", { step: "guest", allowStart: false })
  ).value;
  assert.equal(resumedGuest.expiresAt, guestLease.expiresAt);
  assert.equal(resumedGuest.continuityID, guestLease.continuityID);
  assert.ok(resumedGuest.remainingMs <= guestLease.remainingMs);
  await quotaWindow();
  phase = "native-registration-A-and-independent-fresh-sign-in";
  let mailA = await register(page, emailA, passwordA, true);
  mailA = await registeredSignIn(page, emailA, passwordA, mailA);
  const authorityA = await post(context, "/api/account", {
    step: "guest",
    allowStart: false,
  });
  assert.equal(authorityA.value.step, "signed-in");
  assert.ok(!("accessToken" in authorityA.value));
  const epochA = authorityA.value.identityEpoch,
    uidA = authorityA.value.userID,
    tokenA = verifiedTokens.get(uidA);
  assert.ok(tokenA);
  const retiredGuestResponse = await context.request.post(
    expected.FIFA_TEST_APP_URL + "/api/account",
    {
      headers: { Origin: expected.FIFA_TEST_APP_URL },
      data: { step: "guest", allowStart: false },
    },
  );
  const retiredGuest = await retiredGuestResponse.json();
  assert.equal(retiredGuest.expiresAt, guestLease.expiresAt);
  assert.notEqual(retiredGuest.continuityID, guestLease.continuityID);
  assert.notEqual(
    await page.getByLabel("Player name", { exact: true }).inputValue(),
    "Provider guest before member",
  );
  assert.equal(
    await page
      .locator(".native-projects > article")
      .filter({ hasText: "Provider guest browser ⚽" })
      .count(),
    0,
  );
  log(
    "PASS actual guest reload continuity and verified member retirement without trial extension or draft adoption",
  );
  await page
    .getByLabel("Player name", { exact: true })
    .fill("Provider A private player");
  await page
    .getByRole("button", { name: "Save game progress", exact: true })
    .click();
  const saveDialog = page.getByRole("dialog", {
    name: "Save game progress",
    exact: true,
  });
  await saveDialog
    .getByLabel("Project name", { exact: true })
    .fill("Provider A native ⚽");
  await saveDialog
    .getByRole("combobox", { name: "Destination", exact: true })
    .selectOption("browser");
  await saveDialog.getByRole("button", { name: "Save", exact: true }).click();
  await saveDialog
    .getByRole("status")
    .filter({ hasText: "Saved in this browser" })
    .waitFor();
  await saveDialog.getByRole("button", { name: "Close", exact: true }).click();
  await page
    .getByRole("button", { name: "Save game progress", exact: true })
    .click();
  await saveDialog
    .getByLabel("Project name", { exact: true })
    .fill("Provider A cloud ⚽");
  await saveDialog
    .getByRole("combobox", { name: "Destination", exact: true })
    .selectOption("cloud");
  await saveDialog.getByRole("button", { name: "Save", exact: true }).click();
  await saveDialog
    .getByRole("status")
    .filter({ hasText: "Saved to your private cloud." })
    .waitFor();
  await saveDialog.getByRole("button", { name: "Close", exact: true }).click();
  await page
    .locator(".cloud-projects")
    .getByText("Provider A cloud ⚽", { exact: true })
    .waitFor();
  const nativeA = await page.evaluate(
    (uid) =>
      JSON.parse(
        localStorage.getItem(
          "adigunfifa2027:owner:" + uid + ":adigunfifa2027:console:v1",
        ),
      ),
    uidA,
  );
  const projectA = nativeA.project.id;
  assert.equal(nativeA.project.destination, "cloud");
  assert.equal(nativeA.name, "Provider A private player");
  const profileForm = page.locator(".private-profile");
  await profileForm
    .getByLabel("Account display name", { exact: true })
    .fill("Provider A profile");
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4//8/AwAI/AL+p5qgoAAAAABJRU5ErkJggg==",
    "base64",
  );
  await profileForm.locator('input[type="file"]').setInputFiles({
    name: "private-avatar.png",
    mimeType: "image/png",
    buffer: png,
  });
  await profileForm
    .getByRole("button", { name: "Save profile", exact: true })
    .click();
  await profileForm
    .getByRole("status")
    .filter({ hasText: "Profile saved." })
    .waitFor();
  await page.locator(".private-avatar").waitFor();
  const profileA = await post(context, "/api/account/profile", {
    operation: "read",
  });
  const avatarA = profileA.value.profile.avatarPath;
  assert.ok(avatarA.startsWith(uidA + "/avatar/"));
  const bucket = "adigunfifa2027-private-avatars";
  assert.ok(
    (
      await storage(
        "/storage/v1/object/authenticated/" + bucket + "/" + avatarA,
        tokenA,
        publishable,
      )
    ).ok,
  );
  assert.ok(
    (
      await storage(
        "/storage/v1/object/" + bucket + "/" + avatarA,
        tokenA,
        publishable,
        "POST",
        png,
        { "Content-Type": "image/png", "x-upsert": "true" },
      )
    ).ok,
    "An own-object upsert control must really work",
  );
  const temporaryAvatar = uidA + "/avatar/" + randomUUID() + ".png";
  assert.ok(
    (
      await storage(
        "/storage/v1/object/" + bucket + "/" + temporaryAvatar,
        tokenA,
        publishable,
        "POST",
        png,
        { "Content-Type": "image/png", "x-upsert": "false" },
      )
    ).ok,
  );
  const ownDeletion = await storage(
    "/storage/v1/object/" + bucket,
    tokenA,
    publishable,
    "DELETE",
    JSON.stringify({ prefixes: [temporaryAvatar] }),
    { "Content-Type": "application/json" },
  );
  assert.ok(ownDeletion.ok);
  assert.ok(
    (await ownDeletion.json()).some((row) => row.name === temporaryAvatar),
  );
  const beforeRestore = (await messages(emailA)).length;
  await page.reload();
  await page.getByRole("button", { name: "Sign out", exact: true }).waitFor();
  assert.equal(
    (await messages(emailA)).length,
    beforeRestore,
    "Valid session restoration must not send email",
  );
  await signOut(page);
  assert.equal(
    (
      await storage(
        "/storage/v1/object/authenticated/" + bucket + "/" + avatarA,
        tokenA,
        publishable,
      )
    ).ok,
    false,
    "Revoked product session must deny an otherwise valid provider JWT",
  );
  log(
    "PASS real registration, fresh sign-in, challenge resume, native/browser+cloud save, private avatar, restore and logout",
  );
  await quotaWindow();
  phase = "native-B-and-real-direct-owner-denial";
  let mailB = await register(page, emailB, passwordB);
  mailB = await registeredSignIn(page, emailB, passwordB, mailB);
  await page.getByLabel("Player name", { exact: true }).waitFor();
  assert.equal(
    await page.getByLabel("Player name", { exact: true }).inputValue(),
    "Player One",
  );
  assert.equal(await page.locator(".private-avatar").count(), 0);
  assert.equal(
    await page.getByText("Provider A native ⚽", { exact: true }).count(),
    0,
  );
  const authorityB = await post(context, "/api/account", {
    step: "guest",
    allowStart: false,
  });
  const uidB = authorityB.value.userID,
    tokenB = verifiedTokens.get(uidB);
  assert.ok(uidB !== uidA && tokenB);
  assert.equal(
    (
      await post(
        context,
        "/api/account/projects",
        {
          operation: "save",
          id: randomUUID(),
          name: "Old A request",
          revision: 0,
          content: nativeA,
        },
        epochA,
      )
    ).status,
    409,
    "Old A request generation must not write through B cookies",
  );
  assert.equal(
    (await post(context, "/api/account/projects", { operation: "list" })).value
      .projects.length,
    0,
  );
  assert.equal(
    (
      await post(context, "/api/account/projects", {
        operation: "read",
        id: projectA,
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await post(context, "/api/account/projects", {
        operation: "save",
        id: projectA,
        name: "B cannot overwrite A",
        revision: 1,
        content: nativeA,
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await post(context, "/api/account/projects", {
        operation: "delete",
        id: projectA,
        revision: 1,
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await post(context, "/api/account/projects", {
        operation: "rename",
        id: projectA,
        name: "B cannot rename A",
        revision: 1,
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await storage(
        "/storage/v1/object/authenticated/" + bucket + "/" + avatarA,
        tokenB,
        publishable,
      )
    ).ok,
    false,
  );
  assert.equal(
    (
      await storage(
        "/storage/v1/object/" + bucket + "/" + avatarA,
        tokenB,
        publishable,
        "POST",
        png,
        { "Content-Type": "image/png", "x-upsert": "true" },
      )
    ).ok,
    false,
  );
  const forbiddenDeletion = await storage(
    "/storage/v1/object/" + bucket,
    tokenB,
    publishable,
    "DELETE",
    JSON.stringify({ prefixes: [avatarA] }),
    { "Content-Type": "application/json" },
  );
  if (forbiddenDeletion.ok)
    assert.ok(
      (await forbiddenDeletion.json()).every((row) => row.name !== avatarA),
    );
  const nativeB = {
    ...nativeA,
    name: "Provider B private player",
    project: undefined,
  };
  const projectB = randomUUID();
  assert.equal(
    (
      await post(context, "/api/account/projects", {
        operation: "save",
        id: projectB,
        name: "Provider B cloud ⚽",
        revision: 0,
        content: nativeB,
      })
    ).status,
    200,
  );
  await signOut(page);
  log(
    "PASS real same-browser A/B isolation and direct project/Storage read-update-upload denial",
  );
  await quotaWindow();
  phase = "native-recovery-and-returning-stable-owner";
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Forgot password?", exact: true })
    .click();
  await credentials(page, emailA, replacement, "Reset password");
  mailA = await verifyMail(page, emailA, mailA);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Sign in", exact: true })
    .waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Sign out", exact: true }).count(),
    0,
  );
  const oldAttemptCount = (await messages(emailA)).length;
  await credentials(page, emailA, passwordA, "Sign in");
  await page
    .getByRole("dialog")
    .getByRole("status")
    .filter({ hasText: "email or password is incorrect" })
    .waitFor();
  assert.equal(
    (await messages(emailA)).length,
    oldAttemptCount,
    "Old product password must not send a new sign-in email",
  );
  mailA = await registeredSignIn(page, emailA, replacement, mailA);
  const returned = await post(context, "/api/account", {
    step: "guest",
    allowStart: false,
  });
  assert.equal(returned.value.userID, uidA);
  assert.equal(
    (
      await post(context, "/api/account/projects", {
        operation: "read",
        id: projectA,
      })
    ).value.content.name,
    "Provider A private player",
  );
  assert.equal(
    (
      await post(context, "/api/account/projects", {
        operation: "read",
        id: projectB,
      })
    ).status,
    404,
  );
  await page
    .locator(".native-projects > article")
    .filter({ hasText: "Provider A native ⚽" })
    .getByRole("button", { name: "Reopen", exact: true })
    .click();
  assert.equal(
    await page.getByLabel("Player name", { exact: true }).inputValue(),
    "Provider A private player",
  );
  const cloudRow = page
    .locator(".cloud-projects article")
    .filter({ hasText: "Provider A cloud ⚽" });
  await cloudRow.getByRole("button", { name: "Reopen", exact: true }).click();
  await cloudRow
    .getByLabel("Project name", { exact: true })
    .fill("Provider A renamed cloud ⚽");
  await cloudRow.getByRole("button", { name: "Rename", exact: true }).click();
  await page
    .locator(".cloud-projects")
    .getByRole("status")
    .filter({ hasText: "Project renamed." })
    .waitFor();
  assert.ok(
    (
      await storage(
        "/storage/v1/object/authenticated/" + bucket + "/" + avatarA,
        verifiedTokens.get(uidA),
        publishable,
      )
    ).ok,
    "B's attempted deletion must preserve A's private object",
  );
  const second = await context.newPage();
  await second.goto(expected.FIFA_TEST_APP_URL + "/#profile");
  await second.getByRole("button", { name: "Sign out", exact: true }).waitFor();
  await signOut(page);
  await second.getByRole("button", { name: "Sign in", exact: true }).waitFor();
  assert.equal(
    await second.getByLabel("Player name", { exact: true }).count(),
    0,
  );
  assert.equal(await second.locator(".private-avatar").count(), 0);
  log(
    "PASS real recovery without auto-login, fresh new-password sign-in, stable returning owner and two-tab logout",
  );
  await quotaWindow();
  phase = "native-offline-logout-continuity";
  mailA = await signIn(page, emailA, replacement, mailA);
  const epochBeforeOffline = await page.evaluate(() =>
    localStorage.getItem("adigunfifa2027:account:accepted-epoch"),
  );
  const validBeforeOffline = await post(context, "/api/account", {
    step: "guest",
    allowStart: false,
  });
  assert.equal(validBeforeOffline.value.userID, uidA);
  const abortLogout = async (route) => {
    if (route.request().postDataJSON()?.step === "sign-out")
      await route.abort("internetdisconnected");
    else await route.continue();
  };
  await page.route("**/api/account", abortLogout);
  await signOut(page);
  await page
    .getByRole("alert")
    .filter({ hasText: "Remote sign-out could not be confirmed" })
    .waitFor();
  await page.reload();
  await page.getByRole("button", { name: "Sign in", exact: true }).waitFor();
  await page.evaluate(() => dispatchEvent(new Event("focus")));
  assert.equal(
    await page.getByRole("button", { name: "Sign out", exact: true }).count(),
    0,
  );
  assert.equal(
    await page.getByLabel("Player name", { exact: true }).count(),
    0,
  );
  // The actual sealed session cookie still exists after aborted delivery; even
  // the old expected epoch cannot bypass the durable local denial on the Worker.
  const deniedRestore = await context.request.post(
    expected.FIFA_TEST_APP_URL + "/api/account",
    {
      headers: {
        Origin: expected.FIFA_TEST_APP_URL,
        "X-Account-Epoch": epochBeforeOffline,
      },
      data: { step: "guest", allowStart: false },
    },
  );
  assert.equal((await deniedRestore.json()).step, "guest");
  const deniedPrivate = await post(
    context,
    "/api/account/projects",
    { operation: "read", id: projectA },
    epochBeforeOffline,
  );
  assert.equal(deniedPrivate.status, 401);
  await page.unroute("**/api/account", abortLogout);
  await second.reload();
  await second.getByRole("button", { name: "Sign in", exact: true }).waitFor();
  assert.equal(
    await second.getByLabel("Player name", { exact: true }).count(),
    0,
  );
  log(
    "PASS actual provider session remains locally denied after aborted logout, reload, focus and a second tab",
  );
  phase = "native-real-four-minute-guest-expiry-and-export";
  const guestContext = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    acceptDownloads: true,
  });
  await guestContext.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === expected.FIFA_TEST_APP_URL ||
      ["data:", "blob:"].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
  const guestPage = await guestContext.newPage();
  await guestPage.goto(expected.FIFA_TEST_APP_URL + "/#profile");
  await guestPage
    .getByRole("button", { name: "Continue as guest", exact: true })
    .click();
  await guestPage
    .getByLabel("Player name", { exact: true })
    .fill("Provider expiring guest");
  assert.equal(await guestPage.locator(".cloud-projects").count(), 0);
  const expiringLease = (
    await post(guestContext, "/api/account", {
      step: "guest",
      allowStart: false,
    })
  ).value;
  assert.ok(
    expiringLease.remainingMs > 0 && expiringLease.remainingMs <= 240000,
  );
  await guestPage.reload();
  await guestPage.getByLabel("Player name", { exact: true }).waitFor();
  assert.equal(
    await guestPage.getByLabel("Player name", { exact: true }).inputValue(),
    "Provider expiring guest",
  );
  const guestPeer = await guestContext.newPage();
  await guestPeer.goto(expected.FIFA_TEST_APP_URL + "/#profile");
  await guestPeer.locator(".guest-trial-banner").waitFor();
  while (Date.now() < expiringLease.expiresAt) {
    await delay(
      Math.min(31000, Math.max(1, expiringLease.expiresAt - Date.now())),
    );
    const current = (
      await post(guestContext, "/api/account", {
        step: "guest",
        allowStart: false,
      })
    ).value;
    assert.equal(current.expiresAt, expiringLease.expiresAt);
    assert.equal(current.continuityID, expiringLease.continuityID);
  }
  phase = "guest-expiry-first-recovery";
  await guestPage
    .getByRole("heading", { name: "Keep your guest progress", exact: true })
    .waitFor();
  phase = "guest-expiry-peer-recovery";
  await guestPeer
    .getByRole("heading", { name: "Keep your guest progress", exact: true })
    .waitFor();
  assert.equal(
    await guestPage.getByLabel("Player name", { exact: true }).count(),
    0,
  );
  assert.equal(
    await guestPage
      .getByRole("button", { name: "Continue as guest", exact: true })
      .count(),
    0,
  );
  await guestPage.bringToFront();
  await guestPage
    .getByLabel("Project name", { exact: true })
    .fill("Provider guest kept ⚽");
  phase = "guest-expiry-export-filename";
  const recoveryCheck = guestPage.waitForResponse(
    (response) =>
      response.url().endsWith("/api/account") &&
      response.request().postDataJSON()?.step === "guest",
  );
  await guestPage.evaluate(() => dispatchEvent(new Event("focus")));
  await recoveryCheck;
  await guestPage
    .getByRole("status")
    .filter({ hasText: "Checking account…" })
    .waitFor({ state: "hidden" });
  await guestPage
    .getByRole("heading", { name: "Keep your guest progress", exact: true })
    .waitFor();
  assert.equal(
    await guestPage.getByLabel("Project name", { exact: true }).inputValue(),
    "Provider guest kept ⚽",
  );
  phase = "guest-expiry-native-download";
  const downloaded = guestPage.waitForEvent("download");
  await guestPage
    .getByRole("button", { name: "Download a file", exact: true })
    .click();
  const nativeDownload = await downloaded;
  assert.equal(
    nativeDownload.suggestedFilename(),
    "Provider guest kept ⚽.json",
  );
  const nativeFile = await nativeDownload.path();
  const nativeContent = JSON.parse(await readFile(nativeFile, "utf8"));
  assert.equal(nativeContent.name, "Provider expiring guest");
  assert.equal(nativeContent.project.name, "Provider guest kept ⚽");
  assert.equal(nativeContent.project.destination, "file");
  await unlink(nativeFile);
  phase = "guest-expiry-reload-recovery";
  await guestPage.reload();
  await guestPage
    .getByRole("heading", { name: "Keep your guest progress", exact: true })
    .waitFor();
  assert.equal(
    await guestPage.getByLabel("Player name", { exact: true }).count(),
    0,
  );
  const expired = (
    await post(guestContext, "/api/account", {
      step: "guest",
      allowStart: true,
    })
  ).value;
  assert.equal(expired.remainingMs, 0);
  assert.equal(expired.expiresAt, expiringLease.expiresAt);
  phase = "guest-expiry-studio-denial";
  const expiredMatch = await guestContext.newPage();
  await expiredMatch.goto(expected.FIFA_TEST_APP_URL + "/football/?attract=1");
  await expiredMatch.locator("#error").waitFor({ state: "visible" });
  assert.equal(
    await expiredMatch.locator("#error").textContent(),
    "Sign in through the console before opening a private match.",
  );
  await guestContext.close();
  log(
    "PASS actual unmodified four-minute expiry across reload and two tabs, native recovery download and expired Studio denial",
  );
  log(
    "ALL REQUIRED DISPOSABLE PROVIDER TESTS EXECUTED; no production/HQ/email-delivery certification is claimed",
  );
} catch (error) {
  // Deliberately omit exception messages, response bodies, locators, DOM and stack:
  // they may contain an email code, password, test key or provider token.
  if (["mail-delivery-failed", "readiness-failed"].includes(error?.message))
    log("fixed failure reason: " + error.message);
  console.error(
    "FIFA isolated provider FAILED at " +
      phase +
      " (" +
      (error?.name || "Error") +
      "); no credentials or message contents emitted.",
  );
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
  await runtime?.dispose().catch(() => {});
  if (appServer) await new Promise((resolve) => appServer.close(resolve));
  if (providerServer)
    await new Promise((resolve) => providerServer.close(resolve));
  if (preview?.pid) {
    try {
      process.kill(-preview.pid, "SIGTERM");
    } catch {}
  }
}
