// Same-origin Worker adapter for the reviewed FIFA-only Supabase proposals.
// This module never accepts a caller's owner ID or browser-supplied JWT.
import { validateSave } from "../src/state.js";
import { validateMatchSave } from "../football/src/saves.js";
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const prefixes = {
  adigunfifa2027: "adigunfifa2027-private-avatars",
  adigunfifa2027_preview: "adigunfifa2027-preview-private-avatars",
};
function reply(status, value) {
  return Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "Cloudflare-CDN-Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
function id(value) {
  if (typeof value !== "string" || !uuid.test(value))
    throw Error("invalid-input");
  return value;
}
function revision(value) {
  if (
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value >= Number.MAX_SAFE_INTEGER
  )
    throw Error("invalid-input");
  return value;
}
function name(value, max) {
  if (
    typeof value !== "string" ||
    !value ||
    value !== value.trim() ||
    value.length > max ||
    /[\u0000-\u001f]/u.test(value)
  )
    throw Error("invalid-input");
  return value;
}
function native(value) {
  const result = validateSave(value);
  return {
    ...result,
    ...(value.activeMatch
      ? { activeMatch: validateMatchSave(value.activeMatch) }
      : {}),
  };
}
function profile(value, session, allowNull = false) {
  if (value === null && allowNull) return null;
  if (
    !value ||
    typeof value.displayName !== "string" ||
    !value.displayName.trim() ||
    value.displayName.length > 80 ||
    !Number.isSafeInteger(value.revision) ||
    value.revision < 1 ||
    !(
      value.avatarPath === null ||
      (typeof value.avatarPath === "string" &&
        new RegExp(
          "^" + session.userID + "/avatar/[a-f0-9-]{36}\\.(png|jpg|webp)$",
        ).test(value.avatarPath))
    )
  )
    throw Error("private-data-unavailable");
  return {
    displayName: value.displayName,
    avatarPath: value.avatarPath,
    revision: value.revision,
  };
}
function avatarType(bytes) {
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value))
    return { mime: "image/png", extension: "png" };
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return { mime: "image/jpeg", extension: "jpg" };
  if (
    new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" &&
    new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP"
  )
    return { mime: "image/webp", extension: "webp" };
  throw Error("invalid-image");
}
function base64(bytes) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768)
    text += String.fromCharCode(...bytes.slice(i, i + 32768));
  return btoa(text);
}
function image(body) {
  if (
    typeof body !== "string" ||
    body.length > 349528 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(body)
  )
    throw Error("invalid-image");
  let decoded;
  try {
    decoded = atob(body);
  } catch {
    throw Error("invalid-image");
  }
  const bytes = Uint8Array.from(decoded, (value) => value.charCodeAt(0));
  if (bytes.length > 262144) throw Error("image-too-large");
  return { bytes, ...avatarType(bytes) };
}
async function boundedBytes(response, limit) {
  const reader = response.body?.getReader();
  if (!reader) throw Error("private-data-unavailable");
  const chunks = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        await reader.cancel();
        throw Error("image-too-large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}
async function rpc(env, session, prefix, operation, args = {}) {
  const response = await fetch(
    new URL("/rest/v1/rpc/" + prefix + "_" + operation, env.SUPABASE_URL),
    {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
        Authorization: "Bearer " + session.accessToken,
        "Content-Type": "application/json",
        "Content-Profile": "public",
      },
      body: JSON.stringify({ ...args, worker_proof: env.ACCOUNT_RPC_PROOF }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw Error(
      error.code === "40001"
        ? "revision-conflict"
        : error.code === "42501" || [401, 403].includes(response.status)
          ? "verified-session-required"
          : error.code === "22023"
            ? "invalid-input"
            : "private-data-unavailable",
    );
  }
  return response.json();
}
function objectURL(env, bucket, path, authenticated = false) {
  return new URL(
    "/storage/v1/object/" +
      (authenticated ? "authenticated/" : "") +
      bucket +
      "/" +
      path.split("/").map(encodeURIComponent).join("/"),
    env.SUPABASE_URL,
  );
}
export async function handlePrivateData(kind, body, session, env) {
  const prefix = env.PRODUCT_ACCOUNT_PREFIX || "adigunfifa2027",
    bucket = Object.hasOwn(prefixes, prefix) ? prefixes[prefix] : null;
  if (env.PRIVATE_DATA_ENABLED !== "true" || !bucket)
    return reply(503, { error: "private-data-unavailable" });
  if (!session?.accessToken || !uuid.test(session.userID || ""))
    return reply(401, { error: "verified-session-required" });
  try {
    if (kind === "projects") {
      if (body?.operation === "list") {
        const rows = await rpc(env, session, prefix, "list_native_projects");
        if (
          !Array.isArray(rows) ||
          rows.some(
            (row) =>
              !uuid.test(row?.id || "") ||
              typeof row.name !== "string" ||
              row.name.length > 100 ||
              !Number.isSafeInteger(row.revision) ||
              row.revision < 1 ||
              typeof row.updated_at !== "string",
          )
        )
          throw Error("private-data-unavailable");
        return reply(200, {
          projects: rows.map((row) => ({
            id: row.id,
            name: row.name,
            revision: row.revision,
            updated_at: row.updated_at,
          })),
        });
      }
      const project_id = id(body?.id);
      if (body?.operation === "read") {
        const content = await rpc(env, session, prefix, "read_native_project", {
          project_id,
        });
        return content
          ? reply(200, { content: native(content) })
          : reply(404, { error: "project-not-found" });
      }
      const expected_revision = revision(body?.revision);
      if (body.operation === "delete") {
        const deleted = await rpc(
          env,
          session,
          prefix,
          "delete_native_project",
          { project_id, expected_revision },
        );
        return deleted === true
          ? reply(200, { deleted: true })
          : reply(409, { error: "revision-conflict" });
      }
      const project_name = name(body?.name, 100);
      if (body.operation === "save") {
        let native_content;
        try {
          native_content = native(body.content);
        } catch {
          throw Error("invalid-input");
        }
        if (
          new TextEncoder().encode(JSON.stringify(native_content)).byteLength >
          1000000
        )
          throw Error("native-project-too-large");
        const content = await rpc(env, session, prefix, "save_native_project", {
          project_id,
          expected_revision,
          project_name,
          native_content,
        });
        return reply(200, { content: native(content) });
      }
      if (body.operation === "rename") {
        const content = await rpc(
          env,
          session,
          prefix,
          "rename_native_project",
          { project_id, expected_revision, project_name },
        );
        return content
          ? reply(200, { content: native(content) })
          : reply(404, { error: "project-not-found" });
      }
    }
    if (kind === "profile") {
      if (body?.operation === "read")
        return reply(200, {
          profile: profile(
            await rpc(env, session, prefix, "read_profile"),
            session,
            true,
          ),
        });
      if (body?.operation === "save") {
        const avatar_object =
          body.avatarPath === null
            ? null
            : typeof body.avatarPath === "string" &&
                body.avatarPath.startsWith(session.userID + "/avatar/") &&
                new RegExp(
                  "^" +
                    session.userID +
                    "/avatar/[a-f0-9-]{36}\\.(png|jpg|webp)$",
                ).test(body.avatarPath)
              ? body.avatarPath
              : undefined;
        if (avatar_object === undefined) throw Error("invalid-input");
        return reply(200, {
          profile: profile(
            await rpc(env, session, prefix, "save_profile", {
              expected_revision: revision(body.revision),
              profile_name: name(body.displayName, 80),
              avatar_object,
            }),
            session,
          ),
        });
      }
    }
    if (kind === "avatar") {
      const headers = {
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
        Authorization: "Bearer " + session.accessToken,
      };
      if (body?.operation === "upload") {
        const { bytes, mime, extension } = image(body.data),
          path =
            session.userID + "/avatar/" + crypto.randomUUID() + "." + extension;
        const response = await fetch(objectURL(env, bucket, path), {
          method: "POST",
          headers: { ...headers, "Content-Type": mime, "x-upsert": "false" },
          body: bytes,
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok)
          throw Error(
            [401, 403].includes(response.status)
              ? "verified-session-required"
              : "avatar-upload-failed",
          );
        return reply(200, { avatarPath: path });
      }
      if (body?.operation === "read") {
        const profile = await rpc(env, session, prefix, "read_profile");
        if (!profile?.avatarPath) return reply(200, { avatar: null });
        const path = profile.avatarPath;
        if (
          typeof path !== "string" ||
          !new RegExp(
            "^" + session.userID + "/avatar/[a-f0-9-]{36}\\.(png|jpg|webp)$",
          ).test(path)
        )
          throw Error("invalid-image");
        const response = await fetch(objectURL(env, bucket, path, true), {
          headers,
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok)
          throw Error(
            [401, 403].includes(response.status)
              ? "verified-session-required"
              : "avatar-read-failed",
          );
        const bytes = await boundedBytes(response, 262144),
          { mime } = avatarType(bytes);
        return reply(200, { avatar: { mime, data: base64(bytes) } });
      }
    }
    return reply(400, { error: "invalid-input" });
  } catch (error) {
    const code =
      error instanceof Error ? error.message : "private-data-unavailable";
    const status =
      code === "revision-conflict"
        ? 409
        : code === "verified-session-required"
          ? 401
          : [
                "invalid-input",
                "invalid-image",
                "image-too-large",
                "native-project-too-large",
              ].includes(code)
            ? 400
            : 503;
    return reply(status, {
      error: status === 503 ? "private-data-unavailable" : code,
    });
  }
}
