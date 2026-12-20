import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createSeason,
  simulateMatchday,
  resolveTie,
  recordKnockoutLeg,
  progressSeason,
} from "../src/ucl/core.js";
import {
  pendingPlayerFixture,
  prepareSeasonMatch,
  applySeasonMatch,
  simulateOtherKnockoutTies,
} from "../src/ucl/match-bridge.js";
const read = (name) =>
  JSON.parse(
    readFileSync(new URL("./fixtures/" + name, import.meta.url), "utf8"),
  );
function season() {
  return createSeason(
    Array.from({ length: 36 }, (_, i) => ({
      id: String(i + 1),
      name: `Bridge test club ${i + 1}`,
      country: `Test association ${i % 9}`,
      pot: Math.floor(i / 9) + 1,
    })),
    { userTeamId: "1", season: "Test season", venue: "Test venue" },
  );
}
function ticket(s) {
  const f = pendingPlayerFixture(s);
  return {
    seasonId: s.id,
    revision: s.revision,
    fixtureId: f.id,
    homeId: f.homeId,
    awayId: f.awayId,
  };
}
test("native full-time scores update the open player fixture with gameplay provenance", () => {
  const s = season(),
    t = ticket(s),
    n = applySeasonMatch(s, t, { home: 2, away: 1 });
  assert.equal(n.fixtures.find((f) => f.id === t.fixtureId).source, "gameplay");
  assert.equal(n.table.find((r) => r.teamId === t.homeId).points, 3);
  assert.equal(s.fixtures.find((f) => f.id === t.fixtureId).played, false);
});
test("duplicate, changed-club and stale full-time results cannot overwrite UEFA progress", () => {
  const s = season(),
    t = ticket(s),
    n = applySeasonMatch(s, t, { home: 0, away: 1 });
  assert.throws(
    () => applySeasonMatch(n, t, { home: 7, away: 0 }),
    /changed|completed/,
  );
  assert.throws(
    () =>
      applySeasonMatch(s, { ...t, awayId: "unknown" }, { home: 1, away: 0 }),
    /changed/,
  );
  assert.throws(
    () => applySeasonMatch(simulateMatchday(s), t, { home: 1, away: 0 }),
    /changed/,
  );
});
test("invalid native scores are rejected rather than recorded", () => {
  const s = season();
  assert.throws(
    () => applySeasonMatch(s, ticket(s), { home: -1, away: 0 }),
    /Invalid game result/,
  );
});
test("playing the selected club after simulating other fixtures advances one matchday", () => {
  const s = simulateMatchday(season());
  const n = applySeasonMatch(s, ticket(s), { home: 2, away: 2 });
  assert.equal(n.currentMatchday, 2);
  assert.equal(n.fixtures.filter((f) => f.played).length, 18);
});
test("launch refuses unverifiable club identities instead of creating replacement teams", async () => {
  await assert.rejects(
    prepareSeasonMatch(season(), async () => ({ data: [] })),
    /could not be verified/,
  );
});
test("launch builds sourced lineups and preserves exact saved fixture identity", async () => {
  const s = season(),
    f = pendingPlayerFixture(s),
    selection = read("real-match.json");
  const sourceTeams = [
    { ...selection.home, id: f.homeId },
    { ...selection.away, id: f.awayId },
  ];
  const data = async (action, params) =>
    action === "teams"
      ? {
          data: sourceTeams,
          retrievedAt: selection.retrievedAt,
          source: selection.source,
        }
      : {
          data: {
            ...read(
              params.team === f.homeId
                ? "arsenal-roster.json"
                : "chelsea-roster.json",
            ).data,
            teamId: params.team,
            league: "uefa.champions",
          },
        };
  const launch = await prepareSeasonMatch(s, data);
  assert.deepEqual(launch.ucl, ticket(s));
  assert.equal(launch.home.lineup.length, 11);
  assert.equal(launch.away.lineup.length, 11);
  assert.equal(launch.competition.id, "uefa.champions");
});
test("launch rejects a roster returned for a different competition", async () => {
  const s = season(),
    f = pendingPlayerFixture(s);
  const data = async (action) =>
    action === "teams"
      ? { data: [{ id: f.homeId }, { id: f.awayId }] }
      : { data: { teamId: f.homeId, league: "eng.1" } };
  await assert.rejects(prepareSeasonMatch(s, data), /roster does not match/);
});

function playoffs() {
  let s = season();
  for (let i = 0; i < 8; i++) s = simulateMatchday(s, { includeUser: true });
  s.userTeamId = s.rounds.playoff[0].homeId;
  return s;
}
test("knockout fixture bridge plays the two legs in opposite home/away order", () => {
  const s = playoffs(),
    first = pendingPlayerFixture(s);
  const t = {
    ...ticket(s),
    round: first.round,
    tieId: first.tieId,
    legIndex: first.legIndex,
  };
  const n = applySeasonMatch(s, t, { home: 3, away: 0 });
  const second = pendingPlayerFixture(n);
  assert.equal(second.homeId, first.awayId);
  assert.equal(second.awayId, first.homeId);
  assert.equal(second.legIndex, 1);
  const next = applySeasonMatch(
    n,
    {
      ...ticket(n),
      round: second.round,
      tieId: second.tieId,
      legIndex: second.legIndex,
    },
    { home: 1, away: 0 },
  );
  assert.equal(pendingPlayerFixture(next), null);
  assert.equal(resolveTie(next.rounds.playoff[0]).winnerId, first.homeId);
});
test("other knockout simulations never simulate or overwrite the selected club's tie", () => {
  const s = playoffs(),
    own = s.rounds.playoff[0],
    n = simulateOtherKnockoutTies(s);
  assert.deepEqual(n.rounds.playoff[0], own);
  assert.equal(
    n.rounds.playoff.filter((t) => resolveTie(t).complete).length,
    7,
  );
  assert.equal(pendingPlayerFixture(n).legIndex, 0);
  assert.throws(() => progressSeason(n), /Resolve every leg/);
});
test("tied player aggregate stays unresolved until actual extra time/shootout exists", () => {
  let s = playoffs();
  for (let i = 0; i < 2; i++) {
    const f = pendingPlayerFixture(s);
    s = applySeasonMatch(
      s,
      { ...ticket(s), round: f.round, tieId: f.tieId, legIndex: f.legIndex },
      { home: 0, away: 0 },
    );
  }
  assert.equal(pendingPlayerFixture(s).stage, "extra-time");
  assert.equal(resolveTie(s.rounds.playoff[0]).needs, "extra-time");
  assert.equal(s.rounds.playoff[0].winnerId, null);
});
test("second legs and corrupt leg orientation are rejected before recording or recovery", () => {
  const s = playoffs(),
    own = s.rounds.playoff[0];
  assert.throws(
    () =>
      recordKnockoutLeg(s, own.id, 1, {
        homeGoals: 1,
        awayGoals: 0,
        source: "gameplay",
      }),
    /Invalid/,
  );
  const bad = structuredClone(own);
  bad.legs[1].awayId = "unknown";
  assert.throws(() => resolveTie(bad), /participants/);
});
test("away-club control switches only within the selected squad and shoots toward its attacking goal", async () => {
  const { Match } = await import("../football/src/match.js");
  const selection = { ...read("real-match.json"), controlledTeam: 1 };
  const m = new Match({ selection });
  assert.equal(m.userTeam, 1);
  assert.ok(m.controlled >= 11);
  m.action("switch");
  assert.ok(m.controlled >= 11);
  m.ball.owner = m.controlled;
  m.ball.x = m.players[m.controlled].x;
  m.action("shoot");
  assert.ok(m.ball.vx < 0);
  assert.equal(m.ball.last, 1);
});
test("away-club continuation preserves controlled player identity and rejects home-team substitution", async () => {
  const { Match } = await import("../football/src/match.js");
  const { captureMatch, restoreMatch, validateMatchSave } =
    await import("../football/src/saves.js");
  const selection = { ...read("real-match.json"), controlledTeam: 1 },
    m = new Match({ selection });
  m.controlled = 21;
  const data = captureMatch(m);
  assert.equal(restoreMatch(new Match({ selection }), data).controlled, 21);
  data.controlled = 9;
  assert.throws(() => validateMatchSave(data), /control state/);
});
test("home opponents still attack and shoot when the user controls the away club", async () => {
  const { Match } = await import("../football/src/match.js");
  const m = new Match({
    selection: { ...read("real-match.json"), controlledTeam: 1 },
  });
  const home = m.players.find((p) => p.team === 0 && !p.gk);
  home.x = 30;
  home.z = 0;
  m.ball.owner = home.id;
  m.ball.x = 30;
  m.ball.z = 0;
  m.tick(0.01, {});
  assert.equal(m.ball.last, 0);
  assert.ok(m.ball.vx > 0);
});

function extraTimeState() {
  let s = playoffs();
  for (let i = 0; i < 2; i++) {
    const f = pendingPlayerFixture(s);
    s = applySeasonMatch(
      s,
      { ...ticket(s), round: f.round, tieId: f.tieId, legIndex: f.legIndex },
      { home: 0, away: 0 },
    );
  }
  return s;
}
function extraTicket(s) {
  const f = pendingPlayerFixture(s);
  return {
    ...ticket(s),
    round: f.round,
    tieId: f.tieId,
    legIndex: f.legIndex,
    stage: f.stage,
  };
}
test("extra time is a separate playable fixture in the final leg's venue order", () => {
  const s = extraTimeState(),
    f = pendingPlayerFixture(s),
    tie = s.rounds.playoff[0];
  assert.equal(f.stage, "extra-time");
  assert.equal(f.homeId, tie.awayId);
  assert.equal(f.awayId, tie.homeId);
  const n = applySeasonMatch(s, extraTicket(s), { home: 0, away: 1 });
  assert.deepEqual(n.rounds.playoff[0].extraTime, {
    home: 1,
    away: 0,
    source: "gameplay",
  });
  assert.equal(resolveTie(n.rounds.playoff[0]).winnerId, tie.homeId);
  assert.equal(pendingPlayerFixture(n), null);
});
test("extra-time draws require penalties and do not invent a winner", () => {
  const s = extraTimeState(),
    n = applySeasonMatch(s, extraTicket(s), { home: 1, away: 1 });
  assert.equal(resolveTie(n.rounds.playoff[0]).needs, "penalties");
  assert.equal(n.rounds.playoff[0].winnerId, null);
  assert.equal(pendingPlayerFixture(n).stage, "penalties");
});
test("extra-time stage and revision cannot be forged or replayed", () => {
  const s = extraTimeState(),
    t = extraTicket(s);
  assert.throws(
    () => applySeasonMatch(s, { ...t, stage: undefined }, { home: 1, away: 0 }),
    /changed/,
  );
  const next = applySeasonMatch(s, t, { home: 2, away: 0 });
  assert.throws(
    () => applySeasonMatch(next, t, { home: 0, away: 9 }),
    /changed/,
  );
});
test("native period settings and clock show 90 to 120 minutes for extra time", async () => {
  const { periodSettings, periodClock } =
    await import("../football/src/period.js");
  const s = { ucl: { stage: "extra-time" } };
  assert.equal(periodSettings(s).duration, 60);
  assert.equal(periodClock(0, s), "90:00");
  assert.equal(periodClock(30, s), "105:00");
  assert.equal(periodClock(60, s), "120:00");
  assert.equal(periodClock(1000, s), "120:00");
  assert.equal(periodClock(-10, s), "90:00");
  assert.equal(periodClock(180, null), "90:00");
});
test("completed actual shootout kicks map back to original aggregate club order", () => {
  const et = extraTimeState(),
    s = applySeasonMatch(et, extraTicket(et), { home: 0, away: 0 }),
    t = extraTicket(s);
  const attempts = Array.from({ length: 6 }, (_, i) => ({
    team: i % 2,
    goal: i % 2 === 0,
  }));
  const n = applySeasonMatch(s, t, { home: 3, away: 0, attempts });
  assert.equal(n.rounds.playoff[0].penalties.home, 0);
  assert.equal(n.rounds.playoff[0].penalties.away, 3);
  assert.equal(
    resolveTie(n.rounds.playoff[0]).winnerId,
    s.rounds.playoff[0].awayId,
  );
  assert.throws(
    () => applySeasonMatch(n, t, { home: 3, away: 0, attempts }),
    /changed/,
  );
});
test("incomplete and forged shootout totals cannot decide a UEFA winner", () => {
  const et = extraTimeState(),
    s = applySeasonMatch(et, extraTicket(et), { home: 0, away: 0 }),
    t = extraTicket(s);
  assert.throws(
    () =>
      applySeasonMatch(s, t, {
        home: 1,
        away: 0,
        attempts: [{ team: 0, goal: true }],
      }),
    /completed kicks/,
  );
  const attempts = Array.from({ length: 6 }, (_, i) => ({
    team: i % 2,
    goal: i % 2 === 0,
  }));
  assert.throws(
    () => applySeasonMatch(s, t, { home: 9, away: 0, attempts }),
    /disagrees/,
  );
});

import { unavailable, eligibleRoster } from "../src/ucl/suspensions.js";
import { importSeason, exportSeason } from "../src/ucl/store.js";
test("a dismissal excludes the athlete for exactly one club fixture across export and reload", () => {
  const s = simulateMatchday(season());
  const roster = read("arsenal-roster.json").data;
  const player = roster.players.find((p) => p.role === "DEF");
  const ban = {
    teamId: s.userTeamId,
    playerId: player.id,
    name: player.name,
    reason: "straight-red",
  };
  const n = importSeason(
    exportSeason(
      applySeasonMatch(s, ticket(s), { home: 1, away: 1, dismissals: [ban] }),
    ),
  );
  const absent = unavailable(n, pendingPlayerFixture(n));
  assert.deepEqual(absent, [ban]);
  assert.ok(
    !eligibleRoster({ ...roster, teamId: s.userTeamId }, absent).players.some(
      (p) => p.id === player.id,
    ),
  );
  const other = simulateMatchday(n);
  assert.deepEqual(unavailable(other, pendingPlayerFixture(other)), [ban]);
  const served = applySeasonMatch(other, ticket(other), { home: 2, away: 0 });
  assert.deepEqual(unavailable(served, pendingPlayerFixture(served)), []);
  assert.throws(() =>
    applySeasonMatch(s, ticket(s), {
      home: 0,
      away: 0,
      dismissals: [ban, ban],
    }),
  );
});

import { cautionReport } from "../src/ucl/suspensions.js";
test("third and fifth cautions each cost one fixture, excluding second yellows", () => {
  let s = season();
  const player = read("arsenal-roster.json").data.players[1];
  const card = {
    teamId: s.userTeamId,
    name: player.name,
    playerId: player.id,
    reason: "yellow",
  };
  const booking = {
    id: 1,
    name: player.name,
    externalId: player.id,
    second: false,
  };
  assert.deepEqual(
    cautionReport({
      teams: [{ id: s.userTeamId }],
      cards: [booking, { ...booking, second: true }],
    }),
    [],
  );
  for (let day = 1; day <= 8; day++) {
    const banned = unavailable(s, pendingPlayerFixture(s));
    assert.deepEqual(
      banned.map((p) => p.count),
      day === 4 ? [3] : day === 7 ? [5] : [],
    );
    s = simulateMatchday(s);
    s = applySeasonMatch(s, ticket(s), {
      home: 1,
      away: 1,
      cautions: banned.length ? [] : [card],
    });
    s = importSeason(exportSeason(s));
  }
});
test("a repeat booking in extra time excludes the player from penalties", () => {
  const s = extraTimeState(),
    f = pendingPlayerFixture(s);
  const card = {
    teamId: f.homeId,
    playerId: "123",
    name: "Test",
    reason: "yellow",
  };
  s.rounds.playoff[0].legs[f.legIndex].cautions = [card];
  const n = applySeasonMatch(s, extraTicket(s), {
    home: 0,
    away: 0,
    cautions: [card],
  });
  assert.deepEqual(n.rounds.playoff[0].legs[f.legIndex].cautions, []);
  assert.deepEqual(unavailable(n, pendingPlayerFixture(n)), [
    { ...card, reason: "second-yellow" },
  ]);
});
test("quarter-final ban carries into the semi-final but the count resets", () => {
  const card = { teamId: "1", playerId: "42", name: "Test", reason: "yellow" };
  const game = { homeId: "1", awayId: "2", homeGoals: 0, cautions: [card] };
  const state = {
    fixtures: [],
    rounds: {
      playoff: [],
      r16: [{ legs: [game] }],
      qf: [{ legs: [game, game] }],
      sf: [],
      final: [],
    },
  };
  assert.equal(unavailable(state, game)[0].count, 3);
  state.rounds.sf.push({ legs: [{ ...game, cautions: [] }, game] });
  assert.deepEqual(unavailable(state, game), []);
  state.rounds.r16 = [];
  state.rounds.qf[0].legs = [game];
  state.rounds.sf[0].legs = [game, game];
  assert.deepEqual(unavailable(state, game), []);
});
