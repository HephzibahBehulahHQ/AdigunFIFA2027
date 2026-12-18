import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hasAllianzHomeVenue,
  venueSupporterPositions,
} from "../football/src/venues/venue-layout.js";
import {
  ALLIANZ_SECTIONS,
  getAllianzPosition,
} from "../football/src/venues/allianz-data.js";
test("Allianz is selected only for Bayern home matches and never for a neutral UEFA final", () => {
  assert.equal(
    hasAllianzHomeVenue({
      home: { id: "132" },
      competition: { id: "uefa.champions" },
    }),
    true,
  );
  assert.equal(
    hasAllianzHomeVenue({
      home: { id: "132" },
      competition: { id: "uefa.champions" },
      ucl: { round: "league" },
    }),
    true,
  );
  assert.equal(
    hasAllianzHomeVenue({
      home: { id: "132" },
      competition: { id: "uefa.champions" },
      ucl: { round: "final" },
    }),
    false,
  );
  assert.equal(
    hasAllianzHomeVenue({ home: { id: "83" }, away: { id: "132" } }),
    false,
  );
  assert.equal(
    hasAllianzHomeVenue({
      home: { id: "132" },
      competition: { id: "fifa.cwc" },
    }),
    false,
  );
  assert.equal(hasAllianzHomeVenue(null), false);
});
test("venue supporters follow source seats outside the playable pitch after the axis conversion", () => {
  const records = [];
  for (const section of ALLIANZ_SECTIONS)
    for (let row = 1; row <= section.rows; row++)
      for (let seat = 1; seat <= section.seatsPerRow; seat++) {
        const p = getAllianzPosition(section, row, seat, 0);
        records.push({
          position: p,
          rotation: Math.atan2(-p.x, -p.z),
          sectionId: section.id,
        });
      }
  const positions = venueSupporterPositions(records);
  assert.equal(positions.length, 9000);
  assert.equal(
    new Set(positions.map((p) => [p.x, p.y, p.z].join(","))).size,
    9000,
  );
  for (const p of positions) {
    assert.ok([p.x, p.y, p.z, p.facing].every(Number.isFinite));
    assert.ok(
      Math.abs(p.x) > 52.5 || Math.abs(p.z) > 34,
      "supporter must remain outside the playing field",
    );
    assert.ok(p.y >= 0 && p.y < 60);
    const distance = Math.hypot(p.x, p.z);
    assert.ok(
      (-p.x * Math.sin(p.facing) - p.z * Math.cos(p.facing)) / distance >
        0.999999,
    );
  }
  assert.deepEqual(venueSupporterPositions([]), []);
});
