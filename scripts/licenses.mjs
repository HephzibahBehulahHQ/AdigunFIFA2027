import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
const deps = ["react", "react-dom", "scheduler", "lucide-react", "three"];
let text =
  "ADIGUNFIFA2027 third-party notices\n\nOriginal game and interface code: Hephzibah Behulah.\nCorporate identity artwork: supplied by the owner; not relicensed as third-party code.\n\n";
for (const name of deps) {
  const root = "node_modules/" + name + "/",
    p = JSON.parse(readFileSync(root + "package.json"));
  const path = ["LICENSE", "LICENSE.md", "LICENSE.txt"].find((x) =>
    existsSync(root + x),
  );
  if (!path) throw Error("Missing license: " + name);
  text +=
    `\n===== ${name} ${p.version} (${p.license}) =====\n` +
    readFileSync(root + path, "utf8") +
    "\n";
}
mkdirSync("public", { recursive: true });
writeFileSync("public/THIRD_PARTY_NOTICES.txt", text);
console.log("Runtime notices:", deps.length);
