import { useEffect, useRef, useState } from "react";
import { acceptedGuest } from "./continuity.js";
import { readGuestSeasons } from "./guest-recovery.js";
import { exportSeason } from "../ucl/store.js";
import { translate } from "../locale.js";
export default function GuestSeasonExport({
  continuityID,
  allowed,
  language,
}: {
  continuityID: string;
  allowed: () => boolean;
  language: string;
}) {
  const [rows, setRows] = useState<any[]>([]),
    [message, setMessage] = useState("");
  const current = useRef(allowed);
  current.current = allowed;
  const t = (value: string) => translate(value, language);
  useEffect(() => {
    let alive = true;
    readGuestSeasons(
      continuityID,
      acceptedGuest(),
      () => alive && current.current(),
    )
      .then((items: any) => {
        if (alive && current.current()) setRows(items);
      })
      .catch(() => {
        if (alive && current.current())
          setMessage("Guest recovery is no longer available.");
      });
    return () => {
      alive = false;
    };
  }, [continuityID, allowed]);
  return (
    <section className="settings-card">
      <h2>{t("Guest season files")}</h2>
      <p>
        {t(
          "Season downloads keep the original native season format. They do not reopen gameplay or import into an account.",
        )}
      </p>
      {rows.map((row) => (
        <article key={row.id}>
          <p>
            {row.teams[row.userTeamId]?.name} · {row.season}
          </p>
          <button
            className="outline"
            onClick={() => {
              try {
                if (!current.current())
                  throw Error("Guest recovery is no longer available.");
                const url = URL.createObjectURL(
                    new Blob([exportSeason(row)], { type: "application/json" }),
                  ),
                  link = document.createElement("a");
                link.href = url;
                link.download = "ADIGUNFIFA2027-season.json";
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 2000);
                setMessage(
                  "Download requested. Browser settings control the folder prompt.",
                );
              } catch {
                setMessage("Guest recovery is no longer available.");
              }
            }}
          >
            {t("Download season file")}
          </button>
        </article>
      ))}
      <p role="status">{t(message)}</p>
    </section>
  );
}
