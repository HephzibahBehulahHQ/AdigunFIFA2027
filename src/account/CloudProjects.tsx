import { useEffect, useRef, useState } from "react";
import { ownerFence } from "./owner.js";
import {
  nativeProgress,
  projectName,
  matchesProjectRevision,
} from "./projects.js";
import {
  cloudContent,
  privateDataEnabled,
  privateRequest,
} from "./private-client";
import { translate } from "../locale.js";
export default function CloudProjects({
  value,
  onOpen,
  language,
  refreshToken,
}: {
  value: any;
  onOpen: (content: any) => void;
  language: string;
  refreshToken: number;
}) {
  const [rows, setRows] = useState<any[]>([]),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const fence = useRef(ownerFence()),
    pending = useRef(false),
    working = useRef(value);
  working.current = value;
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
    const result = await privateRequest("projects", { operation: "list" });
    check();
    if (!Array.isArray(result.projects))
      throw Error(
        "Private cloud operation failed. Your saved work is unchanged.",
      );
    setRows(result.projects);
  }
  useEffect(() => {
    if (!privateDataEnabled) return;
    refresh().catch((error) => {
      if (current())
        setMessage(
          error instanceof Error
            ? error.message
            : "Private cloud operation failed. Your saved work is unchanged.",
        );
    });
  }, [refreshToken]);
  async function act(
    row: any,
    operation: "read" | "rename" | "delete",
    name?: string,
  ) {
    if (pending.current) return;
    if (
      operation === "delete" &&
      !confirm(
        t(
          "Delete this private cloud project? Your current progress remains open.",
        ),
      )
    )
      return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    try {
      check();
      const result = await privateRequest("projects", {
        operation,
        id: row.id,
        revision: row.revision,
        ...(operation === "rename" ? { name: projectName(name) } : {}),
      });
      check();
      if (operation === "read")
        onOpen(cloudContent(nativeProgress(result.content)));
      else if (
        operation === "rename" &&
        matchesProjectRevision(working.current.project, "cloud", row)
      )
        onOpen({
          ...working.current,
          project: cloudContent(nativeProgress(result.content)).project,
        });
      else if (
        operation === "delete" &&
        value.project?.id === row.id &&
        value.project?.destination === "cloud"
      )
        onOpen({ ...value, project: undefined });
      if (operation !== "read") await refresh();
      setMessage(
        operation === "read"
          ? "Project reopened."
          : operation === "rename"
            ? "Project renamed."
            : "Private cloud project deleted.",
      );
    } catch (error) {
      if (current())
        setMessage(
          error instanceof Error
            ? error.message
            : "Private cloud operation failed. Your saved work is unchanged.",
        );
    } finally {
      pending.current = false;
      if (current()) setBusy(false);
    }
  }
  if (!privateDataEnabled) return null;
  return (
    <section className="cloud-projects">
      <h3>{t("My private cloud projects")}</h3>
      <button
        className="outline"
        disabled={busy}
        onClick={() =>
          refresh().catch((error) => {
            if (current()) setMessage(error.message);
          })
        }
      >
        {t("Refresh")}
      </button>
      {!rows.length && (
        <p>{t("No private cloud projects for this account.")}</p>
      )}
      {rows.map((row) => (
        <article key={row.id}>
          <strong>{row.name}</strong>
          <button
            className="outline"
            disabled={busy}
            onClick={() => act(row, "read")}
          >
            {t("Reopen")}
          </button>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              act(
                row,
                "rename",
                (
                  event.currentTarget.elements.namedItem(
                    "title",
                  ) as HTMLInputElement
                ).value,
              );
            }}
          >
            <input
              name="title"
              aria-label={t("Project name")}
              defaultValue={row.name}
              key={row.revision}
              maxLength={100}
              required
            />
            <button className="outline" disabled={busy}>
              {t("Rename")}
            </button>
          </form>
          <button
            className="danger"
            disabled={busy}
            onClick={() => act(row, "delete")}
          >
            {t("Delete")}
          </button>
        </article>
      ))}
      <p role="status">{t(message)}</p>
    </section>
  );
}
