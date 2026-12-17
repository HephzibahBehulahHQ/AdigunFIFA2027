const pair = (v) =>
  Array.isArray(v) &&
  v.length === 2 &&
  v.every((n) => Number.isInteger(n) && n >= 0 && n < 100);
export function validateHistory(value) {
  if (
    value?.version !== 1 ||
    value.source?.license !== "CC0-1.0" ||
    !/^[a-f0-9]{40}$/.test(value.source?.commit || "") ||
    !Array.isArray(value.matches) ||
    !value.matches.length ||
    value.matches.length > 10000
  )
    throw Error("Historical match archive is invalid");
  const ids = new Set();
  for (const m of value.matches) {
    if (
      !m.id ||
      ids.has(m.id) ||
      !Number.isInteger(m.year) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(m.date) ||
      !Number.isFinite(Date.parse(m.date)) ||
      new Date(m.date).toISOString().slice(0, 10) !== m.date ||
      !m.date.startsWith(String(m.year)) ||
      !m.home ||
      !m.away ||
      m.home === m.away ||
      !pair(m.score?.fullTime) ||
      (m.score.extraTime !== null && !pair(m.score.extraTime)) ||
      (m.score.penalties !== null && !pair(m.score.penalties))
    )
      throw Error("Historical match record is invalid");
    ids.add(m.id);
  }
  return value;
}
const folded = (text) =>
  String(text)
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
export function historyMatches(archive, year, search = "") {
  const query = folded(search.trim());
  return archive.matches.filter(
    (m) =>
      (!year || m.year === Number(year)) &&
      folded(
        `${m.home} ${m.away} ${m.venue || ""} ${m.round} ${m.season || ""}`,
      ).includes(query),
  );
}
export function historyScore(match) {
  const score = match.score.extraTime || match.score.fullTime;
  return `${score[0]} – ${score[1]}${match.score.extraTime ? " after extra time" : ""}${match.score.penalties ? ` · penalties ${match.score.penalties[0]} – ${match.score.penalties[1]}` : ""}`;
}
