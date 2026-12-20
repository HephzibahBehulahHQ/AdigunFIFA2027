import { test } from "node:test";
import assert from "node:assert/strict";
import { createOwnerContext } from "../src/account/owner.js";
const A = "11111111-1111-4111-8111-111111111111",
  B = "22222222-2222-4222-8222-222222222222";
function memory() {
  const values = new Map();
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}
test("owner storage quarantines unknown records, preserves owners, and fences A→B→A completions", () => {
  const context = createOwnerContext(true),
    raw = memory();
  raw.setItem("console", "unassigned legacy");
  assert.throws(() => context.ownerStorage(raw).getItem("console"));
  context.setOwner(A);
  const a = context.ownerStorage(raw),
    scopeA = context.ownerDatabase("seasons");
  assert.equal(a.getItem("console"), null);
  a.setItem("console", "A saved match");
  context.setOwner(null);
  assert.throws(() => a.setItem("console", "late A"));
  context.setOwner(B);
  const b = context.ownerStorage(raw);
  assert.equal(b.getItem("console"), null);
  b.setItem("console", "B saved match");
  assert.equal(scopeA.fence.current(), false);
  assert.notEqual(scopeA.name, context.ownerDatabase("seasons").name);
  context.setOwner(A);
  assert.throws(() => a.getItem("console"));
  assert.throws(() => b.getItem("console"));
  const returned = context.ownerStorage(raw);
  assert.equal(returned.getItem("console"), "A saved match");
  assert.equal(raw.getItem("console"), "unassigned legacy");
  context.setOwner("typed@example.com");
  assert.throws(() => context.ownerStorage(raw).getItem("console"));
});
test("disabled account integration preserves existing native storage keys", () => {
  const context = createOwnerContext(false),
    raw = memory();
  const storage = context.ownerStorage(raw);
  storage.setItem("console", "existing game");
  assert.equal(raw.getItem("console"), "existing game");
  assert.equal(context.ownerDatabase("seasons").name, "seasons");
});

test("native project metadata survives validation and rejects invalid identities without changing the existing format", async () => {
  const { freshSave, validateSave } = await import("../src/state.js");
  const original = {
    ...freshSave(),
    project: { id: A, name: "Ìrìn ⚽", revision: 3 },
  };
  assert.deepEqual(
    validateSave(JSON.parse(JSON.stringify(original))),
    original,
  );
  for (const project of [
    { ...original.project, id: "unknown" },
    { ...original.project, name: "" },
    { ...original.project, revision: -1 },
  ])
    assert.throws(() => validateSave({ ...original, project }));
});
