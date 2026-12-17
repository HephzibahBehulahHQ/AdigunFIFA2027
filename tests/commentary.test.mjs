import { test } from "node:test";
import assert from "node:assert/strict";
import {
  matchCommentary,
  createMatchCommentator,
} from "../football/src/commentary.js";
const selection = { home: { name: "Arsenal" }, away: { name: "Chelsea" } };
const match = { score: [2, 1], players: [{ id: 8, name: "Bukayo Saka" }] };
test("commentary reports actual selected teams, score and receiving player without inventing a scorer", () => {
  assert.equal(
    matchCommentary({ type: "goal", team: 0 }, match, selection),
    "Goal for Arsenal! Arsenal 2, Chelsea 1.",
  );
  assert.equal(
    matchCommentary({ type: "receive", player: 8 }, match, selection),
    "Bukayo Saka takes possession.",
  );
  assert.equal(
    matchCommentary({ type: "receive", player: 99 }, match, selection),
    null,
  );
  assert.equal(
    matchCommentary({ type: "goal", team: 2 }, match, selection),
    null,
  );
  assert.equal(matchCommentary({ type: "goal", team: 0 }, match, null), null);
});
function setup(voices = [{ name: "Installed English", lang: "en-GB" }]) {
  const button = new EventTarget(),
    status = {},
    spoken = [];
  button.setAttribute = () => {};
  const speech = new EventTarget();
  let cancellations = 0,
    level = 0.6,
    time = 0;
  Object.assign(speech, {
    getVoices: () => voices,
    speak: (u) => spoken.push(u),
    cancel: () => cancellations++,
  });
  const commentator = createMatchCommentator({
    button,
    status,
    speech,
    volume: () => level,
    now: () => time,
    Utterance: class {
      constructor(text) {
        this.text = text;
      }
    },
  });
  return {
    button,
    status,
    spoken,
    speech,
    commentator,
    cancellations: () => cancellations,
    mute: () => (level = 0),
    advance: () => (time += 6000),
  };
}
test("speech never starts before explicit interaction and missing voices remain unavailable", () => {
  const a = setup();
  a.commentator.narrate({ type: "goal", team: 0 }, match, selection);
  assert.equal(a.spoken.length, 0);
  const b = setup([]);
  b.button.dispatchEvent(new Event("click"));
  assert.equal(b.button.disabled, true);
  assert.equal(b.commentator.diagnostics().enabled, false);
  assert.match(b.status.textContent, /No English speech voice/);
});
test("actual event narration uses selected installed voice and volume; priority incidents replace stale speech", () => {
  const a = setup();
  a.button.dispatchEvent(new Event("click"));
  a.commentator.narrate({ type: "receive", player: 8 }, match, selection);
  assert.equal(a.spoken[0].text, "Bukayo Saka takes possession.");
  assert.equal(a.spoken[0].voice.name, "Installed English");
  assert.equal(a.spoken[0].volume, 0.6);
  a.commentator.narrate({ type: "receive", player: 8 }, match, selection);
  assert.equal(a.spoken.length, 1);
  a.commentator.narrate({ type: "goal", team: 1 }, match, selection);
  assert.equal(a.spoken.length, 2);
  assert.match(a.spoken[1].text, /Goal for Chelsea/);
  assert.equal(a.cancellations(), 2);
  a.mute();
  a.commentator.narrate({ type: "fulltime" }, match, selection);
  assert.equal(a.spoken.length, 2);
  assert.equal(a.cancellations(), 3);
});
test("speech errors report failure and disposal removes controls and cancels outstanding narration", () => {
  const a = setup();
  a.button.dispatchEvent(new Event("click"));
  a.commentator.narrate({ type: "fulltime" }, match, selection);
  a.spoken[0].onerror({ error: "voice-unavailable" });
  assert.equal(a.commentator.diagnostics().enabled, false);
  assert.match(a.status.textContent, /voice-unavailable/);
  a.commentator.dispose();
  a.button.dispatchEvent(new Event("click"));
  assert.equal(a.commentator.diagnostics().enabled, false);
});
test("removing the installed voice disables commentary instead of retaining a false available state", () => {
  const voices = [{ name: "English voice", lang: "en" }],
    a = setup(voices);
  a.button.dispatchEvent(new Event("click"));
  assert.equal(a.commentator.diagnostics().enabled, true);
  voices.length = 0;
  a.speech.dispatchEvent(new Event("voiceschanged"));
  assert.equal(a.commentator.diagnostics().enabled, false);
  assert.equal(a.commentator.diagnostics().available, false);
  assert.equal(a.button.disabled, true);
});
