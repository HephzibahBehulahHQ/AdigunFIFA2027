import { useEffect, useState } from "react";
import { validateHistory, historyMatches, historyScore } from "./history.js";
const competitions = [
  { id: "worldcups", name: "FIFA World Cup" },
  { id: "en.1", name: "English Premier League" },
  { id: "de.1", name: "German Bundesliga" },
  { id: "es.1", name: "Spanish La Liga" },
  { id: "it.1", name: "Italian Serie A" },
  { id: "fr.1", name: "French Ligue 1" },
];
export default function HistoricalMatches() {
  const [competition, setCompetition] = useState("worldcups"),
    [archive, setArchive] = useState<any>(null),
    [error, setError] = useState(""),
    [year, setYear] = useState(""),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(0),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    setError("");
    setArchive(null);
    fetch(`/football/history/${competition}.json`, { signal: abort.signal })
      .then(async (r) => {
        if (!r.ok) throw Error("Historical match archive could not load.");
        return validateHistory(await r.json());
      })
      .then(setArchive)
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => abort.abort();
  }, [retry, competition]);
  if (error)
    return (
      <div role="alert">
        <p>{error}</p>
        <button data-nav onClick={() => setRetry((n) => n + 1)}>
          Retry archive
        </button>
      </div>
    );
  if (!archive) return <p role="status">Loading sourced historical matches…</p>;
  const worldCup = competition === "worldcups";
  const competitionName = competitions.find((c) => c.id === competition)!.name;
  const years = [
      ...new Set<number>(archive.matches.map((m: any) => m.year)),
    ].sort((a, b) => b - a),
    matches = historyMatches(archive, year, search),
    pages = Math.max(1, Math.ceil(matches.length / 20));
  return (
    <section
      className="history-browser"
      aria-label={
        worldCup
          ? "Historical World Cup matches"
          : "Historical domestic league matches"
      }
    >
      <p className="eyebrow">
        {competitionName.toUpperCase()} ARCHIVE · {archive.matches.length} MATCH
        RECORDS
      </p>
      <h2>
        {worldCup ? "Twenty years of World Cups." : "Club football results."}
      </h2>
      <p>
        Published match results from {years[years.length - 1]} through{" "}
        {years[0]}. These records contain no video footage or reconstructed
        historical squads.
      </p>
      <p>
        Latest recorded result:{" "}
        {archive.matches.reduce(
          (latest: string, match: any) =>
            match.date > latest ? match.date : latest,
          "",
        )}
        .
      </p>
      <div className="history-filters">
        <label>
          Competition
          <select
            aria-label="Archive competition"
            value={competition}
            onChange={(e) => {
              setCompetition(e.target.value);
              setYear("");
              setSearch("");
              setPage(0);
            }}
          >
            {competitions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {worldCup ? "World Cup year" : "Match year"}
          <select
            aria-label={worldCup ? "World Cup year" : "Match year"}
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setPage(0);
            }}
          >
            <option value="">{worldCup ? "All editions" : "All years"}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <label>
          Country, club, stadium or round
          <input
            aria-label="Search historical matches"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Argentina, Wembley, Final…"
          />
        </label>
      </div>
      <p role="status">{matches.length} matching records</p>
      <div
        className="history-table"
        tabIndex={0}
        role="region"
        aria-label="Scrollable historical results"
      >
        <table>
          <caption>{competitionName} · sourced results</caption>
          <thead>
            <tr>
              <th>Date</th>
              <th>Round</th>
              <th>Match</th>
              <th>Result</th>
              <th>Stadium</th>
            </tr>
          </thead>
          <tbody>
            {matches.slice(page * 20, page * 20 + 20).map((m: any) => (
              <tr key={m.id}>
                <td>{m.date}</td>
                <td>{m.round}</td>
                <td>
                  {m.home} vs {m.away}
                </td>
                <td>{historyScore(m)}</td>
                <td>{m.venue || "Not supplied by source"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!matches.length && <p>No published records match these filters.</p>}
      <div className="history-pagination">
        <button data-nav disabled={!page} onClick={() => setPage((n) => n - 1)}>
          Previous records
        </button>
        <span>
          Page {page + 1} of {pages}
        </span>
        <button
          data-nav
          disabled={page + 1 >= pages}
          onClick={() => setPage((n) => n + 1)}
        >
          Next records
        </button>
      </div>
      <p className="history-source">
        Source:{" "}
        <a
          href={`${archive.source.url}/tree/${archive.source.commit}`}
          target="_blank"
          rel="noreferrer"
        >
          {archive.source.name}
        </a>{" "}
        · CC0.{" "}
        <a
          href={
            worldCup
              ? "/licenses/worldcup-data.txt"
              : "/licenses/domestic-results.txt"
          }
          target="_blank"
          rel="noreferrer"
        >
          Data licence
        </a>
      </p>
    </section>
  );
}
