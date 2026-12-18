import { createFootballProvider } from "./football-provider.mjs";
import { createFootballHandler } from "./football-http.mjs";
export function createFootballWorker(provider = undefined) {
  // Only completed JSON data crosses requests. Pending queues and fetches must
  // stay in the request that owns their workerd I/O context.
  const cache = new Map();
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      const sourceCommit = /^[a-f0-9]{40}$/.test(env.SOURCE_COMMIT || "")
        ? env.SOURCE_COMMIT
        : null;
      const headers = {
        "Content-Type": "application/json; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      };
      const json = (value, status) =>
        new Response(JSON.stringify(value), { status, headers });
      if (
        ![
          "adigunfifa2027.hephzibahbehulah.com",
          "localhost",
          "127.0.0.1",
        ].includes(url.hostname)
      )
        return json({ error: "Unknown product host" }, 404);
      if (!["/api/football", "/api/football/health"].includes(url.pathname))
        return json({ error: "Not found" }, 404);
      if (request.method !== "GET") {
        headers.Allow = "GET";
        return json({ error: "GET required" }, 405);
      }
      if (!sourceCommit || typeof env.RATE_LIMITER?.limit !== "function")
        return json(
          { error: "Football service configuration is incomplete" },
          503,
        );
      try {
        const { success } = await env.RATE_LIMITER.limit({
          key: request.headers.get("CF-Connecting-IP") || "unknown",
        });
        if (!success) {
          headers["Retry-After"] = "60";
          return json(
            { error: "Too many football requests; retry shortly" },
            429,
          );
        }
      } catch {
        return json({ error: "Football request limiter unavailable" }, 503);
      }
      headers["X-Adigun-Source-Commit"] = sourceCommit;
      if (url.pathname === "/api/football/health")
        return json(
          { product: "ADIGUNFIFA2027", service: "football-data", sourceCommit },
          200,
        );
      const handle = createFootballHandler(
        provider || createFootballProvider(fetch, { cache }),
      );
      const response = await handle(request);
      response.headers.set("X-Adigun-Source-Commit", sourceCommit);
      return response;
    },
  };
}
export default createFootballWorker();
