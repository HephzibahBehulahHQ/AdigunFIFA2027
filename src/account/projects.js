import { ownerDatabase } from "./owner.js";
import { validateSave } from "../state.js";
import { validateMatchSave } from "../../football/src/saves.js";
export function projectName(value) {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.trim().length > 100 ||
    /[\u0000-\u001f]/u.test(value)
  )
    throw Error("Choose a project name of 1–100 characters.");
  return value.trim();
}
export function nativeFileName(value) {
  const title = projectName(value);
  if (
    /[\\/:*?"<>|]/.test(title) ||
    /[. ]$/.test(title) ||
    /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(title)
  )
    throw Error("Choose a filename without reserved device characters.");
  return title;
}
// Only an explicitly matching named-store revision may adopt rename metadata.
// A coincident UUID in a file/legacy/older working copy is not that revision.
export function matchesProjectRevision(project, destination, row) {
  return (
    ["browser", "cloud"].includes(destination) &&
    project?.destination === destination &&
    typeof row?.id === "string" &&
    row.id.length > 0 &&
    project.id === row.id &&
    Number.isSafeInteger(row.revision) &&
    row.revision > 0 &&
    project.revision === row.revision
  );
}
export function nativeProgress(value) {
  const save = validateSave(value);
  return {
    ...save,
    ...(value.activeMatch
      ? { activeMatch: validateMatchSave(value.activeMatch) }
      : {}),
  };
}
async function transact(mode, operation) {
  const scope = ownerDatabase("console-projects-v1");
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(scope.name, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("projects", { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onblocked = () =>
      reject(Error("Close older project tabs before saving."));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      if (!scope.fence.current()) {
        db.close();
        reject(Error("Account changed"));
      } else resolve(db);
    };
  });
  if (!scope.fence.current()) {
    db.close();
    throw Error("Account changed");
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction("projects", mode);
    let result, failure;
    const fail = (error) => {
      failure = error;
      tx.abort();
    };
    tx.oncomplete = () => {
      db.close();
      if (scope.fence.current()) resolve(result);
      else reject(Error("Account changed"));
    };
    tx.onerror = tx.onabort = () => {
      db.close();
      reject(failure || tx.error || Error("Project storage failed"));
    };
    const guard = (callback) => (event) => {
      if (!scope.fence.current()) {
        fail(Error("Account changed"));
        return;
      }
      try {
        callback(event);
      } catch (error) {
        fail(error);
      }
    };
    try {
      operation(
        tx.objectStore("projects"),
        (value) => {
          result = value;
        },
        fail,
        guard,
      );
    } catch (error) {
      fail(error);
    }
  });
}
export function listProjects() {
  return transact("readonly", (store, done, _fail, guard) => {
    const request = store.getAll();
    request.onsuccess = guard(() =>
      done(
        request.result.map((row) => ({
          id: row.id,
          name: row.name,
          revision: row.revision,
          updatedAt: row.updatedAt,
        })),
      ),
    );
  });
}
export function readProject(id) {
  return transact("readonly", (store, done, _fail, guard) => {
    const request = store.get(id);
    request.onsuccess = guard(() => {
      if (!request.result) throw Error("Project not found");
      const content = nativeProgress(request.result.content);
      done({
        ...content,
        project: { ...content.project, destination: "browser" },
      });
    });
  });
}
export function writeProject(value, name, { copy = false } = {}) {
  const content = nativeProgress(value),
    title = projectName(name),
    id = (!copy && content.project?.id) || crypto.randomUUID();
  const expected =
    copy || content.project?.destination !== "browser"
      ? 0
      : content.project?.revision || 0;
  return transact("readwrite", (store, done, _fail, guard) => {
    const request = store.get(id);
    request.onsuccess = guard(() => {
      if ((request.result?.revision || 0) !== expected)
        throw Error(
          "This project changed in another tab. Reopen it before saving.",
        );
      const revision = expected + 1,
        updatedAt = new Date().toISOString();
      const saved = {
        ...content,
        project: { id, name: title, revision, destination: "browser" },
      };
      if (new TextEncoder().encode(JSON.stringify(saved)).byteLength > 1000000)
        throw Error("Project exceeds the 1 MB native save limit.");
      store.put({ id, name: title, revision, updatedAt, content: saved });
      done(saved);
    });
  });
}
export function renameProject(id, name, expectedRevision) {
  const title = projectName(name);
  return transact("readwrite", (store, done, _fail, guard) => {
    const request = store.get(id);
    request.onsuccess = guard(() => {
      const row = request.result;
      if (!row || row.revision !== expectedRevision)
        throw Error(
          "This project changed in another tab. Reopen it before renaming.",
        );
      const revision = row.revision + 1;
      const content = {
        ...nativeProgress(row.content),
        project: { id, name: title, revision, destination: "browser" },
      };
      store.put({
        ...row,
        name: title,
        revision,
        content,
        updatedAt: new Date().toISOString(),
      });
      done(content);
    });
  });
}
