import { keeperSlot } from "./keeper-role.js";
import { validateSelection } from "../../server/football-provider.mjs";
export function substitutionState(
  selection,
  history = [],
  { time = 604800, duration = 180, half = 2, cards = [] } = {},
) {
  validateSelection(selection);
  if (!Array.isArray(history) || history.length > 10)
    throw Error("Invalid substitution history");
  if (
    history.length &&
    ["extra-time", "penalties"].includes(selection.ucl?.stage)
  )
    throw Error(
      "Regulation lineup continuity is required before changes in this period",
    );
  const teams = [selection.home, selection.away];
  const lineups = teams.map((t) => t.lineup.map((p) => ({ ...p })));
  const used = [new Set(), new Set()],
    windows = [new Set(), new Set()],
    counts = [0, 0];
  let previousTime = -1,
    previousHalf = 1;
  for (const event of history) {
    if (
      !event ||
      ![0, 1].includes(event.team) ||
      ![1, 2].includes(event.half) ||
      event.half < previousHalf ||
      typeof event.time !== "number" ||
      !Number.isFinite(event.time) ||
      event.time < 0 ||
      event.half > half ||
      (event.half === 2 && event.time < duration / 2) ||
      event.time < previousTime ||
      event.time > time ||
      !["goal", "restart", "halftime"].includes(event.phase) ||
      !Array.isArray(event.changes) ||
      !event.changes.length ||
      event.changes.length > 5
    )
      throw Error("Invalid substitution event");
    if (
      event.phase === "halftime" &&
      (event.half !== 1 || event.time !== duration / 2)
    )
      throw Error("Invalid substitution interval");
    previousTime = event.time;
    previousHalf = event.half;
    const team = event.team,
      changed = new Set();
    if (event.phase !== "halftime")
      windows[team].add(`${event.half}:${event.phase}:${event.time}`);
    if (windows[team].size > 3 || counts[team] + event.changes.length > 5)
      throw Error("Substitution allowance exceeded");
    const dismissed = new Set(
      cards
        .filter((c) => c.time <= event.time && (c.second || c.reason))
        .map((c) => c.id),
    );
    const keeper = keeperSlot(teams[team].lineup, team, dismissed);
    for (const change of event.changes) {
      if (
        !Number.isInteger(change.slot) ||
        change.slot < 0 ||
        change.slot > 10 ||
        changed.has(change.slot)
      )
        throw Error("Invalid substitution slot");
      changed.add(change.slot);
      const outgoing = lineups[team][change.slot];
      const incoming = teams[team].bench?.find((p) => p.id === change.inId);
      if (
        !incoming ||
        outgoing.id !== change.outId ||
        used[team].has(incoming.id) ||
        (keeper === team * 11 + change.slot) !== (incoming.role === "GK")
      )
        throw Error("Choose an unused sourced substitute for this position");
      lineups[team][change.slot] = { ...incoming, role: outgoing.role };
      used[team].add(incoming.id);
      counts[team]++;
    }
  }
  return {
    lineups,
    counts,
    windows: windows.map((w) => w.size),
    available: teams.map((t, i) =>
      (t.bench || []).filter((p) => !used[i].has(p.id)),
    ),
  };
}
export function applySubstitutions(match, changes, team = match.userTeam) {
  if (!match.selection || ![0, 1].includes(team))
    throw Error("A sourced team is required");
  if (!["goal", "restart", "halftime"].includes(match.phase) || match.shootout)
    throw Error("Substitutions require a stoppage or halftime");
  if (changes.some((c) => match.players[team * 11 + c.slot]?.sentOff))
    throw Error("Dismissed players cannot be replaced");
  if (
    changes.some((c) => {
      const p = match.players[team * 11 + c.slot];
      return (
        p?.gk &&
        p.role !== "GK" &&
        !match.teams[team].bench?.some(
          (b) => b.id === c.inId && b.role === "GK",
        )
      );
    })
  )
    throw Error("Emergency goalkeeper requires a reserve goalkeeper");
  const history = [
    ...(match.substitutions || []),
    {
      team,
      time: match.time,
      half: match.half,
      phase: match.phase,
      changes: structuredClone(changes),
    },
  ];
  const state = substitutionState(match.selection, history, {
    cards: match.cards,
    time: match.time,
    duration: match.duration,
    half: match.half,
  });
  for (const change of changes) {
    const player = match.players[team * 11 + change.slot],
      source = state.lineups[team][change.slot];
    Object.assign(player, {
      externalId: source.id,
      name: source.name,
      number: source.number,
      stamina: 1,
      slide: 0,
    });
  }
  match.substitutions = history;
  return state;
}
export function restoreSubstitutions(match, history = []) {
  const state = substitutionState(match.selection, history, {
    cards: match.cards,
    time: match.time,
    duration: match.duration,
    half: match.half,
  });
  for (const team of [0, 1])
    for (let slot = 0; slot < 11; slot++) {
      const source = state.lineups[team][slot];
      Object.assign(match.players[team * 11 + slot], {
        externalId: source.id,
        name: source.name,
        number: source.number,
      });
    }
  match.substitutions = structuredClone(history);
}
