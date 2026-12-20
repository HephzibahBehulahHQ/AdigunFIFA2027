import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { matchKitPalettes } from "../football/src/kit-palettes.js";
import kits from "../football/data/keeper-kits.json" with { type: "json" };
for (const [id, competition] of [
  ["359", "eng.1"],
  ["86", "esp.1"],
]) {
  test(
    "licensed goalkeeper artwork matches the pinned season for " + id,
    () => {
      const kit = kits[id];
      const match = {
        home: { id },
        away: { id: "0" },
        competition: { id: competition },
        seasons: ["2026-27", "2026-27"],
      };
      assert.equal(matchKitPalettes(match)[0].source.revision, kit.revision);
      assert.equal(
        matchKitPalettes({ ...match, seasons: ["2025-26", "2025-26"] })[0],
        null,
      );
      for (const part of [
        "body",
        "leftSleeve",
        "rightSleeve",
        "shorts",
        "socks",
      ]) {
        const asset = kit.patterns[part];
        assert.equal(asset.license, "CC0");
        assert.match(asset.page, /^https:\/\/commons\.wikimedia\.org\//);
        assert.equal(
          createHash("sha256")
            .update(Buffer.from(asset.dataUrl.split(",")[1], "base64"))
            .digest("hex"),
          asset.sha256,
        );
      }
    },
  );
}
