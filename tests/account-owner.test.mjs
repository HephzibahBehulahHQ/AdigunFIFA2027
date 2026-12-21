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

test("guest continuity stays distinct from member and legacy scopes, and rotation fences old guest work", () => {
  const context = createOwnerContext(true),
    raw = memory();
  raw.setItem("console", "unknown legacy bytes");
  context.setGuest(A);
  const guest = context.ownerStorage(raw),
    guestFence = context.ownerFence();
  assert.equal(guestFence.kind, "guest");
  assert.equal(guestFence.owner, null);
  assert.equal(guestFence.identityEpoch, null);
  guest.setItem("console", "guest progress");
  context.setOwner(A, "verified-member-epoch");
  assert.equal(guestFence.current(), false);
  assert.throws(() => guest.getItem("console"));
  assert.equal(context.ownerStorage(raw).getItem("console"), null);
  context.ownerStorage(raw).setItem("console", "member progress");
  context.setGuest(B);
  assert.equal(context.ownerStorage(raw).getItem("console"), null);
  context.setGuest(A);
  assert.equal(context.ownerStorage(raw).getItem("console"), "guest progress");
  assert.throws(() => guest.setItem("console", "stale guest"));
  context.setOwner(A, "next-member-epoch");
  assert.equal(context.ownerStorage(raw).getItem("console"), "member progress");
  assert.equal(raw.getItem("console"), "unknown legacy bytes");
});

test("expired guest recovery reads only the server-revalidated accepted continuity, without writes or member adoption", async () => {
  const { readGuestRecovery } =
      await import("../src/account/guest-recovery.js"),
    { SAVE_KEY, freshSave } = await import("../src/state.js");
  const storage = memory(),
    guest = { ...freshSave(), name: "Own guest player" };
  storage.setItem(
    SAVE_KEY,
    JSON.stringify({ ...freshSave(), name: "Unknown legacy" }),
  );
  storage.setItem(
    `adigunfifa2027:owner:${A}:` + SAVE_KEY,
    JSON.stringify({ ...freshSave(), name: "Member A" }),
  );
  storage.setItem(
    `adigunfifa2027:guest:${A}:` + SAVE_KEY,
    JSON.stringify(guest),
  );
  const before = [...storage.values];
  assert.equal(readGuestRecovery(A, B, storage), null);
  assert.equal(readGuestRecovery(B, B, storage), null);
  assert.equal(readGuestRecovery(A, A, storage).name, "Own guest player");
  assert.deepEqual([...storage.values], before);
  storage.setItem(`adigunfifa2027:guest:${A}:` + SAVE_KEY, "corrupt");
  assert.equal(readGuestRecovery(A, A, storage), null);
});

test("guest season recovery does not open any database without matching current continuity", async () => {
  const { readGuestSeasons } = await import("../src/account/guest-recovery.js");
  const factory = {
    open() {
      throw Error("Must not open a database");
    },
  };
  assert.deepEqual(await readGuestSeasons(A, B, () => true, factory), []);
  assert.deepEqual(await readGuestSeasons(A, A, () => false, factory), []);
});

test("native guest/member file titles preserve Unicode and reject OS-reserved names without rewriting", async () => {
  const { nativeFileName } = await import("../src/account/projects.js");
  assert.equal(nativeFileName("Ìrìn ⚽"), "Ìrìn ⚽");
  for (const name of ["NUL", "NUL.txt", "COM1", "../match", "match.", "a:b"])
    assert.throws(() => nativeFileName(name), /reserved device/);
});
