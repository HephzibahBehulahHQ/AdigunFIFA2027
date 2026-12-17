import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createFootballProvider } from "./football-provider.mjs";
import { createFootballHandler } from "./football-http.mjs";
export function createApp({
  provider = createFootballProvider(),
  dist = resolve("dist"),
} = {}) {
  const football = createFootballHandler(provider);
  return createServer(async (req, res) => {
    const u = new URL(req.url, "http://localhost");
    if (u.pathname === "/api/football") {
      const response = await football(
        new Request(u, { method: req.method === "GET" ? "GET" : "POST" }),
      );
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    if (!["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405).end();
      return;
    }
    try {
      const relative = decodeURIComponent(u.pathname);
      const path = resolve(
        dist,
        "." + relative + (relative.endsWith("/") ? "index.html" : ""),
      );
      if (!path.startsWith(dist + sep)) throw Error("Forbidden path");
      const info = await stat(path);
      if (!info.isFile() || info.size > 30000000)
        throw Error("Unavailable file");
      const types = {
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".svg": "image/svg+xml",
        ".webm": "video/webm",
        ".glb": "model/gltf-binary",
        ".gltf": "model/gltf+json",
      };
      res.setHeader(
        "Content-Type",
        types[extname(path)] || "application/octet-stream",
      );
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.end(req.method === "HEAD" ? undefined : await readFile(path));
    } catch {
      res.writeHead(404).end("Not found");
    }
  });
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const port = Number(process.env.PORT || 3002);
  createApp().listen(port, "0.0.0.0", () =>
    console.log("ADIGUNFIFA2027 football API and runtime: port " + port),
  );
}
