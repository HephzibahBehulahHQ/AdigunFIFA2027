// Real adapter/validation with synthetic provider transport; never a hosted claim.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { handlePrivateData } from "../cloudflare/private-data.mjs";
import { freshSave } from "../src/state.js";
const A = "11111111-1111-4111-8111-111111111111",
  B = "22222222-2222-4222-8222-222222222222",
  ID = "55555555-5555-4555-8555-555555555555";
const session = { userID: A, accessToken: "synthetic-provider-session-A" };
const env = {
  PRIVATE_DATA_ENABLED: "true",
  PRODUCT_ACCOUNT_PREFIX: "adigunfifa2027",
  SUPABASE_URL: "https://provider.example.test",
  SUPABASE_PUBLISHABLE_KEY: "synthetic-publishable-key",
  ACCOUNT_RPC_PROOF: "p".repeat(72),
};
test("private adapters stay off and require server-selected verified credentials", async () => {
  let calls = 0;
  const mocked = mock.method(globalThis, "fetch", async () => {
    calls++;
    throw Error("should not call provider");
  });
  try {
    assert.equal(
      (
        await handlePrivateData("projects", { operation: "list" }, session, {
          ...env,
          PRIVATE_DATA_ENABLED: "false",
        })
      ).status,
      503,
    );
    assert.equal(
      (await handlePrivateData("projects", { operation: "list" }, null, env))
        .status,
      401,
    );
    assert.equal(
      (
        await handlePrivateData("projects", { operation: "list" }, session, {
          ...env,
          PRODUCT_ACCOUNT_PREFIX: "__proto__",
        })
      ).status,
      503,
    );
    assert.equal(calls, 0);
  } finally {
    mocked.mock.restore();
  }
});
test("native cloud operations preserve actual format and never forward caller ownership", async () => {
  const calls = [];
  const mocked = mock.method(globalThis, "fetch", async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url, body });
    assert.equal(init.headers.Authorization, "Bearer " + session.accessToken);
    assert.equal(body.worker_proof, env.ACCOUNT_RPC_PROOF);
    assert.equal(body.owner_id, undefined);
    if (url.pathname.endsWith("_list_native_projects"))
      return Response.json([]);
    if (url.pathname.endsWith("_save_native_project"))
      return Response.json({
        ...body.native_content,
        project: {
          id: ID,
          name: body.project_name,
          revision: body.expected_revision + 1,
        },
      });
    return Response.json(null);
  });
  try {
    const content = { ...freshSave(), name: "A player" };
    const saved = await handlePrivateData(
      "projects",
      {
        operation: "save",
        id: ID,
        revision: 0,
        name: "Ìrìn ⚽",
        content,
        owner_id: B,
      },
      session,
      env,
    );
    assert.equal(saved.status, 200);
    const payload = await saved.json();
    assert.equal(payload.content.name, "A player");
    assert.equal(payload.content.project.name, "Ìrìn ⚽");
    assert.equal(payload.content.project.revision, 1);
    assert.equal(saved.headers.get("cache-control"), "private, no-store");
    assert.equal(payload.accessToken, undefined);
    assert.deepEqual(
      await (
        await handlePrivateData(
          "projects",
          { operation: "list", owner_id: B },
          session,
          env,
        )
      ).json(),
      { projects: [] },
    );
    assert.equal(
      (
        await handlePrivateData(
          "projects",
          { operation: "read", id: ID, owner_id: B },
          session,
          env,
        )
      ).status,
      404,
    );
    assert.equal(calls[0].body.project_id, ID);
    assert.equal(
      (
        await handlePrivateData(
          "projects",
          { operation: "save", id: ID, revision: 0, name: "A", content: {} },
          session,
          env,
        )
      ).status,
      400,
    );
  } finally {
    mocked.mock.restore();
  }
});
test("conflict and provider refusal never become a Saved acknowledgement", async () => {
  let code = "40001";
  const mocked = mock.method(globalThis, "fetch", async () =>
    Response.json({ code }, { status: 409 }),
  );
  try {
    assert.equal(
      (
        await handlePrivateData(
          "projects",
          {
            operation: "save",
            id: ID,
            revision: 1,
            name: "A",
            content: freshSave(),
          },
          session,
          env,
        )
      ).status,
      409,
    );
    code = "42501";
    assert.equal(
      (await handlePrivateData("profile", { operation: "read" }, session, env))
        .status,
      401,
    );
  } finally {
    mocked.mock.restore();
  }
});
test("private avatar upload derives its path from verified UID and rejects SVG", async () => {
  const png =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4//8/AwAI/AL+p5qgoAAAAABJRU5ErkJggg==";
  let calls = 0;
  const mocked = mock.method(globalThis, "fetch", async (url, init) => {
    calls++;
    assert.ok(
      url.pathname.startsWith(
        "/storage/v1/object/adigunfifa2027-private-avatars/" + A + "/avatar/",
      ),
    );
    assert.equal(url.pathname.includes(B), false);
    assert.equal(init.headers.Authorization, "Bearer " + session.accessToken);
    assert.equal(init.headers["Content-Type"], "image/png");
    assert.equal(init.headers["x-upsert"], "false");
    return Response.json({ Key: "stored" }, { status: 201 });
  });
  try {
    const result = await handlePrivateData(
      "avatar",
      { operation: "upload", data: png, owner_id: B },
      session,
      env,
    );
    assert.equal(result.status, 200);
    assert.ok((await result.json()).avatarPath.startsWith(A + "/avatar/"));
    assert.equal(
      (
        await handlePrivateData(
          "avatar",
          { operation: "upload", data: btoa("<svg></svg>") },
          session,
          env,
        )
      ).status,
      400,
    );
    assert.equal(calls, 1);
    assert.equal(
      (
        await handlePrivateData(
          "profile",
          {
            operation: "save",
            revision: 0,
            displayName: "A",
            avatarPath: B + "/avatar/" + ID + ".png",
          },
          session,
          env,
        )
      ).status,
      400,
    );
  } finally {
    mocked.mock.restore();
  }
});

test("the Worker entry point rejects caller identity fields before reading private data", async () => {
  const { default: account } = await import("../cloudflare/account.mjs");
  const config = {
    ...env,
    ACCOUNT_SECRET: "synthetic-secret-at-least-thirty-two-characters",
    ACCOUNT_LIMITER: { limit: async () => ({ success: true }) },
  };
  const origin = "https://fifa.example.test";
  const request = () =>
    new Request(origin + "/api/account/projects", {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({
        operation: "list",
        userID: A,
        accessToken: session.accessToken,
        role: "authenticated",
      }),
    });
  let calls = 0;
  const mocked = mock.method(globalThis, "fetch", async () => {
    calls++;
    throw Error("unauthorized upstream");
  });
  try {
    assert.equal(
      (
        await account.fetch(request(), {
          ...config,
          PRIVATE_DATA_ENABLED: "false",
        })
      ).status,
      503,
    );
    assert.equal((await account.fetch(request(), config)).status, 401);
    assert.equal(calls, 0);
  } finally {
    mocked.mock.restore();
  }
});

test("private writes bind the initiating epoch to the verified sealed session", async () => {
  const { default: account } = await import("../cloudflare/account.mjs");
  const origin = "https://fifa.example.test",
    config = {
      ...env,
      ACCOUNT_SECRET: "synthetic-secret-at-least-thirty-two-characters",
      ACCOUNT_LIMITER: { limit: async () => ({ success: true }) },
    };
  let privateCalls = 0;
  const mocked = mock.method(globalThis, "fetch", async (url) => {
    if (url.pathname === "/auth/v1/otp") return Response.json({});
    if (url.pathname === "/auth/v1/verify")
      return Response.json({
        access_token: "synthetic-provider-session-A",
        refresh_token: "synthetic-refresh",
        expires_in: 3600,
        user: {
          id: A,
          email: "fixture@example.test",
          email_confirmed_at: "now",
        },
      });
    if (url.pathname === "/auth/v1/user")
      return Response.json({
        id: A,
        email: "fixture@example.test",
        email_confirmed_at: "now",
      });
    if (url.pathname.endsWith("_list_native_projects")) {
      privateCalls++;
      return Response.json([]);
    }
    return Response.json(true);
  });
  const call = (path, body, cookie = "", epoch) =>
    account.fetch(
      new Request(origin + path, {
        method: "POST",
        headers: {
          Origin: origin,
          "Content-Type": "application/json",
          Cookie: cookie,
          ...(epoch ? { "X-Account-Epoch": epoch } : {}),
        },
        body: JSON.stringify(body),
      }),
      config,
    );
  try {
    const begin = await call("/api/account", {
      step: "begin",
      mode: "sign-in",
      email: "fixture@example.test",
      password: "synthetic-only-password",
    });
    const challenge = await begin.json();
    const challengeCookie = begin.headers.get("set-cookie").split(";")[0];
    const signed = await call(
      "/api/account",
      { step: "verify", challengeID: challenge.challengeID, code: "123456" },
      challengeCookie,
    );
    const identity = await signed.json();
    assert.equal(identity.step, "signed-in");
    const cookie = signed.headers
      .getSetCookie()
      .find((value) => value.startsWith("__Host-adigunfifa2027-session="))
      .split(";")[0];
    const stale = await call(
      "/api/account/projects",
      { operation: "list" },
      cookie,
      "old-session-generation",
    );
    assert.equal(stale.status, 409);
    assert.equal(privateCalls, 0);
    const current = await call(
      "/api/account/projects",
      { operation: "list" },
      cookie,
      identity.identityEpoch,
    );
    assert.equal(current.status, 200);
    assert.equal(privateCalls, 1);
  } finally {
    mocked.mock.restore();
  }
});
