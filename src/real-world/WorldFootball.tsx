import { useEffect, useState } from "react";
import { PlayerPortrait } from "./PlayerPortrait";
import {
  chooseMatchSquad,
  validateSelection,
} from "../../server/football-provider.mjs";
import { footballData } from "./football-data.js";
export { footballData } from "./football-data.js";
export default function WorldFootball({
  onLaunch,
  initialQuery = "",
}: {
  onLaunch: (selection: any) => void;
  initialQuery?: string;
}) {
  const [competitions, setCompetitions] = useState<any[]>([]),
    [league, setLeague] = useState("eng.1"),
    [teams, setTeams] = useState<any[]>([]),
    [home, setHome] = useState(""),
    [away, setAway] = useState(""),
    [homeRoster, setHomeRoster] = useState<any>(null),
    [awayRoster, setAwayRoster] = useState<any>(null),
    [query, setQuery] = useState(initialQuery),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(""),
    [stamp, setStamp] = useState(""),
    [formation, setFormation] = useState("4-3-3"),
    [fixtures, setFixtures] = useState<any[]>([]),
    [standings, setStandings] = useState<any>(null),
    [tab, setTab] = useState("teams"),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    footballData("competitions", {}, abort.signal)
      .then((r) => {
        if (abort.signal.aborted) return;
        setCompetitions(r.data);
        if (initialQuery) {
          const match = r.data.find((c: any) =>
            c.name.toLowerCase().includes(initialQuery.toLowerCase()),
          );
          if (match) setLeague(match.id);
        }
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
  }, []);
  useEffect(() => {
    if (tab !== "teams") return;
    const abort = new AbortController();
    setBusy("Loading real teams…");
    setError("");
    setTeams([]);
    setHomeRoster(null);
    setAwayRoster(null);
    setFixtures([]);
    footballData("teams", { league }, abort.signal)
      .then((r) => {
        if (abort.signal.aborted) return;
        setTeams(r.data);
        setStamp(r.retrievedAt);
        setHome((previous) =>
          r.data.some((team: any) => team.id === previous)
            ? previous
            : r.data[0]?.id || "",
        );
        setAway((previous) =>
          r.data.some((team: any) => team.id === previous)
            ? previous
            : r.data[1]?.id || "",
        );
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!abort.signal.aborted) setBusy("");
      });
    return () => abort.abort();
  }, [league, refresh, tab]);
  useEffect(() => {
    if (tab !== "teams" || !home || !away || !teams.length) return;
    const abort = new AbortController();
    setHomeRoster(null);
    setAwayRoster(null);
    setBusy("Loading sourced player squads…");
    setError("");
    Promise.all([
      footballData("roster", { league, team: home }, abort.signal),
      footballData("roster", { league, team: away }, abort.signal),
    ])
      .then(([h, a]) => {
        if (abort.signal.aborted) return;
        setHomeRoster(h.data);
        setAwayRoster(a.data);
        setStamp(h.retrievedAt);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!abort.signal.aborted) setBusy("");
      });
    return () => abort.abort();
  }, [home, away, league, teams, tab]);
  useEffect(() => {
    if (tab === "teams") return;
    const abort = new AbortController();
    setBusy(
      tab === "table"
        ? "Loading published league tables…"
        : "Loading published match results…",
    );
    setError("");
    setFixtures([]);
    setStandings(null);
    footballData(
      tab === "table" ? "standings" : "scoreboard",
      { league },
      abort.signal,
    )
      .then((r) => {
        if (abort.signal.aborted) return;
        if (tab === "table") setStandings(r.data);
        else setFixtures(r.data);
        setStamp(r.retrievedAt);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!abort.signal.aborted) setBusy("");
      });
    return () => abort.abort();
  }, [tab, league, refresh]);
  function start() {
    try {
      const h = teams.find((t) => t.id === home),
        a = teams.find((t) => t.id === away);
      const selection = {
        version: 1,
        competition: competitions.find((c) => c.id === league) || {
          id: league,
          name: league,
        },
        home: { ...h, ...chooseMatchSquad(homeRoster, formation) },
        away: { ...a, ...chooseMatchSquad(awayRoster, formation) },
        formation,
        retrievedAt: stamp,
        source: "ESPN public football data",
        seasons: [homeRoster?.season, awayRoster?.season],
      };
      validateSelection(selection);
      onLaunch(selection);
    } catch (e: any) {
      setError(e.message);
    }
  }
  const active = competitions.find((c) => c.id === league);
  return (
    <section className="world-football">
      <div className="section-heading">
        <div>
          <p className="eyebrow">REAL-WORLD FOOTBALL / SOURCED DATA</p>
          <h1>Clubs. Countries. Competitions.</h1>
        </div>
        <button
          data-nav
          className="outline"
          onClick={() => setRefresh((n) => n + 1)}
        >
          Refresh teams
        </button>
      </div>
      <div className="world-search">
        <label>
          Find a competition
          <input
            aria-label="Find a competition"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Premier League, Nigeria, AFCON, World Cup…"
          />
        </label>
        <label>
          Competition
          <select
            aria-label="Competition"
            value={league}
            onChange={(e) => setLeague(e.target.value)}
          >
            {competitions
              .filter(
                (c) =>
                  c.id === league ||
                  (c.name + " " + (c.region || "") + " " + c.id)
                    .toLowerCase()
                    .includes(query.toLowerCase()),
              )
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
          <div className="world-cycle">
            <button
              data-nav
              aria-label="Previous competition"
              onClick={() => {
                const i = competitions.findIndex((c) => c.id === league);
                if (competitions.length)
                  setLeague(
                    competitions[
                      (i - 1 + competitions.length) % competitions.length
                    ].id,
                  );
              }}
            >
              ←
            </button>
            <button
              data-nav
              aria-label="Next competition"
              onClick={() => {
                const i = competitions.findIndex((c) => c.id === league);
                if (competitions.length)
                  setLeague(competitions[(i + 1) % competitions.length].id);
              }}
            >
              →
            </button>
          </div>
        </label>
      </div>
      <div className="world-source">
        <span>{competitions.length} provider competitions</span>
        <span>
          {teams.length} teams returned for {active?.name || league}
        </span>
        <span>
          ESPN · {stamp ? new Date(stamp).toLocaleString() : "Fetching source"}
        </span>
      </div>
      <div className="filters">
        <button
          data-nav
          className={tab === "teams" ? "active" : ""}
          onClick={() => setTab("teams")}
        >
          Team selection
        </button>
        <button
          data-nav
          className={tab === "scores" ? "active" : ""}
          onClick={() => setTab("scores")}
        >
          Published scores & fixtures
        </button>
        <button
          data-nav
          className={tab === "table" ? "active" : ""}
          onClick={() => setTab("table")}
        >
          Published league tables
        </button>
      </div>
      {busy && <p role="status">{busy}</p>}
      {error && (
        <div role="alert" className="world-error">
          {error}
          <button onClick={() => setRefresh((n) => n + 1)}>Retry</button>
        </div>
      )}
      {tab === "teams" && (
        <>
          <div className="world-team-pickers">
            {[
              ["Home team", home, setHome, homeRoster],
              ["Away team", away, setAway, awayRoster],
            ].map(([label, id, setter, roster]: any) => (
              <article className="settings-card" key={label}>
                <label>
                  {label}
                  <select
                    aria-label={label}
                    value={id}
                    onChange={(e) => setter(e.target.value)}
                  >
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="world-cycle">
                  <button
                    data-nav
                    aria-label={"Previous " + label.toLowerCase()}
                    onClick={() => {
                      const i = teams.findIndex((t) => t.id === id);
                      if (teams.length)
                        setter(teams[(i - 1 + teams.length) % teams.length].id);
                    }}
                  >
                    ←
                  </button>
                  <button
                    data-nav
                    aria-label={"Next " + label.toLowerCase()}
                    onClick={() => {
                      const i = teams.findIndex((t) => t.id === id);
                      if (teams.length)
                        setter(teams[(i + 1) % teams.length].id);
                    }}
                  >
                    →
                  </button>
                </div>
                <div className="world-club-identity">
                  {teams.find((t) => t.id === id)?.crest && (
                    <img
                      src={teams.find((t) => t.id === id).crest}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={(e) => (e.currentTarget.style.display = "none")}
                    />
                  )}
                  <strong>{teams.find((t) => t.id === id)?.name}</strong>
                </div>
                {roster && (
                  <>
                    <p>
                      {roster.season} · {roster.players.length} sourced players
                      {" · "}
                      <a
                        data-nav
                        href="/licenses/player-portraits.md"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Portrait credits
                      </a>
                    </p>
                    <div className="world-roster">
                      {roster.players.map((p: any) => (
                        <div key={p.id}>
                          <b>
                            {p.numberSource ? (
                              <a
                                href={p.numberSource.url}
                                target="_blank"
                                rel="noreferrer"
                                title={`Shirt number from ${p.numberSource.date.slice(0, 10)} match lineup`}
                              >
                                {p.number}
                              </a>
                            ) : (
                              (p.number ?? "—")
                            )}
                          </b>
                          <PlayerPortrait player={p} />
                          <span>
                            {p.name}
                            <small>{p.nationality}</small>
                          </span>
                          <i>{p.position || "Position not supplied"}</i>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
          <div className="world-launch">
            <label>
              Match formation
              <select
                aria-label="Match formation"
                value={formation}
                onChange={(e) => setFormation(e.target.value)}
              >
                <option>4-3-3</option>
                <option>4-4-2</option>
                <option>3-5-2</option>
              </select>
            </label>
            <button
              data-nav
              className="primary"
              disabled={!!busy || !homeRoster || !awayRoster || home === away}
              onClick={start}
            >
              Play selected real teams ↗
            </button>
          </div>
          <p className="muted">
            The starting XI and eligible bench are game selections from the
            retrieved squad, not an official match-day lineup. Player ratings
            are not invented. Linked shirt numbers come from verified recent
            match appearances when the roster omits them. Player likenesses and
            complete kit replicas remain in development.
          </p>
        </>
      )}
      {tab === "table" && standings && (
        <div className="world-standings">
          <p>
            {standings.season} · Published provider standings, separate from
            your game saves.
          </p>
          {standings.groups.map((group: any) => (
            <div
              key={group.id}
              className="world-table-scroll"
              tabIndex={0}
              role="region"
              aria-label={group.name + " standings"}
            >
              <table>
                <caption>{group.name}</caption>
                <thead>
                  <tr>
                    {[
                      "Pos",
                      "Team",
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
                  {group.rows.map((row: any) => (
                    <tr key={row.teamId}>
                      <td>{row.rank ?? "—"}</td>
                      <th scope="row">
                        {row.name}
                        {row.note && <small>{row.note}</small>}
                        {row.deductions > 0 && (
                          <small>{row.deductions} points deducted</small>
                        )}
                      </th>
                      {[
                        "played",
                        "won",
                        "drawn",
                        "lost",
                        "goalsFor",
                        "goalsAgainst",
                        "goalDifference",
                        "points",
                      ].map((key) => (
                        <td key={key}>{row[key] ?? "—"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
      {tab === "scores" && (
        <div className="world-fixtures">
          {!busy && !fixtures.length && (
            <p>
              No published matches were returned for this competition’s current
              scoreboard window.
            </p>
          )}
          {fixtures.map((f) => (
            <article key={f.id}>
              <time>{new Date(f.date).toLocaleString()}</time>
              <strong>{f.name}</strong>
              <span>
                {f.teams.map((t: any) => t.name + " " + t.score).join(" — ")}
              </span>
              <small>
                {f.status} {f.clock}
              </small>
            </article>
          ))}
        </div>
      )}
      <p className="muted">
        Coverage is the data provider’s actual response. Missing competitions or
        squads are reported, never filled with generic clubs or fabricated
        player assignments.
      </p>
    </section>
  );
}
