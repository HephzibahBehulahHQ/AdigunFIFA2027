import { chooseMatchSquad } from "../../server/football-provider.mjs";
import { readFileSync } from "node:fs";
import { Match, BALL_RADIUS } from "../../football/src/match.js";
const source = JSON.parse(
  readFileSync(new URL("../fixtures/real-match.json", import.meta.url), "utf8"),
);
export function penaltyScenario({
  half = 1,
  userTeam = 0,
  time = 3,
  duration = 60,
} = {}) {
  const selection = structuredClone(source);
  selection.controlledTeam = userTeam;
  selection.away.bench = chooseMatchSquad(
    JSON.parse(
      readFileSync(new URL("../fixtures/chelsea-roster.json", import.meta.url)),
    ).data,
  ).bench;
  const m = new Match({ selection, duration });
  m.setHalf(half);
  m.reset(0);
  m.phase = "playing";
  m.time = time;
  for (const p of m.players) {
    p.x = p.team ? -20 : -30;
    p.z = ((p.id % 11) - 5) * 5;
    p.vx = p.vz = 0;
  }
  const dir = m.attackDirection(0),
    victim = m.players[9],
    defender = m.players[12];
  victim.x = dir * 45;
  victim.z = 0;
  victim.angle = (dir * Math.PI) / 2;
  defender.x = dir * 43.8;
  defender.z = 0;
  defender.angle = victim.angle;
  m.controlled = userTeam === 0 ? victim.id : defender.id;
  Object.assign(m.ball, {
    x: victim.x + dir * 0.85,
    z: 0,
    y: BALL_RADIUS,
    owner: victim.id,
    cooldown: 0,
    last: 0,
    vx: 0,
    vz: 0,
    vy: 0,
  });
  return m;
}
