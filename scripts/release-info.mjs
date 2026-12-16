import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const pkg = JSON.parse(readFileSync("package.json", "utf8")),
  sha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const assets = {};
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = dir + "/" + e.name;
    if (e.isDirectory()) walk(p);
    else
      assets[p.slice(5)] = createHash("sha256")
        .update(readFileSync(p))
        .digest("hex");
  }
}
walk("dist");
writeFileSync(
  "dist/release.json",
  JSON.stringify(
    {
      product: "ADIGUNFIFA2027",
      version: pkg.version,
      sourceCommit: sha,
      assets,
    },
    null,
    2,
  ) + "\n",
);
console.log("Release provenance:", sha, "files:", Object.keys(assets).length);
