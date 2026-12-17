import { Match, clamp, BALL_RADIUS } from "./match.js";
import { shootoutResult } from "./shootout-rules.js";
const randomFor = (attempt, index) => {
  let n = Math.imul(attempt + 1, 1664525) + Math.imul(index + 1, 1013904223);
  n = Math.imul(n ^ (n >>> 16), 2246822507);
  n = Math.imul(n ^ (n >>> 13), 3266489909);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export class PenaltyMatch extends Match {
  constructor(options = {}) {
    super({ ...options, duration: 10000, training: false });
    this.shootout = {
      attempts: [],
      turn: 0,
      status: "aim",
      elapsed: 0,
      aimZ: 0,
      aimHeight: 1,
      keeperTarget: 0,
      taker: 0,
      keeper: 11,
    };
    this.setupKick();
  }
  setupKick() {
    const s = this.shootout;
    s.turn = s.attempts.length % 2;
    s.status = "aim";
    s.elapsed = 0;
    s.aimZ = 0;
    s.aimHeight = 1;
    s.keeperTarget = 0;
    const team = s.turn,
      turnIndex = Math.floor(s.attempts.length / 2);
    const takers = [
      ...this.players.filter((p) => p.team === team && !p.gk),
      ...this.players.filter((p) => p.team === team && p.gk),
    ];
    s.taker = takers[turnIndex % takers.length].id;
    s.keeper = this.players.find((p) => p.team !== team && p.gk).id;
    for (const p of this.players) {
      p.x = 25 - p.team * 3;
      p.z = ((p.id % 11) - 5) * 2;
      p.angle = Math.PI / 2;
    }
    Object.assign(this.players[s.taker], { x: 40.4, z: 0, angle: Math.PI / 2 });
    Object.assign(this.players[s.keeper], {
      x: 51.5,
      z: 0,
      angle: -Math.PI / 2,
    });
    this.controlled = team === this.userTeam ? s.taker : s.keeper;
    Object.assign(this.ball, {
      x: 41.5,
      z: 0,
      y: BALL_RADIUS,
      vx: 0,
      vz: 0,
      vy: 0,
      owner: s.taker,
      last: team,
      cooldown: 0,
    });
  }
  action(kind, power = 0.6) {
    const s = this.shootout;
    if (
      this.phase === "finished" ||
      s.status !== "aim" ||
      s.turn !== this.userTeam
    )
      return;
    const targets = { "aim-left": -2.8, "aim-centre": 0, "aim-right": 2.8 };
    if (kind in targets) s.aimZ = targets[kind];
    else if (kind === "aim-high") s.aimHeight = 2.2;
    else if (kind === "aim-low") s.aimHeight = 0.5;
    else if (kind === "shoot") this.strike(power);
  }
  strike(power) {
    const s = this.shootout;
    if (s.turn === this.userTeam)
      s.keeperTarget = (randomFor(s.attempts.length, 0) * 2 - 1) * 3.4;
    const speed = 22 + clamp(power, 0, 1) * 16,
      t = 11 / speed;
    Object.assign(this.ball, {
      owner: null,
      vx: speed,
      vz: s.aimZ / t,
      vy: (s.aimHeight - BALL_RADIUS + 4.905 * t * t) / t,
      last: s.turn,
    });
    s.status = "flight";
    s.elapsed = 0;
    this.stats.shots++;
    this.events.push({ type: "kick" });
  }
  finishKick(outcome) {
    const s = this.shootout;
    s.attempts.push({
      team: s.turn,
      goal: outcome === "goal",
      outcome,
      takerId: this.players[s.taker].externalId,
    });
    this.score = shootoutResult(s.attempts).score;
    this.ball.vx = this.ball.vy = this.ball.vz = 0;
    s.status = "result";
    s.elapsed = 0;
    this.events.push({ type: "penalty", label: outcome.toUpperCase() });
    if (shootoutResult(s.attempts).winner !== null) {
      this.phase = "finished";
      this.replay = [...this.frames];
      this.events.push({ type: "fulltime", score: [...this.score] });
    }
  }
  tick(dt, input = {}) {
    this.events = [];
    if (this.phase === "finished") return;
    dt = clamp(dt, 0, 0.05);
    this.time += dt;
    const s = this.shootout,
      b = this.ball,
      keeper = this.players[s.keeper];
    s.elapsed += dt;
    if (s.status === "result") {
      if (s.elapsed >= 1.2) this.setupKick();
    } else {
      if (s.turn !== this.userTeam)
        keeper.z = clamp(keeper.z + (input.x || 0) * 7 * dt, -3.5, 3.5);
      if (s.status === "aim") {
        if (s.turn === this.userTeam) {
          s.aimZ = clamp(s.aimZ + (input.x || 0) * 3 * dt, -4.4, 4.4);
          s.aimHeight = clamp(s.aimHeight - (input.z || 0) * 2 * dt, 0.2, 3.4);
        } else if (s.elapsed >= 1.8) {
          s.aimZ = (randomFor(s.attempts.length, 1) * 2 - 1) * 4.1;
          s.aimHeight = 0.3 + randomFor(s.attempts.length, 2) * 2.2;
          this.strike(0.45 + randomFor(s.attempts.length, 3) * 0.5);
        }
      } else if (s.status === "flight") {
        if (s.turn === this.userTeam)
          keeper.z += clamp(s.keeperTarget - keeper.z, -7 * dt, 7 * dt);
        const before = { x: b.x, y: b.y, z: b.z };
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        b.y += b.vy * dt - 4.905 * dt * dt;
        b.vy -= 9.81 * dt;
        if (before.x < 51.5 && b.x >= 51.5) {
          const ratio = (51.5 - before.x) / (b.x - before.x),
            z = before.z + (b.z - before.z) * ratio,
            y = before.y + (b.y - before.y) * ratio;
          if (Math.abs(z - keeper.z) < 0.85 && y >= 0 && y < 2.1) {
            this.finishKick("saved");
            return;
          }
        }
        if (b.x >= 52.5) {
          const ratio = (52.5 - before.x) / (b.x - before.x),
            z = before.z + (b.z - before.z) * ratio,
            y = before.y + (b.y - before.y) * ratio;
          this.finishKick(
            Math.abs(z) > 3.66 ? "wide" : y > 2.44 || y < 0 ? "over" : "goal",
          );
        }
      }
    }
    this.frames.push({
      time: this.time,
      ball: { x: b.x, y: b.y, z: b.z },
      players: this.players.map((p) => ({ x: p.x, z: p.z, angle: p.angle })),
    });
    if (this.frames.length > 360) this.frames.shift();
  }
}
