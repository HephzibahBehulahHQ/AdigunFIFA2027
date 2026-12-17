import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  validateHighlights,
  filterHighlights,
} from "../src/real-world/highlight-library.js";

const read = () =>
  JSON.parse(readFileSync("public/football/highlights/manifest.json", "utf8"));

test("ten sourced recordings span five archive years and retain individual licences and exact distributed bytes", () => {
  const clips = validateHighlights(read());
  assert.equal(clips.length, 10);
  assert.deepEqual(
    [...new Set(clips.map((clip) => clip.year))],
    [2026, 2025, 2024, 2023, 2022],
  );
  assert.equal(clips[0].away, "Shkëndija");
  assert.equal(clips[0].date, "2026-02-26");
  for (const clip of clips) {
    const folder =
      "public" + clip.video.slice(0, clip.video.lastIndexOf("/") + 1);
    const media = [clip.video, clip.poster].map((path) =>
      path.split("/").at(-1),
    );
    assert.deepEqual(Object.keys(clip.files).sort(), media.sort());
    for (const name of media) {
      const bytes = readFileSync(folder + name);
      assert.equal(bytes.length, clip.files[name].bytes);
      assert.ok(bytes.length < 25 * 1024 * 1024);
      assert.equal(
        createHash("sha256").update(bytes).digest("hex"),
        clip.files[name].sha256,
      );
    }
  }
});

test("archive search finds real club names with plain keyboard spelling and combines year filters", () => {
  const clips = validateHighlights(read());
  assert.deepEqual(
    filterHighlights(clips, "genclerbirligi", "2025").map((clip) => clip.date),
    ["2025-08-09"],
  );
  assert.equal(
    filterHighlights(clips, "caykur rizespor")[0].date,
    "2024-02-23",
  );
  assert.equal(filterHighlights(clips, "Samsunspor penalty", "2023").length, 3);
  assert.deepEqual(filterHighlights(clips, "Arsenal"), []);
  assert.deepEqual(filterHighlights(clips, "", "2006"), []);
});

test("invalid licences, source declarations, dates and external media cannot enter the watchable library", () => {
  for (const change of [
    (v) => {
      v.clips[0].video = "https://example.org/unknown.mp4";
    },
    (v) => {
      v.clips[0].license = "Unknown";
    },
    (v) => {
      v.clips[0].sourcePage = "javascript:alert(1)";
    },
    (v) => {
      v.clips[0].sourceRevision = 0;
    },
    (v) => {
      v.clips[0].sourceSha256 = "unverified";
    },
    (v) => {
      v.clips[0].date = "2026-02-31";
    },
    (v) => {
      v.clips[0].silent = false;
    },
    (v) => {
      v.clips.push(v.clips[0]);
    },
  ]) {
    const manifest = read();
    change(manifest);
    assert.throws(() => validateHighlights(manifest));
  }
});
