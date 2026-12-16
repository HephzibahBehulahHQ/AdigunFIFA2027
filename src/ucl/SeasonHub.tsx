import { useEffect, useState } from "react";
import {
  listSeasons,
  loadSeason,
  saveSeason,
  deleteSeason,
  exportSeason,
  importSeason,
} from "./store.js";
import { simulateMatchday, progressSeason, resolveTie } from "./core.js";
import {
  pendingPlayerFixture,
  prepareSeasonMatch,
  simulateOtherKnockoutTies,
} from "./match-bridge.js";
import { footballData } from "../real-world/WorldFootball";
export default function SeasonHub({
  onLaunch,
}: {
  onLaunch: (selection: any) => void;
}) {
  const [seasons, setSeasons] = useState<any[]>([]),
    [active, setActive] = useState<any>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [tab, setTab] = useState("table");
  async function refresh() {
    const saved = await listSeasons();
    setSeasons(saved as any[]);
  }
  useEffect(() => {
    refresh().catch((e) => setError(e.message));
  }, []);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function restore(id: string) {
    await run(async () => {
      setActive(await loadSeason(id));
    });
  }
  async function upload(file?: File) {
    if (!file) return;
    await run(async () => {
      if (file.size > 2000000)
        throw Error("Season file exceeds the 2 MB limit.");
      const season = importSeason(await file.text());
      await saveSeason(season);
      setActive(season);
      await refresh();
    });
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([exportSeason(active)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "ADIGUNFIFA2027-season.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const fixtures =
    active?.phase === "league"
      ? active.fixtures.filter(
          (f: any) => f.matchday === active.currentMatchday,
        )
      : [];
  return (
    <section className="ucl-hub" aria-label="UEFA season hub" aria-busy={busy}>
      <p className="eyebrow">ADIGUNFIFA2027 / COMPETITION SAVES</p>
      <h2>Your European campaign.</h2>
      <p>
        Recover a validated season, inspect its table and bracket, or export
        your progress. Imported game seasons are not verified official
        current-season qualifications, pots or coefficients.
      </p>
      <label className="ucl-import">
        Import season JSON
        <input
          aria-label="Import UEFA season"
          disabled={busy}
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            void upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {!seasons.length && (
        <p role="status">
          No UEFA season saved. Official season setup and native match
          integration are still being built.
        </p>
      )}
      <div className="ucl-save-list">
        {seasons.map((s) => (
          <button
            data-nav
            disabled={busy}
            key={s.id}
            onClick={() => void restore(s.id)}
          >
            {s.season} · {s.teams[s.userTeamId].name} · {s.phase} · revision{" "}
            {s.revision}
          </button>
        ))}
      </div>
      {active && (
        <>
          <h3>
            {active.season} · {active.teams[active.userTeamId].name}
          </h3>
          <p>
            {active.phase === "league"
              ? `League matchday ${active.currentMatchday} / 8`
              : active.phase}{" "}
            · Final venue: {active.venue}
          </p>
          <div className="ucl-actions">
            <button data-nav disabled={busy} onClick={download}>
              Export season
            </button>
            <button
              data-nav
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await deleteSeason(active.id, {
                    expectedRevision: active.revision,
                  });
                  setActive(null);
                  await refresh();
                })
              }
            >
              Delete this season
            </button>
          </div>
          {pendingPlayerFixture(active) && (
            <button
              data-nav
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const current = await loadSeason(active.id);
                  if (!current)
                    throw Error("Season was deleted in another tab.");
                  const selection = await prepareSeasonMatch(
                    current,
                    footballData,
                  );
                  onLaunch(selection);
                })
              }
            >
              {pendingPlayerFixture(active)?.stage === "extra-time"
                ? "Play extra time"
                : "Play your next fixture"}
            </button>
          )}
          {active.phase !== "league" && active.phase !== "complete" && (
            <div className="ucl-actions">
              <button
                data-nav
                disabled={
                  busy ||
                  !active.rounds[active.phase].some(
                    (tie: any) =>
                      ![tie.homeId, tie.awayId].includes(active.userTeamId) &&
                      !resolveTie(tie).complete,
                  )
                }
                onClick={() =>
                  void run(async () => {
                    const next = simulateOtherKnockoutTies(active);
                    await saveSeason(next, {
                      expectedRevision: active.revision,
                    });
                    setActive(next);
                    await refresh();
                  })
                }
              >
                Simulate other knockout ties
              </button>
              <button
                data-nav
                disabled={
                  busy ||
                  !active.rounds[active.phase].length ||
                  active.rounds[active.phase].some(
                    (tie: any) => !resolveTie(tie).complete,
                  )
                }
                onClick={() =>
                  void run(async () => {
                    const next = progressSeason(active);
                    await saveSeason(next, {
                      expectedRevision: active.revision,
                    });
                    setActive(next);
                    await refresh();
                  })
                }
              >
                Advance completed round
              </button>
              {!pendingPlayerFixture(active) &&
                active.rounds[active.phase].some(
                  (tie: any) =>
                    [tie.homeId, tie.awayId].includes(active.userTeamId) &&
                    resolveTie(tie).needs,
                ) && (
                  <p role="status">
                    Your aggregate is still tied after extra time. Playable
                    shootouts are still being integrated; no winner has been
                    invented.
                  </p>
                )}
            </div>
          )}
          <div role="tablist" aria-label="Season views">
            {["table", "fixtures", "bracket"].map((v) => (
              <button
                data-nav
                role="tab"
                key={v}
                aria-selected={tab === v}
                onClick={() => setTab(v)}
              >
                {v}
              </button>
            ))}
          </div>
          {tab === "table" && (
            <div className="ucl-table-scroll">
              <table>
                <caption>
                  Saved game league phase · simulated results are game results
                </caption>
                <thead>
                  <tr>
                    {[
                      "#",
                      "Club",
                      "P",
                      "W",
                      "D",
                      "L",
                      "GF",
                      "GA",
                      "GD",
                      "Pts",
                    ].map((h) => (
                      <th key={h} scope="col">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {active.table.map((r: any) => (
                    <tr
                      key={r.teamId}
                      className={
                        r.teamId === active.userTeamId ? "ucl-user" : ""
                      }
                    >
                      <td>{r.position}</td>
                      <th scope="row">{active.teams[r.teamId].name}</th>
                      {[
                        "played",
                        "won",
                        "drawn",
                        "lost",
                        "gf",
                        "ga",
                        "gd",
                        "points",
                      ].map((k) => (
                        <td key={k}>{r[k]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {tab === "fixtures" && (
            <>
              <p>
                Simulating other games leaves your own match open. Results are
                game simulations, never real-world live scores.
              </p>
              {active.phase === "league" && (
                <button
                  data-nav
                  disabled={
                    busy ||
                    !fixtures.some(
                      (f: any) =>
                        !f.played &&
                        f.homeId !== active.userTeamId &&
                        f.awayId !== active.userTeamId,
                    )
                  }
                  onClick={() =>
                    void run(async () => {
                      const next = simulateMatchday(active);
                      await saveSeason(next, {
                        expectedRevision: active.revision,
                      });
                      setActive(next);
                      await refresh();
                    })
                  }
                >
                  Simulate other fixtures
                </button>
              )}
              <ul>
                {fixtures.map((f: any) => (
                  <li key={f.id}>
                    {active.teams[f.homeId].name} —{" "}
                    {active.teams[f.awayId].name}:{" "}
                    {f.played
                      ? `${f.homeGoals}–${f.awayGoals} (${f.source})`
                      : "Not played"}
                  </li>
                ))}
              </ul>
            </>
          )}
          {tab === "bracket" && (
            <div>
              {Object.entries(active.rounds).map(([round, ties]: any) => (
                <section key={round}>
                  <h4>{round}</h4>
                  {!ties.length ? (
                    <p>Not drawn yet</p>
                  ) : (
                    ties.map((tie: any) => (
                      <p key={tie.id}>
                        {active.teams[tie.homeId].name} —{" "}
                        {active.teams[tie.awayId].name}
                        {resolveTie(tie).winnerId
                          ? ` · Winner: ${active.teams[resolveTie(tie).winnerId!].name}`
                          : " · Unresolved"}
                      </p>
                    ))
                  )}
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
