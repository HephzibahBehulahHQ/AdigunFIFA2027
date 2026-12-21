import CloudProjects from "./CloudProjects";
import {
  cloudContent,
  privateDataEnabled,
  privateRequest,
} from "./private-client";
import { useEffect, useRef, useState } from "react";
import {
  listProjects,
  nativeProgress,
  nativeFileName,
  matchesProjectRevision,
  projectName,
  readProject,
  renameProject,
  writeProject,
} from "./projects.js";
import { ownerFence } from "./owner.js";
import { translate } from "../locale.js";
export default function NativeProjects({
  value,
  onOpen,
  language,
  saving,
  onClose,
}: {
  value: any;
  onOpen: (save: any) => void;
  language: string;
  saving: boolean;
  onClose: () => void;
}) {
  const [cloudRefresh, setCloudRefresh] = useState(0);
  const [rows, setRows] = useState<any[]>([]),
    [name, setName] = useState(value.project?.name || ""),
    [destination, setDestination] = useState("");
  const [copy, setCopy] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    pending = useRef(false),
    fence = useRef(ownerFence()),
    working = useRef(value);
  working.current = value;
  const guest = fence.current.kind === "guest";
  const cloudAvailable = privateDataEnabled && !guest;
  const picker = typeof (window as any).showSaveFilePicker === "function";
  const alive = useRef(true);
  function current() {
    return alive.current && fence.current.current();
  }
  function check() {
    fence.current.assert();
    if (!alive.current) throw Error("This panel is closed.");
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const t = (text: string) => translate(text, language);
  async function refresh() {
    try {
      const items = await listProjects();
      check();
      setRows(items as any[]);
    } catch (error) {
      if (current())
        setMessage(
          error instanceof Error ? error.message : "Project storage failed",
        );
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    if (saving) {
      setName(value.project?.name || "");
      setDestination("");
      setCopy(false);
      setMessage("");
      dialog.current?.showModal();
    }
  }, [saving]);
  async function open(id: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const saved = await readProject(id);
      check();
      onOpen(saved);
      setMessage("Project reopened.");
    } catch (error) {
      if (current())
        setMessage(
          error instanceof Error ? error.message : "Project storage failed",
        );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function rename(row: any, title: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const saved = await renameProject(row.id, title, row.revision);
      check();
      const active = working.current;
      if (matchesProjectRevision(active.project, "browser", row))
        onOpen({ ...active, project: saved.project });
      await refresh();
      setMessage("Project renamed.");
    } catch (error) {
      if (current())
        setMessage(
          error instanceof Error ? error.message : "Project storage failed",
        );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    let writable: any;
    try {
      check();
      const title =
          destination === "file" ? nativeFileName(name) : projectName(name),
        id = (!copy && value.project?.id) || crypto.randomUUID();
      // Invoke the operating-system picker synchronously from this confirmation.
      const filePromise =
        destination === "file" && picker
          ? (window as any).showSaveFilePicker({
              suggestedName: title + ".json",
              excludeAcceptAllOption: true,
              types: [
                {
                  description: "ADIGUNFIFA2027 native save",
                  accept: { "application/json": [".json"] },
                },
              ],
            })
          : null;
      if (destination === "browser") {
        const saved = await writeProject(value, title, { copy });
        check();
        onOpen(saved);
        await refresh();
        setMessage("Saved in this browser. Clearing site data can remove it.");
      } else if (destination === "cloud" && cloudAvailable) {
        const result = await privateRequest("projects", {
          operation: "save",
          id,
          name: title,
          revision:
            !copy && value.project?.destination === "cloud"
              ? value.project.revision
              : 0,
          content: nativeProgress(value),
        });
        check();
        onOpen(cloudContent(nativeProgress(result.content)));
        setCloudRefresh((token) => token + 1);
        setMessage("Saved to your private cloud.");
      } else if (destination === "file") {
        const handle = filePromise ? await filePromise : null;
        check();
        if (
          handle &&
          (typeof handle.name !== "string" ||
            !handle.name.toLowerCase().endsWith(".json"))
        )
          throw Error("Choose the native .json file extension.");
        const actualTitle = handle
          ? projectName(handle.name.slice(0, -5))
          : title;
        const snapshot = {
          ...nativeProgress(value),
          project: {
            id,
            name: actualTitle,
            revision: 0,
            destination: "file",
          },
        };
        const text = JSON.stringify(snapshot, null, 2);
        if (new TextEncoder().encode(text).byteLength > 1000000)
          throw Error("Project exceeds the 1 MB native save limit.");
        if (handle) {
          writable = await handle.createWritable();
          check();
          await writable.write(text);
          check();
          await writable.close();
          writable = null;
          check();
          setMessage("File saved on this device.");
        } else {
          const url = URL.createObjectURL(
            new Blob([text], { type: "application/json" }),
          );
          try {
            const link = document.createElement("a");
            link.href = url;
            link.download = title + ".json";
            link.click();
          } finally {
            setTimeout(() => URL.revokeObjectURL(url), 2000);
          }
          setMessage(
            "Download requested. Browser settings control the folder prompt.",
          );
        }
        // Metadata and normal progress recovery remain separate from named browser projects.
        setName(actualTitle);
        onOpen(snapshot);
      } else throw Error("Choose where to save.");
    } catch (error) {
      if (writable) await writable.abort().catch(() => {});
      if (current())
        setMessage(
          error instanceof DOMException && error.name === "AbortError"
            ? "Save cancelled. Your project is unchanged."
            : error instanceof Error
              ? error.message
              : "Save failed. Your project is unchanged.",
        );
    } finally {
      pending.current = false;
      if (current()) setBusy(false);
    }
  }
  return (
    <section className="settings-card native-projects">
      <h2>{t("My projects")}</h2>
      <p>
        <strong>{value.project?.name || t("Unnamed draft")}</strong>
      </p>
      <p>
        {t(
          guest
            ? "Guest browser projects belong to this trial continuity. Download a file before the trial ends to keep a copy."
            : cloudAvailable
              ? "Named browser and private cloud projects are separate from automatic progress recovery."
              : "Named browser projects are separate from automatic progress recovery. Cloud project storage is not connected.",
        )}
      </p>
      {!rows.length && (
        <p>
          {t(
            guest
              ? "No named projects saved for this guest trial."
              : "No named projects saved in this browser for this account.",
          )}
        </p>
      )}
      {rows.map((row) => (
        <article key={row.id}>
          <strong>{row.name}</strong>
          <button
            className="outline"
            disabled={busy}
            onClick={() => open(row.id)}
          >
            {t("Reopen")}
          </button>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              rename(
                row,
                (form.elements.namedItem("title") as HTMLInputElement).value,
              );
            }}
          >
            <input
              aria-label={t("Project name")}
              name="title"
              key={row.revision}
              defaultValue={row.name}
              required
              maxLength={100}
            />
            <button className="outline" disabled={busy}>
              {t("Rename")}
            </button>
          </form>
        </article>
      ))}
      {cloudAvailable && (
        <CloudProjects
          value={value}
          onOpen={onOpen}
          language={language}
          refreshToken={cloudRefresh}
        />
      )}
      {!saving && <p role="status">{t(message)}</p>}
      {saving && (
        <dialog
          ref={dialog}
          className="account-dialog"
          aria-labelledby="save-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!busy) onClose();
          }}
        >
          <button
            className="account-close"
            aria-label={t("Close")}
            onClick={() => {
              if (!busy) onClose();
            }}
            disabled={busy}
          >
            ×
          </button>
          <h2 id="save-title">{t("Save game progress")}</h2>
          <form onSubmit={save}>
            <label>
              {t("Project name")}
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={100}
              />
            </label>
            <label>
              {t("Destination")}
              <select
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                required
              >
                <option value="">{t("Choose where to save.")}</option>
                <option value="browser">{t("Save in this browser")}</option>
                {cloudAvailable && (
                  <option value="cloud">{t("Save to my cloud")}</option>
                )}
                <option value="file">
                  {t(picker ? "Save on this device…" : "Download a file")}
                </option>
              </select>
            </label>
            <p>
              {t(
                destination === "browser"
                  ? "Clearing site data can remove browser projects."
                  : picker
                    ? "Choose a folder and filename in the system dialog."
                    : "Browser settings control whether a folder prompt appears.",
              )}
            </p>
            {value.project && (
              <label className="account-visible">
                <input
                  type="checkbox"
                  checked={copy}
                  onChange={(event) => setCopy(event.target.checked)}
                />
                {t("Save as a separate copy")}
              </label>
            )}
            <p role="status">{t(message)}</p>
            <button className="primary" disabled={busy}>
              {t(busy ? "Saving…" : "Save")}
            </button>
          </form>
        </dialog>
      )}
    </section>
  );
}
