// A verified server response is the only caller allowed to establish this scope.
// Legacy unassigned keys and databases remain untouched and unreachable here.
export const accountsEnabled =
  import.meta.env?.VITE_PRODUCT_ACCOUNTS === "true";
export function createOwnerContext(enabled) {
  let authority = null,
    generation = 0,
    serverEpoch = null;
  function setOwner(userID, identityEpoch = null) {
    serverEpoch = typeof identityEpoch === "string" ? identityEpoch : null;
    generation++;
    authority =
      userID &&
      /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
        userID,
      )
        ? userID
        : null;
  }
  function ownerFence() {
    const owner = authority,
      epoch = generation;
    return {
      owner,
      identityEpoch: serverEpoch,
      current: () =>
        !enabled ||
        (owner !== null && owner === authority && epoch === generation),
      assert() {
        if (!this.current()) throw Error("Account verification required");
      },
      prefix: enabled ? `adigunfifa2027:owner:${owner}:` : "",
    };
  }
  function ownerStorage(storage) {
    const fence = ownerFence();
    return {
      getItem(key) {
        fence.assert();
        return storage.getItem(fence.prefix + key);
      },
      setItem(key, value) {
        fence.assert();
        storage.setItem(fence.prefix + key, value);
      },
      removeItem(key) {
        fence.assert();
        storage.removeItem(fence.prefix + key);
      },
    };
  }
  function ownerDatabase(name) {
    const fence = ownerFence();
    fence.assert();
    return { name: fence.prefix + name, fence };
  }
  return { setOwner, ownerFence, ownerStorage, ownerDatabase };
}
export const { setOwner, ownerFence, ownerStorage, ownerDatabase } =
  createOwnerContext(accountsEnabled);
