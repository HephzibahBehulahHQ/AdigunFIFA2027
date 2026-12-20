import { ownerDatabase } from "../account/owner.js";
import { validateSeason } from "./core.js";
const DATABASE = "adigunfifa2027-ucl";
const STORE = "seasons";
export class SeasonConflictError extends Error {
  constructor() {
    super("This season changed in another tab. Reload before saving.");
    this.name = "SeasonConflictError";
  }
}
export function openSeasonStore(factory = globalThis.indexedDB) {
  if (!factory)
    return Promise.reject(
      Error("IndexedDB is unavailable; season progress cannot be stored."),
    );
  return new Promise((resolve, reject) => {
    const scope = ownerDatabase(DATABASE);
    const request = factory.open(scope.name, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE))
        request.result.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () =>
      reject(Error("Close older game tabs to upgrade season storage."));
    request.onsuccess = () => {
      if (!scope.fence.current()) {
        request.result.close();
        reject(Error("Account changed"));
        return;
      }
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}
async function transaction(mode, operation, factory) {
  const scope = ownerDatabase(DATABASE);
  const db = await openSeasonStore(factory);
  if (!scope.fence.current()) {
    db.close();
    throw Error("Account changed");
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    let result, failure;
    const fail = (error) => {
      failure = error;
      tx.abort();
    };
    tx.oncomplete = () => {
      db.close();
      if (!scope.fence.current()) {
        reject(Error("Account changed"));
        return;
      }
      resolve(result);
    };
    tx.onabort = tx.onerror = () => {
      db.close();
      reject(failure || tx.error || Error("Season storage failed"));
    };
    try {
      operation(
        tx.objectStore(STORE),
        (value) => {
          result = value;
        },
        fail,
        scope.fence,
      );
    } catch (error) {
      fail(error);
    }
  });
}
export async function saveSeason(
  state,
  { expectedRevision = null, factory } = {},
) {
  const snapshot = structuredClone(validateSeason(state));
  if (
    typeof snapshot.id !== "string" ||
    !snapshot.id ||
    snapshot.id.length > 150
  )
    throw Error("Invalid season save identifier");
  return transaction(
    "readwrite",
    (store, done, fail, fence) => {
      const read = store.get(snapshot.id);
      read.onsuccess = () => {
        if (!fence.current()) {
          fail(Error("Account changed"));
          return;
        }
        if (
          (read.result?.revision ?? null) !== expectedRevision ||
          (read.result && snapshot.revision <= read.result.revision)
        ) {
          fail(new SeasonConflictError());
          return;
        }
        store.put(snapshot);
        done(snapshot);
      };
    },
    factory,
  );
}
export async function loadSeason(id, { factory } = {}) {
  return transaction(
    "readonly",
    (store, done, fail, fence) => {
      const read = store.get(id);
      read.onsuccess = () => {
        if (!fence.current()) {
          fail(Error("Account changed"));
          return;
        }
        try {
          done(read.result ? validateSeason(read.result) : null);
        } catch (error) {
          fail(error);
        }
      };
    },
    factory,
  );
}
export async function listSeasons({ factory } = {}) {
  return transaction(
    "readonly",
    (store, done, fail, fence) => {
      const read = store.getAll();
      read.onsuccess = () => {
        if (!fence.current()) {
          fail(Error("Account changed"));
          return;
        }
        try {
          done(read.result.map(validateSeason));
        } catch (error) {
          fail(error);
        }
      };
    },
    factory,
  );
}
export async function deleteSeason(id, { expectedRevision, factory } = {}) {
  return transaction(
    "readwrite",
    (store, done, fail, fence) => {
      const read = store.get(id);
      read.onsuccess = () => {
        if (!fence.current()) {
          fail(Error("Account changed"));
          return;
        }
        if ((read.result?.revision ?? null) !== expectedRevision) {
          fail(new SeasonConflictError());
          return;
        }
        store.delete(id);
        done(true);
      };
    },
    factory,
  );
}
export function exportSeason(state) {
  return JSON.stringify(
    {
      product: "ADIGUNFIFA2027",
      format: "ucl-season",
      version: 1,
      season: validateSeason(state),
    },
    null,
    2,
  );
}
export function importSeason(text) {
  if (typeof text !== "string" || text.length > 2000000)
    throw Error("Season file is too large or invalid");
  const data = JSON.parse(text);
  if (
    data.product !== "ADIGUNFIFA2027" ||
    data.format !== "ucl-season" ||
    data.version !== 1
  )
    throw Error("Unsupported season file");
  return validateSeason(data.season);
}
