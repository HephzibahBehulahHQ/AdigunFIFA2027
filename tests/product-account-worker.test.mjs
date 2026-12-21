import assert from "node:assert/strict";
import { test, mock } from "node:test";
import worker, { activeProductAccess } from "../cloudflare/account.mjs";

const origin = "https://preview.example.com";
const email = "reader@example.com";
const password = "A FIFA2027-only password";
const env = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "test-key",
  ACCOUNT_SECRET: "test-only-seal-key-with-at-least-thirty-two-characters",
  ACCOUNT_RPC_PROOF: "p".repeat(72),
  ACCOUNT_LIMITER: { limit: async () => ({ success: true }) },
};

const contextEpochs = new Map();
function post(data, cookie = "", from = origin) {
  return worker.fetch(
    new Request(origin + "/api/account", {
      method: "POST",
      headers: {
        Origin: from,
        Cookie: cookie,
        "Content-Type": "application/json",
        ...(contextEpochs.has(cookie.split(";")[0])
          ? { "X-Account-Epoch": contextEpochs.get(cookie.split(";")[0]) }
          : {}),
      },
      body: JSON.stringify(data),
    }),
    env,
  );
}
const attempts = new Map();
const begin = async (mode, value = password) => {
  const response = await post({ step: "begin", mode, email, password: value });
  const data = await response.clone().json();
  if (data.challengeID) attempts.set(cookieFrom(response), data.challengeID);
  return response;
};
const verify = (cookie, code = "123456", challengeID = attempts.get(cookie)) =>
  post({ step: "verify", code, challengeID }, cookie);
const cookieFrom = (response) =>
  response.headers.get("Set-Cookie").split(";")[0];

test("product registration and every sign-in require email OTP before releasing a session", async () => {
  let account;
  let sent = 0;
  const mocked = mock.method(globalThis, "fetch", async (url, init) => {
    if (url.pathname === "/auth/v1/user")
      return Response.json({
        id: "11111111-1111-4111-8111-111111111111",
        email,
        email_confirmed_at: "now",
        is_anonymous: false,
      });
    if (
      url.pathname.endsWith("_has_verified_product_session") ||
      url.pathname.endsWith("_revoke_product_session")
    ) {
      assert.equal(init.headers.Authorization, "Bearer auth-access");
      return Response.json(true);
    }
    const payload = JSON.parse(init.body);
    if (url.pathname === "/auth/v1/otp") {
      assert.equal(url.searchParams.get("redirect_to"), origin);
      assert.equal(payload.email, email);
      assert.equal(payload.create_user, !account);
      sent++;
      return Response.json({});
    }
    if (url.pathname === "/auth/v1/verify") {
      assert.equal(payload.email, email);
      if (payload.token !== "123456") return Response.json({}, { status: 403 });
      return Response.json({
        access_token: "auth-access",
        refresh_token: "auth-refresh",
        expires_in: 3600,
        user: {
          id: "11111111-1111-4111-8111-111111111111",
          email,
          email_confirmed_at: "2026-11-22",
        },
      });
    }
    assert.equal(init.headers["Content-Profile"], "public");
    assert.equal(payload.worker_proof, env.ACCOUNT_RPC_PROOF);
    assert.match(payload.password_proof, /^[a-f0-9]{64}$/);
    if (url.pathname.endsWith("/adigunfifa2027_check_product_password")) {
      assert.equal(init.headers.Authorization, undefined);
      return Response.json(account === payload.password_proof);
    }
    assert.equal(init.headers.Authorization, "Bearer auth-access");
    if (url.pathname.endsWith("/adigunfifa2027_activate_product_account")) {
      account = payload.password_proof;
      return Response.json(true);
    }
    if (url.pathname.endsWith("/adigunfifa2027_reset_product_password")) {
      account = payload.password_proof;
      return Response.json(true);
    }
    assert.ok(url.pathname.endsWith("/adigunfifa2027_verify_product_session"));
    return Response.json(account === payload.password_proof);
  });
  try {
    assert.equal(
      (await post({ step: "begin" }, "", "https://another-product.example.com"))
        .status,
      403,
    );
    assert.equal((await begin("sign-in")).status, 401);
    assert.equal(sent, 0);
    assert.equal((await verify("")).status, 400);

    const crossOrigin = await post(
      { step: "begin", mode: "register", email, password },
      "",
      "https://other.example.com",
    );
    assert.equal(crossOrigin.status, 403);
    const registration = await begin("register");
    assert.deepEqual(await registration.json(), {
      step: "verify",
      challengeID: attempts.get(cookieFrom(registration)),
    });
    assert.match(
      registration.headers.get("Set-Cookie"),
      /Secure; HttpOnly; SameSite=Lax/,
    );
    assert.equal(account, undefined);
    const challenge = cookieFrom(registration);
    const tampered =
      challenge.slice(0, -1) + (challenge.endsWith("0") ? "1" : "0");
    assert.equal((await verify(tampered)).status, 400);
    assert.equal((await verify(challenge, "000000")).status, 401);
    const activated = await verify(challenge);
    assert.deepEqual(await activated.json(), { step: "registered" });
    assert.ok(account);

    assert.equal((await begin("sign-in", "An unrelated password")).status, 401);
    assert.equal(sent, 1);
    const login = await begin("sign-in");
    assert.deepEqual(await login.json(), {
      step: "verify",
      challengeID: attempts.get(cookieFrom(login)),
    });
    assert.equal(sent, 2);
    const signedIn = await verify(cookieFrom(login));
    assert.equal(signedIn.headers.get("Cache-Control"), "private, no-store");
    assert.match(signedIn.headers.get("Set-Cookie"), /Max-Age=0/);
    const identity = await signedIn.json();
    assert.equal(identity.step, "signed-in");
    assert.equal(identity.userID, "11111111-1111-4111-8111-111111111111");
    assert.match(identity.identityEpoch, /^[a-f0-9-]{36}$/i);
    assert.ok(identity.remainingMs > 0 && identity.remainingMs <= 3600000);
    assert.equal(JSON.stringify(identity).includes("auth-access"), false);
    const sessionCookie = signedIn.headers.getSetCookie()[1].split(";")[0];
    assert.match(sessionCookie, /^__Host-adigunfifa2027-session=/);
    contextEpochs.set(sessionCookie, identity.identityEpoch);
    assert.equal(
      (await (await post({ step: "guest" }, sessionCookie)).json()).step,
      "signed-in",
    );
    const expiredTrial = cookieFrom(
      await post({ step: "guest", allowStart: true }),
    );
    const afterTrial = Date.now() + 240001;
    const signedClock = mock.method(Date, "now", () => afterTrial);
    try {
      const priority = await (
        await post(
          { step: "guest", allowStart: true },
          sessionCookie + "; " + expiredTrial,
        )
      ).json();
      assert.equal(priority.step, "signed-in");
      assert.ok(priority.remainingMs > 0);
      assert.equal(
        (
          await activeProductAccess(
            new Request(origin, {
              headers: {
                Cookie: sessionCookie + "; " + expiredTrial,
                "X-Account-Epoch": identity.identityEpoch,
              },
            }),
            env,
          )
        ).kind,
        "session",
      );
    } finally {
      signedClock.mock.restore();
    }

    assert.match(
      (await post({ step: "sign-out" }, sessionCookie)).headers.get(
        "Set-Cookie",
      ),
      /^__Host-adigunfifa2027-session=;.*Max-Age=0/,
    );
    const replacement = "New product password 222";
    const recovery = await begin("reset-password", replacement);
    assert.deepEqual(await recovery.json(), {
      step: "verify",
      challengeID: attempts.get(cookieFrom(recovery)),
    });
    assert.equal((await verify(cookieFrom(recovery), "000000")).status, 401);
    assert.deepEqual(await (await verify(cookieFrom(recovery))).json(), {
      step: "password-reset",
    });
    assert.equal((await begin("sign-in")).status, 401);
    assert.equal((await begin("sign-in", replacement)).status, 200);
  } finally {
    mocked.mock.restore();
  }
});

test("guest cookies retain one immutable four-minute deadline without Supabase", async () => {
  let now = 1_800_000_000_000;
  const clock = mock.method(Date, "now", () => now);
  try {
    const opened = await post({ step: "guest", allowStart: true });
    assert.equal(opened.headers.get("Cache-Control"), "private, no-store");
    assert.match(
      opened.headers.get("Set-Cookie"),
      /^__Host-adigunfifa2027-trial=.*; Secure; HttpOnly; SameSite=Lax$/,
    );
    const first = await opened.json();
    assert.match(first.continuityID, /^[a-f0-9-]{36}$/i);
    assert.deepEqual(first, {
      step: "guest",
      remainingMs: 240000,
      expiresAt: now + 240000,
      serverNow: now,
      continuityID: first.continuityID,
      trialAvailable: false,
    });
    const saved = cookieFrom(opened);
    now += 239999;
    const resumed = await post({ step: "guest", allowStart: true }, saved);
    assert.deepEqual(await resumed.json(), {
      step: "guest",
      remainingMs: 1,
      trialAvailable: false,
      expiresAt: first.expiresAt,
      serverNow: now,
      continuityID: first.continuityID,
    });
    assert.equal(resumed.headers.get("Set-Cookie"), null);
    const ended = await post({ step: "sign-out" }, saved);
    const rotatedCookie = ended.headers
      .getSetCookie()
      .find((value) => value.startsWith("__Host-adigunfifa2027-trial="))
      ?.split(";")[0];
    assert.ok(rotatedCookie);
    const rotated = await (
      await post({ step: "guest", allowStart: true }, rotatedCookie)
    ).json();
    assert.equal(rotated.expiresAt, first.expiresAt);
    assert.equal(rotated.remainingMs, 1);
    assert.notEqual(rotated.continuityID, first.continuityID);
    now++;
    assert.equal(
      (
        await (
          await post({ step: "guest", allowStart: true }, rotatedCookie)
        ).json()
      ).remainingMs,
      0,
    );
    assert.deepEqual(
      await (await post({ step: "guest", allowStart: true }, saved)).json(),
      {
        step: "guest",
        remainingMs: 0,
        trialAvailable: false,
        expiresAt: first.expiresAt,
        serverNow: now,
        continuityID: first.continuityID,
      },
    );
    assert.deepEqual(
      await (await post({ step: "guest", allowStart: false })).json(),
      { step: "guest", remainingMs: 0, trialAvailable: true },
    );
    assert.deepEqual(
      await (
        await post(
          { step: "guest", allowStart: true },
          "__Host-adigunfifa2027-trial=invalid",
        )
      ).json(),
      { step: "guest", remainingMs: 0, trialAvailable: false },
    );
  } finally {
    clock.mock.restore();
  }
});

async function storedSession(data, legacy = false) {
  const bytes = new TextEncoder();
  const digest = await crypto.subtle.digest(
    "SHA-256",
    bytes.encode("adigunfifa2027:challenge:" + env.ACCOUNT_SECRET),
  );
  const key = await crypto.subtle.importKey("raw", digest, "AES-GCM", false, [
    "encrypt",
  ]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    bytes.encode(JSON.stringify(data)),
  );
  const hex = (x) =>
    [...new Uint8Array(x)].map((n) => n.toString(16).padStart(2, "0")).join("");
  const compact = (x) => Buffer.from(x).toString("base64url");
  return (
    "__Host-adigunfifa2027-session=" +
    (legacy
      ? hex(iv) + "." + hex(cipher)
      : "v2." + compact(iv) + "." + compact(cipher))
  );
}
test("session restore revalidates stable owner and provider binding without returning credentials", async () => {
  const A = "11111111-1111-4111-8111-111111111111";
  const saved = await storedSession({
    kind: "session",
    userID: A,
    accessToken: "private-provider-token",
    identityEpoch: "epoch-A",
    expiresAt: Date.now() + 3600000,
  });
  contextEpochs.set(saved, "epoch-A");
  let owner = A,
    allowed = true,
    failed = false;
  const p = mock.method(globalThis, "fetch", async (url) =>
    url.pathname === "/auth/v1/user"
      ? failed
        ? new Response(null, { status: 503 })
        : Response.json({ id: owner, email, email_confirmed_at: "now" })
      : Response.json(allowed),
  );
  try {
    const current = await (
      await post({ step: "guest", userID: "not-authority" }, saved)
    ).json();
    assert.equal(current.userID, A);
    assert.equal(current.identityEpoch, "epoch-A");
    assert.equal(
      JSON.stringify(current).includes("private-provider-token"),
      false,
    );
    allowed = false;
    assert.equal(
      (await (await post({ step: "guest" }, saved)).json()).step,
      "guest",
    );
    allowed = true;
    owner = "22222222-2222-4222-8222-222222222222";
    assert.equal(
      (await (await post({ step: "guest" }, saved)).json()).step,
      "guest",
    );
    failed = true;
    assert.equal((await post({ step: "guest" }, saved)).status, 503);
  } finally {
    p.mock.restore();
  }
});
test("false RPC result and ownerless legacy session never claim confirmed remote signout", async () => {
  const old = await storedSession(
    { kind: "session", expiresAt: Date.now() + 3600000 },
    true,
  );
  const legacy = await post({ step: "sign-out" }, old);
  assert.equal((await legacy.json()).remoteRevocationConfirmed, false);
  const saved = await storedSession({
    kind: "session",
    userID: "11111111-1111-4111-8111-111111111111",
    accessToken: "token",
    identityEpoch: "A",
    expiresAt: Date.now() + 3600000,
  });
  const p = mock.method(globalThis, "fetch", async () => Response.json(false));
  try {
    const result = await post({ step: "sign-out" }, saved);
    assert.equal((await result.json()).remoteRevocationConfirmed, false);
    assert.match(result.headers.get("Set-Cookie"), /Max-Age=0/);
  } finally {
    p.mock.restore();
  }
});
test("oversized bodies cancel the stream before JSON/provider work", async () => {
  let cancelled = false;
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(5000));
    },
    cancel() {
      cancelled = true;
    },
  });
  const request = new Request(origin + "/api/account", {
    method: "POST",
    duplex: "half",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: stream,
  });
  const result = await worker.fetch(request, env);
  assert.equal(result.status, 413);
  assert.equal(cancelled, true);
});

test("provider JWT cookie budget fails closed rather than minting an oversized session", async () => {
  let token = "x".repeat(2500);
  const provider = mock.method(globalThis, "fetch", async (url) =>
    url.pathname === "/auth/v1/verify"
      ? Response.json({
          access_token: token,
          refresh_token: "provider-only-refresh",
          expires_in: 3600,
          user: {
            id: "11111111-1111-4111-8111-111111111111",
            email,
            email_confirmed_at: "now",
            is_anonymous: false,
          },
        })
      : url.pathname === "/auth/v1/otp"
        ? Response.json({})
        : Response.json(true),
  );
  try {
    let start = await begin("sign-in");
    let result = await verify(cookieFrom(start));
    assert.equal(result.status, 200);
    const cookies = result.headers.getSetCookie();
    assert.ok(
      cookies.some((value) =>
        value.startsWith("__Host-adigunfifa2027-session="),
      ),
    );
    for (const value of cookies) assert.ok(Buffer.byteLength(value) <= 3800);
    token = "x".repeat(2800);
    start = await begin("sign-in");
    result = await verify(cookieFrom(start));
    assert.equal(result.status, 503);
    assert.equal(
      result.headers
        .getSetCookie()
        .some((value) => value.startsWith("__Host-adigunfifa2027-session=")),
      false,
    );
  } finally {
    provider.mock.restore();
  }
});

test("cross-tab or missing challenge identifiers are rejected before provider verification", async () => {
  let verified = 0;
  const provider = mock.method(globalThis, "fetch", async (url) => {
    if (url.pathname === "/auth/v1/verify") verified++;
    return Response.json({});
  });
  try {
    const first = await begin("register");
    const second = await begin("register");
    const firstID = attempts.get(cookieFrom(first)),
      secondCookie = cookieFrom(second);
    assert.notEqual(firstID, attempts.get(secondCookie));
    assert.equal((await verify(secondCookie, "123456", firstID)).status, 400);
    assert.equal(
      (await post({ step: "verify", code: "123456" }, secondCookie)).status,
      400,
    );
    assert.equal(verified, 0);
    const resumed = await (await post({ step: "guest" }, secondCookie)).json();
    assert.equal(resumed.challengeID, attempts.get(secondCookie));
    assert.equal(resumed.challengePending, true);
    assert.equal(JSON.stringify(resumed).includes(email), false);
  } finally {
    provider.mock.restore();
  }
});

test("credible provider Retry-After is forwarded for request and verify without an invented countdown", async () => {
  let limited = true,
    header = "90";
  const provider = mock.method(globalThis, "fetch", async (url) =>
    url.pathname === "/auth/v1/otp"
      ? limited
        ? Response.json({}, { status: 429, headers: { "Retry-After": header } })
        : Response.json({})
      : Response.json({}, { status: 429, headers: { "Retry-After": header } }),
  );
  try {
    let result = await begin("register");
    assert.equal(result.status, 429);
    assert.equal(result.headers.get("Retry-After"), "90");
    header = "not-a-delay";
    result = await begin("register");
    assert.equal(result.headers.has("Retry-After"), false);
    limited = false;
    const start = await begin("register");
    header = new Date(Date.now() + 120000).toUTCString();
    result = await verify(cookieFrom(start));
    assert.equal(result.status, 429);
    assert.equal(result.headers.get("Retry-After"), header);
  } finally {
    provider.mock.restore();
  }
});

test("incomplete or insecure provider configuration cannot send a verification email", async () => {
  let calls = 0;
  const provider = mock.method(globalThis, "fetch", async () => {
    calls++;
    throw Error("provider must not be called");
  });
  try {
    for (const bad of [
      { ACCOUNT_SECRET: "short" },
      { ACCOUNT_RPC_PROOF: "p".repeat(71) },
      { SUPABASE_URL: "http://example.supabase.co" },
    ]) {
      const result = await worker.fetch(
        new Request(origin + "/api/account", {
          method: "POST",
          headers: { Origin: origin, "Content-Type": "application/json" },
          body: JSON.stringify({
            step: "begin",
            mode: "register",
            email,
            password,
          }),
        }),
        { ...env, ...bad },
      );
      assert.equal(result.status, 503);
      assert.equal(result.headers.has("Set-Cookie"), false);
    }
    assert.equal(calls, 0);
  } finally {
    provider.mock.restore();
  }
});

test("explicit account change and sign-out clear the pending verification cookie", async () => {
  const cancelled = await post({ step: "cancel" });
  assert.deepEqual(await cancelled.json(), { step: "cancelled" });
  assert.match(
    cancelled.headers.get("set-cookie"),
    /__Host-adigunfifa2027-account=;.*Max-Age=0/,
  );
  const signedOut = await post({ step: "sign-out" });
  assert.match(
    signedOut.headers.get("set-cookie"),
    /__Host-adigunfifa2027-account=;.*Max-Age=0/,
  );
  assert.match(
    signedOut.headers.get("set-cookie"),
    /__Host-adigunfifa2027-session=;.*Max-Age=0/,
  );
});

test("restore requires accepted continuity, while resume never returns prior session identity", async () => {
  const saved = await storedSession({
    kind: "session",
    userID: "11111111-1111-4111-8111-111111111111",
    accessToken: "synthetic-only-token",
    identityEpoch: "continuity-current",
    expiresAt: Date.now() + 3600000,
  });
  let calls = 0;
  const mocked = mock.method(globalThis, "fetch", async () => {
    calls++;
    throw Error("No upstream expected for denied continuity");
  });
  try {
    assert.equal(
      (await (await post({ step: "guest", allowStart: false }, saved)).json())
        .step,
      "guest",
    );
    const resumed = await (await post({ step: "resume" }, saved)).json();
    assert.deepEqual(resumed, { step: "resume" });
    contextEpochs.set(saved, "continuity-current");
    assert.equal(
      (
        await (
          await post(
            { step: "guest", allowStart: false },
            saved + "; __Host-adigunfifa2027-local-signout=1",
          )
        ).json()
      ).step,
      "guest",
    );
    assert.equal(calls, 0);
  } finally {
    mocked.mock.restore();
  }
});
