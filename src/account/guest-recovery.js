import { SAVE_KEY, validateSave } from "../state.js";
import { readActiveMatch } from "../../football/src/saves.js";
// Read-only recovery after the caller has revalidated this exact sealed guest
// continuity with the Worker. It never grants play, reads legacy/member scopes,
// adopts guest work or writes/extends a trial.
export function readGuestRecovery(continuityID, acceptedID, storage) {
  if (
    continuityID !== acceptedID ||
    typeof continuityID !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(continuityID)
  )
    return null;
  const prefix = `adigunfifa2027:guest:${continuityID}:`;
  try {
    const raw = storage.getItem(prefix + SAVE_KEY);
    if (!raw) return null;
    const save = validateSave(JSON.parse(raw));
    return {
      ...save,
      activeMatch: readActiveMatch({
        getItem: (key) => storage.getItem(prefix + key),
      }),
    };
  } catch {
    return null;
  }
}

export async function readGuestSeasons(
  continuityID,
  acceptedID,
  allowed,
  factory = globalThis.indexedDB,
) {
  if (
    !factory ||
    continuityID !== acceptedID ||
    typeof continuityID !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(continuityID) ||
    !allowed()
  )
    return [];
  const { validateSeason } = await import("../ucl/core.js");
  if (!allowed()) return [];
  return new Promise((resolve, reject) => {
    const request = factory.open(
      `adigunfifa2027:guest:${continuityID}:adigunfifa2027-ucl`,
    );
    let absent = false;
    request.onupgradeneeded = () => {
      absent = true;
      request.transaction.abort();
    };
    request.onerror = () =>
      absent
        ? resolve([])
        : reject(Error("Guest recovery is no longer available."));
    request.onblocked = () =>
      reject(Error("Close older game tabs before exporting."));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      if (!allowed() || !db.objectStoreNames.contains("seasons")) {
        db.close();
        resolve([]);
        return;
      }
      const tx = db.transaction("seasons", "readonly"),
        read = tx.objectStore("seasons").getAll();
      let rows = [];
      read.onsuccess = () => {
        try {
          rows = read.result.map(validateSeason);
        } catch {
          tx.abort();
        }
      };
      tx.oncomplete = () => {
        db.close();
        resolve(allowed() ? rows : []);
      };
      tx.onabort = tx.onerror = () => {
        db.close();
        reject(Error("Guest recovery is no longer available."));
      };
    };
  });
}
