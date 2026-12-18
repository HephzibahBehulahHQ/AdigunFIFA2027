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
text +=
  "\n===== Quaternius CC0 football character foundation =====\n" +
  readFileSync("public/licenses/quaternius-characters.txt", "utf8") +
  "\nModified football garments and retargeted CC0 locomotion; stock bases are not individual athlete likenesses. See /licenses/football-characters.md.\n";
mkdirSync("public", { recursive: true });
text +=
  "\n===== Microsoft Rocketbox supporter assets =====\n" +
  readFileSync("public/licenses/rocketbox-supporters.txt", "utf8");
text +=
  "\n===== Licensed player photographs =====\nCropped/resized source photographs retain their individual Creative Commons licences. Creator, source, pinned declaration, recording date and hashes: /licenses/player-portraits.md. Photographs identify players; they are not 3D likeness scans.\n";
text +=
  "\n===== Stadium Seat Explorer: Allianz reconstruction =====\nSource: https://github.com/hszzhua2/stadium-seat-explorer/tree/24ef369da726b948f7b523b0eb68028408109225\nAdapted venue layout/builders and helpers; estimated architecture and seating. Coverage: /licenses/allianz-venue.md; source record: /football/allianz-venue-source.json.\n" +
  readFileSync("public/licenses/stadium-seat-explorer-MIT.txt", "utf8");
writeFileSync("public/THIRD_PARTY_NOTICES.txt", text);
console.log("Runtime notices:", deps.length);
