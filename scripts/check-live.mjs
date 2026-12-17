import { createHash } from "node:crypto";
const base = "https://adigunfifa2027.hephzibahbehulah.com/";
const expected = process.env.GITHUB_SHA || process.argv[2];
if (!/^[a-f0-9]{40}$/.test(expected || ""))
  throw Error("An exact expected source commit is required");
async function request(path) {
  const response = await fetch(new URL(path, base), {
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    headers: { "Cache-Control": "no-cache" },
  });
  if (!response.ok) throw Error(`HTTP ${response.status}: ${path}`);
  return response;
}
let release;
for (let attempt = 0; attempt < 90; attempt++) {
  try {
    const candidate = await (await request("release.json")).json();
    if (candidate.sourceCommit === expected) {
      release = candidate;
      break;
    }
  } catch {}
  await new Promise((r) => setTimeout(r, 2000));
}
if (
  !release ||
  release.product !== "ADIGUNFIFA2027" ||
  !release.assets ||
  typeof release.assets !== "object"
)
  throw Error("Exact reviewed release is not live");
const entries = Object.entries(release.assets);
if (entries.length < 10 || entries.length > 100)
  throw Error("Unexpected runtime manifest");
for (const [path, digest] of entries) {
  if (path === "CNAME" || path === ".nojekyll") continue;
  if (
    !/^[\w./-]+$/.test(path) ||
    path.includes("..") ||
    path.startsWith("/") ||
    !/^([a-f0-9]{64})$/.test(digest)
  )
    throw Error("Invalid runtime manifest entry");
  const bytes = Buffer.from(await (await request(path)).arrayBuffer());
  if (createHash("sha256").update(bytes).digest("hex") !== digest)
    throw Error(`Live hash mismatch: ${path}`);
}
console.log("Live source verified:", expected);
console.log(
  "Live runtime hashes verified:",
  entries.filter(([p]) => p !== "CNAME" && p !== ".nojekyll").length,
);
