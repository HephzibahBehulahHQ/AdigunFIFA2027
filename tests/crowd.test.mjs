import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRecordedCrowd } from "../football/src/crowd.js";
test("bundled crowd recordings retain their source attribution and exact unmodified bytes", () => {
  const root = new URL("../public/football/audio/", import.meta.url),
    manifest = JSON.parse(readFileSync(new URL("manifest.json", root), "utf8"));
  assert.equal(manifest.source.author, "Gregor Quendel");
  assert.equal(manifest.source.license, "CC-BY-4.0");
  for (const file of manifest.files) {
    const data = readFileSync(new URL(file.file, root));
    assert.equal(data.length, file.bytes);
    assert.equal(createHash("sha256").update(data).digest("hex"), file.sha256);
    assert.ok(data.length > 100000);
  }
  assert.match(
    readFileSync(
      new URL("../public/licenses/crowd-audio.md", import.meta.url),
      "utf8",
    ),
    /Gregor Quendel/,
  );
});
function setup() {
  const media = [],
    button = new EventTarget(),
    status = {};
  button.setAttribute = () => {};
  let paused = true,
    level = 0.8;
  class Media extends EventTarget {
    constructor(src) {
      super();
      this.src = src;
      this.paused = true;
      this.currentTime = 0;
      this.readyState = 4;
      media.push(this);
    }
    canPlayType() {
      return "probably";
    }
    play() {
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
    removeAttribute() {
      this.src = "";
    }
    load() {}
  }
  const crowd = createRecordedCrowd({
    button,
    status,
    volume: () => level,
    isPaused: () => paused,
    AudioClass: Media,
  });
  return {
    crowd,
    media,
    button,
    status,
    resume: () => (paused = false),
    pause: () => (paused = true),
    mute: () => (level = 0),
  };
}
test("crowd audio stays silent before explicit enable and pauses with the match or global mute", async () => {
  const a = setup();
  a.crowd.sync(true);
  assert.equal(a.crowd.diagnostics().playing, false);
  a.button.dispatchEvent(new Event("click"));
  assert.equal(a.media[0].paused, true);
  a.resume();
  a.crowd.sync(true);
  await Promise.resolve();
  assert.equal(a.crowd.diagnostics().playing, true);
  a.pause();
  a.crowd.sync(true);
  assert.equal(a.media[0].paused, true);
  a.resume();
  a.mute();
  a.crowd.sync(true);
  assert.equal(a.media[0].paused, true);
  assert.match(a.status.textContent, /muted/);
});
test("actual goal callbacks start the licensed cheer and disposal stops all playback", () => {
  const a = setup();
  a.crowd.goal();
  assert.equal(a.media[1].paused, true);
  a.button.dispatchEvent(new Event("click"));
  a.resume();
  a.crowd.sync(true);
  a.crowd.goal();
  assert.equal(a.media[1].paused, false);
  assert.equal(a.media[1].currentTime, 0);
  assert.ok(a.media[1].volume > a.media[0].volume);
  a.crowd.dispose();
  assert.ok(a.media.every((m) => m.paused && !m.src));
  assert.equal(a.crowd.diagnostics().enabled, false);
});
test("media failures are reported without claiming active crowd sound", () => {
  const a = setup();
  a.button.dispatchEvent(new Event("click"));
  a.media[0].dispatchEvent(new Event("error"));
  assert.equal(a.crowd.diagnostics().enabled, false);
  assert.match(a.status.textContent, /could not play/);
});
