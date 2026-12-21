// A verified server response is the only caller allowed to establish this scope.
// Legacy unassigned keys and databases remain untouched and unreachable here.
export const accountsEnabled =
  import.meta.env?.VITE_PRODUCT_ACCOUNTS === "true";
export function createOwnerContext(enabled) {
  let authority = null,
    generation = 0,
    serverEpoch = null,
    guest = null;
  function setOwner(userID, identityEpoch = null) {
    guest = null;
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
  function setGuest(continuityID) {
    setOwner(null);
    guest =
      typeof continuityID === "string" && /^[a-f0-9-]{36}$/i.test(continuityID)
        ? continuityID
        : null;
  }
  function ownerFence() {
    const owner = authority,
      guestID = guest,
      epoch = generation;
    return {
      owner,
      guestID,
      kind: owner ? "member" : guestID ? "guest" : null,
      identityEpoch: serverEpoch,
      current: () =>
        !enabled ||
        ((owner !== null || guestID !== null) &&
          owner === authority &&
          guestID === guest &&
          epoch === generation),
      assert() {
        if (!this.current()) throw Error("Account verification required");
      },
      prefix: enabled
        ? owner
          ? `adigunfifa2027:owner:${owner}:`
          : `adigunfifa2027:guest:${guestID}:`
        : "",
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
  return { setOwner, setGuest, ownerFence, ownerStorage, ownerDatabase };
}
export const { setOwner, setGuest, ownerFence, ownerStorage, ownerDatabase } =
  createOwnerContext(accountsEnabled);
