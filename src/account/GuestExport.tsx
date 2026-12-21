import { useState } from "react";
import GuestSeasonExport from "./GuestSeasonExport";
import { nativeProgress, nativeFileName } from "./projects.js";
import { translate } from "../locale.js";
export default function GuestExport({
  snapshot,
  continuityID,
  allowed,
  language,
}: {
  snapshot: any;
  continuityID: string;
  allowed: () => boolean;
  language: string;
}) {
  const [name, setName] = useState(snapshot?.project?.name || ""),
    [message, setMessage] = useState("");
  const t = (value: string) => translate(value, language);
  return (
    <>
      <section className="settings-card">
        <h2>{t("Keep your guest progress")}</h2>
        <p>
          {t(
            "Gameplay is locked. You can still download this guest session's native progress; sign-in does not adopt it.",
          )}
        </p>
        {snapshot && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              try {
                if (!allowed())
                  throw Error("Guest recovery is no longer available.");
                const title = nativeFileName(name);
                const value = {
                  ...nativeProgress(snapshot),
                  project: {
                    id: snapshot.project?.id || crypto.randomUUID(),
                    name: title,
                    revision: 0,
                    destination: "file",
                  },
                };
                const url = URL.createObjectURL(
                  new Blob([JSON.stringify(value, null, 2)], {
                    type: "application/json",
                  }),
                );
                const link = document.createElement("a");
                link.href = url;
                link.download = title + ".json";
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 2000);
                setMessage(
                  "Download requested. Browser settings control the folder prompt.",
                );
              } catch (error) {
                setMessage(
                  error instanceof Error
                    ? error.message
                    : "Save failed. Your project is unchanged.",
                );
              }
            }}
          >
            <label>
              {t("Project name")}
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={100}
              />
            </label>
            <p>
              {t("Browser settings control whether a folder prompt appears.")}
            </p>
            <button className="primary">{t("Download a file")}</button>
          </form>
        )}
        <p role="status">{t(message)}</p>
      </section>
      <GuestSeasonExport
        continuityID={continuityID}
        allowed={allowed}
        language={language}
      />
    </>
  );
}
