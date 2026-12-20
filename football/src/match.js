import { book } from "./discipline.js";
import { recordFrame } from "./replay.js";
import { matchWeather, MATCH_WEATHER } from "./weather.js";
import { applySubstitutions } from "./substitutions.js";
import { offsideAtKick, offsideOnTouch } from "./offside.js";
import { validateSelection } from "../../server/football-provider.mjs";
import {
  inDefendingPenaltyArea,
  awardInMatchPenalty,
  inMatchPenaltyAction,
  tickPenaltyPreparation,
  tickPenaltyKeeper,
  finishPenaltyFlight,
  endPenaltyPeriod,
} from "./in-match-penalty.js";
export const FIELD = { length: 105, width: 68, goal: 7.32 };
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const formation = [
  [-49, 0],
  [-32, -24],
  [-35, -8],
  [-35, 8],
  [-32, 24],
  [-15, -16],
  [-20, 0],
  [-15, 16],
  [8, -22],
  [0, 0],
  [8, 22],
];
const names = [
  "Ade",
  "Tayo",
  "Kola",
  "Femi",
  "Ayo",
  "Dayo",
  "Bayo",
  "Seyi",
  "Dele",
  "Isa",
  "Tobi",
];
export function lineupPositions(lineup) {
  const used = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
  const count = (role) => lineup.filter((p) => p.role === role).length;
  return lineup.map((p) => {
    const index = used[p.role]++,
      n = count(p.role),
      span = p.role === "DEF" ? 48 : p.role === "MID" ? 42 : 44;
    return [
      p.role === "GK"
        ? -49
        : p.role === "DEF"
          ? -34
          : p.role === "MID"
            ? -18
            : 4,
      n === 1 ? 0 : -span / 2 + (span * index) / (n - 1),
    ];
  });
}
export const BALL_RADIUS = 0.11;
export function separatePlayers(players, spacing = 0.65) {
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < players.length; i++)
      for (let j = i + 1; j < players.length; j++) {
        const a = players[i],
          b = players[j],
          dx = b.x - a.x,
          dz = b.z - a.z,
          d = Math.hypot(dx, dz);
        if (d >= spacing) continue;
        const nx = d > 1e-6 ? dx / d : 1,
          nz = d > 1e-6 ? dz / d : 0,
          push = (spacing - d) / 2;
        a.x = clamp(a.x - nx * push, -52, 52);
        a.z = clamp(a.z - nz * push, -33, 33);
        b.x = clamp(b.x + nx * push, -52, 52);
        b.z = clamp(b.z + nz * push, -33, 33);
      }
}
export class Match {
  constructor({
    duration = 180,
    kickoffTeam = 0,
    difficulty = "normal",
    training = false,
    weather = "summer",
    selection = null,
  } = {}) {
    if (selection) validateSelection(selection);
    this.selection = selection;
    this.weather = matchWeather(weather);
    this.substitutions = [];
    this.userTeam = selection?.controlledTeam === 1 ? 1 : 0;
    this.teams = selection ? [selection.home, selection.away] : null;
    this.duration = duration;
    this.half = 1;
    if (![0, 1].includes(kickoffTeam)) throw Error("Invalid kickoff team");
    this.firstKickoff = kickoffTeam;
    this.difficulty = difficulty;
    this.training = training;
    this.players = formation
      .flatMap(([x, z], i) =>
        [0, 1].map((team) => ({
          id: team * 11 + i,
          team,
          role: selection
            ? [selection.home, selection.away][team].lineup[i].role
            : i === 0
              ? "GK"
              : i < 5
                ? "DEF"
                : i < 8
                  ? "MID"
                  : "FWD",
          name: selection
            ? [selection.home, selection.away][team].lineup[i].name
            : names[i],
          externalId: selection
            ? [selection.home, selection.away][team].lineup[i].id
            : null,
          number: selection
            ? [selection.home, selection.away][team].lineup[i].number
            : i + 1,
          x: team ? -x : x,
          z: team ? -z : z,
          homeX: team ? -x : x,
          homeZ: team ? -z : z,
          gk: i === 0,
          angle: team ? -Math.PI / 2 : Math.PI / 2,
          stamina: 1,
          slide: 0,
        })),
      )
      .sort((a, b) => a.id - b.id);
    if (selection) {
      for (const team of [0, 1]) {
        const slots = lineupPositions(
          [selection.home, selection.away][team].lineup,
        );
        for (let i = 0; i < 11; i++) {
          const p = this.players[team * 11 + i],
            [x, z] = slots[i];
          p.x = p.homeX = team ? -x : x;
          p.z = p.homeZ = team ? -z : z;
          p.gk = p.role === "GK";
        }
      }
    }
    this.controlled = this.userTeam * 11 + 9;
    this.lastOwner = 9;
    this.cards = [];
    this.score = [0, 0];
    this.time = 0;
    this.phase = "playing";
    this.wait = 0;
    this.ball = {
      x: 0,
      z: 0,
      y: BALL_RADIUS,
      vx: 0,
      vz: 0,
      vy: 0,
      owner: 9,
      cooldown: 0,
      last: 0,
    };
    this.events = [];
    this.offside = null;
    this.nextKickExemptTeam = null;
    this.offsides = [0, 0];
    this.indirect = null;
    this.stats = { passes: 0, shots: 0, tackles: 0, possession: 0 };
    this.frames = [];
    this.replay = [];
    this.reset(this.firstKickoff);
  }
  substitute(changes, team = this.userTeam) {
    return applySubstitutions(this, changes, team);
  }
  attackDirection(team) {
    return (team === 0 ? 1 : -1) * (this.half === 2 ? -1 : 1);
  }
  get penalty() {
    return this.restart?.kind === "penalty" &&
      this.restart.status !== "complete"
      ? this.restart
      : null;
  }
  setHalf(half) {
    if (![1, 2].includes(half)) throw Error("Invalid match half");
    if (this.half !== half)
      for (const p of this.players) {
        p.homeX = -p.homeX;
        p.homeZ = -p.homeZ;
      }
    this.half = half;
  }
  startSecondHalf() {
    if (this.phase !== "halftime")
      throw Error("The halftime interval is not open");
    this.setHalf(2);
    this.phase = "playing";
    this.wait = 0;
    this.reset(1 - this.firstKickoff);
    this.events = [{ type: "secondhalf" }];
  }
  reset(team) {
    this.restart = null;
    this.indirect = null;
    this.offside = null;
    this.nextKickExemptTeam = null;
    for (const p of this.players) {
      const direction = this.attackDirection(p.team);
      p.x = p.gk
        ? -direction * 49
        : direction * Math.min(-1, p.homeX * direction);
      p.z = p.gk ? 0 : p.homeZ;
      p.angle = Math.atan2(direction, 0);
      if (p.team !== team && Math.hypot(p.x, p.z) < 9.15) {
        const length = Math.hypot(p.x, p.z) || 1;
        p.x = (p.x / length) * 9.15;
        p.z = (p.z / length) * 9.15;
      }
    }
    const id =
      this.players
        .filter(
          (p) => !p.sentOff && !p.gk && p.team === team && p.role === "FWD",
        )
        .sort((a, b) => Math.abs(a.homeZ) - Math.abs(b.homeZ))[0]?.id ??
      this.players.find((p) => p.team === team && !p.gk && !p.sentOff).id;
    this.players[id].x = -this.attackDirection(team);
    this.players[id].z = 0;
    this.ball = {
      x: 0,
      z: 0,
      y: BALL_RADIUS,
      vx: 0,
      vz: 0,
      vy: 0,
      owner: id,
      cooldown: 0,
      last: team,
    };
    this.lastOwner = id;
    if (team === this.userTeam) this.controlled = id;
  }
  kick(p, power, target, loft = 0, curve = 0) {
    this.offside = offsideAtKick(
      this.players.filter((x) => !x.sentOff),
      p.team,
      this.ball,
      p.id,
      this.nextKickExemptTeam === p.team,
      this.attackDirection(p.team),
    );
    this.nextKickExemptTeam = null;
    if (this.indirect) {
      if (p.id === this.indirect.takerId) this.indirect.kicked = true;
      else this.indirect = null;
    }
    const dx = target.x - this.ball.x,
      dz = target.z - this.ball.z,
      d = Math.hypot(dx, dz) || 1;
    Object.assign(this.ball, {
      owner: null,
      vx: (dx / d) * power,
      vz: (dz / d) * power,
      vy: loft,
      cooldown: 0.34,
      last: p.team,
      curve,
    });
    this.events.push({ type: "kick" });
  }
  attemptTackle(p) {
    if (p.sentOff || this.phase !== "playing") return;
    const b = this.ball;
    p.slide = 0.5;
    const carrier = this.players[b.owner];
    if (
      carrier &&
      carrier.team !== p.team &&
      Math.hypot(carrier.x - p.x, carrier.z - p.z) < 2.7
    ) {
      const heading = carrier.angle - p.angle;
      if (Math.abs(Math.atan2(Math.sin(heading), Math.cos(heading))) < 0.65) {
        const card = book(this, p, carrier);
        if (this.phase === "abandoned") {
          this.events.push({ type: "abandoned", card });
          return;
        }
        if (
          inDefendingPenaltyArea(carrier, this.attackDirection(carrier.team))
        ) {
          awardInMatchPenalty(this, carrier);
          this.events.push({ type: "foul", card, penalty: true });
          return;
        }
        this.phase = "restart";
        this.wait = 1.8;
        this.restart = {
          team: carrier.team,
          x: carrier.x,
          z: carrier.z,
          label:
            "FREE KICK · " +
            (this.teams?.[carrier.team].name ||
              (carrier.team ? "Away" : "Home")),
        };
        this.events.push({ type: "foul", card });
      } else {
        b.owner = p.id;
        b.last = p.team;
        if (p.team === this.userTeam) this.stats.tackles++;
      }
    }
  }
  action(kind, power = 0.6, curve = false) {
    if (inMatchPenaltyAction(this, kind, power)) return;
    if (this.phase !== "playing") return;
    const p = this.players[this.controlled],
      b = this.ball;
    if (kind === "switch") {
      this.controlled = this.players
        .filter(
          (x) =>
            !x.sentOff &&
            x.team === this.userTeam &&
            !x.gk &&
            x.id !== this.controlled,
        )
        .sort(
          (a, c) =>
            Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z),
        )[0].id;
      return;
    }
    if (kind === "tackle" && b.owner !== p.id) {
      this.attemptTackle(p);
      return;
    }
    if (b.owner !== p.id) return;
    if (kind === "shoot") {
      this.stats.shots++;
      this.kick(
        p,
        15 + clamp(power, 0, 1) * 24,
        {
          x: this.attackDirection(this.userTeam) * 54,
          z: clamp(p.z * 0.7, -3.3, 3.3),
        },
        power * 6,
        curve ? 5 : 0,
      );
    } else if (kind === "pass" || kind === "through" || kind === "lob") {
      const forward = { x: Math.sin(p.angle), z: Math.cos(p.angle) };
      const mates = this.players
        .filter(
          (x) =>
            !x.sentOff && x.team === this.userTeam && x.id !== p.id && !x.gk,
        )
        .sort((a, c) => {
          const rank = (q) =>
            ((q.x - p.x) * forward.x + (q.z - p.z) * forward.z) * 1.6 -
            Math.hypot(q.x - p.x, q.z - p.z);
          return rank(c) - rank(a);
        });
      const q = mates[0];
      this.kick(
        p,
        kind === "through" ? 25 : 18,
        {
          x:
            q.x +
            (kind === "through" ? this.attackDirection(this.userTeam) * 7 : 0),
          z: q.z,
        },
        kind === "lob" ? 7 : 0,
      );
      this.stats.passes++;
    } else if (kind === "skill") {
      this.kick(
        p,
        8,
        { x: p.x + Math.sin(p.angle) * 4, z: p.z + Math.cos(p.angle) * 4 },
        3,
      );
    }
  }
  tick(dt, input = {}) {
    dt = clamp(dt, 0, 0.05);
    this.events = [];
    if (this.phase === "abandoned") return;
    if (this.phase === "finished" || this.phase === "halftime") return;
    if (tickPenaltyPreparation(this, dt, input)) return;
    if (this.phase === "goal" || this.phase === "restart") {
      this.wait -= dt;
      if (this.wait <= 0) {
        if (this.phase === "goal") {
          if (this.restart?.kind === "penalty" && this.restart.extended) {
            endPenaltyPeriod(this);
            return;
          }
          this.reset(this.kickoff);
        } else {
          const r = this.restart,
            p = this.players
              .filter((p) => !p.sentOff && p.team === r.team)
              .sort(
                (a, b) =>
                  Math.hypot(a.x - r.x, a.z - r.z) -
                  Math.hypot(b.x - r.x, b.z - r.z),
              )[0];
          this.nextKickExemptTeam = [
            "THROW-IN",
            "CORNER",
            "GOAL KICK",
          ].includes(r.label)
            ? r.team
            : null;
          this.offside = null;
          this.indirect = r.indirect
            ? { team: r.team, takerId: p.id, kicked: false }
            : null;
          p.x = r.indirect
            ? clamp(r.x - this.attackDirection(r.team) * 0.8, -52, 52)
            : r.x;
          p.z = r.z;
          if (r.indirect) {
            p.angle = (this.attackDirection(r.team) * Math.PI) / 2;
            for (const opponent of this.players.filter(
              (o) => !o.sentOff && o.team !== r.team,
            )) {
              const dx = opponent.x - r.x,
                dz = opponent.z - r.z,
                d = Math.hypot(dx, dz);
              if (d >= 9.15) continue;
              const nx =
                  d > 1e-6 ? dx / d : -this.attackDirection(opponent.team),
                nz = d > 1e-6 ? dz / d : 0;
              opponent.x = clamp(r.x + nx * 9.15, -52, 52);
              opponent.z = clamp(r.z + nz * 9.15, -33, 33);
              if (Math.hypot(opponent.x - r.x, opponent.z - r.z) < 9.149) {
                const n = Math.hypot(r.x, r.z) || 1;
                opponent.x = clamp(r.x - (r.x / n || nx) * 9.15, -52, 52);
                opponent.z = clamp(r.z - (r.z / n) * 9.15, -33, 33);
              }
            }
          }
          Object.assign(this.ball, {
            x: r.x,
            z: r.z,
            y: BALL_RADIUS,
            owner: p.id,
            vx: 0,
            vz: 0,
            vy: 0,
          });
          if (r.team === this.userTeam) this.controlled = p.id;
        }
        this.phase = "playing";
      }
      return;
    }
    const beforeTime = this.time;
    this.time += dt;
    const penaltyInFlight = this.penalty;
    const extendedPenalty = penaltyInFlight?.status === "flight";
    if (!this.training && extendedPenalty) {
      const boundary = this.half === 1 ? this.duration / 2 : this.duration;
      if (this.time >= boundary) {
        this.time = boundary;
        this.penalty.extended = true;
      }
    }
    if (!this.training && !extendedPenalty && this.time >= this.duration) {
      this.phase = "finished";
      this.events.push({ type: "fulltime", score: [...this.score] });
      return;
    }
    if (
      !this.training &&
      !extendedPenalty &&
      this.half === 1 &&
      beforeTime < this.duration / 2 &&
      this.time >= this.duration / 2
    ) {
      this.time = this.duration / 2;
      this.phase = "halftime";
      this.events.push({ type: "halftime" });
      return;
    }
    const b = this.ball;
    b.cooldown = Math.max(0, b.cooldown - dt);
    const user = this.players[this.controlled];
    if (
      b.owner !== null &&
      this.players[b.owner].team === this.userTeam &&
      b.owner !== this.lastOwner
    )
      this.controlled = b.owner;
    const cp = this.players[this.controlled];
    let mx = input.x || 0,
      mz = input.z || 0;
    if (
      this.penalty?.status === "flight" &&
      this.penalty.team !== this.userTeam
    ) {
      mz = mx * this.penalty.direction;
      mx = 0;
    }
    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }
    const sprint = input.sprint && cp.stamina > 0.05;
    const speed = sprint ? 10 : 6.8;
    const setPiece =
      this.indirect && !this.indirect.kicked && this.indirect.takerId === cp.id;
    cp.x = clamp(cp.x + (setPiece ? 0 : mx * speed * dt), -52, 52);
    cp.z = clamp(cp.z + (setPiece ? 0 : mz * speed * dt), -33, 33);
    if (len > 0.05) cp.angle = Math.atan2(mx, mz);
    if (
      this.penalty?.status === "flight" &&
      this.penalty.team !== this.userTeam
    )
      cp.angle = (-this.penalty.direction * Math.PI) / 2;
    cp.stamina = clamp(
      cp.stamina + (sprint && len > 0 ? -0.16 : 0.1) * dt,
      0,
      1,
    );
    if (b.owner !== null && this.players[b.owner].team === this.userTeam)
      this.stats.possession += dt;
    for (const team of [0, 1]) {
      const nearest = this.players
        .filter(
          (p) =>
            !p.sentOff && p.team === team && !p.gk && p.id !== this.controlled,
        )
        .sort(
          (a, c) =>
            Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z),
        )
        .slice(0, 2)
        .map((p) => p.id);
      for (const p of this.players.filter(
        (p) => !p.sentOff && p.team === team && p.id !== this.controlled,
      )) {
        if (tickPenaltyKeeper(this, p, dt)) continue;
        if (
          b.owner === p.id &&
          team !== this.userTeam &&
          this.indirect &&
          !this.indirect.kicked
        ) {
          const mate = this.players
            .filter((q) => !q.sentOff && q.team === team && q.id !== p.id)
            .sort(
              (a, c) =>
                Math.hypot(a.x - p.x, a.z - p.z) -
                Math.hypot(c.x - p.x, c.z - p.z),
            )[0];
          this.kick(p, 18, { x: mate.x, z: mate.z });
          continue;
        }
        p.slide = Math.max(0, p.slide - dt);
        let tx = p.homeX + clamp(b.x * 0.32, -14, 14),
          tz = p.homeZ + b.z * 0.16;
        if (p.gk) {
          tx = -this.attackDirection(team) * 49;
          tz = clamp(b.z * 0.7, -3.6, 3.6);
        } else if (b.owner === p.id) {
          tx = this.attackDirection(team) * 54;
          tz = clamp(p.z * 0.7, -10, 10);
        } else if (
          nearest.includes(p.id) &&
          (b.owner === null || this.players[b.owner].team !== team)
        ) {
          tx = b.x;
          tz = b.z;
        }
        const dx = tx - p.x,
          dz = tz - p.z,
          d = Math.hypot(dx, dz);
        const aiSpeed =
          this.difficulty === "easy"
            ? 4
            : this.difficulty === "hard"
              ? 6.5
              : 5.2;
        if (d > 0.4) {
          p.x += (dx / d) * Math.min(d, aiSpeed * dt);
          p.z += (dz / d) * Math.min(d, aiSpeed * dt);
          p.angle = Math.atan2(dx, dz);
        }
        if (b.owner === p.id && team !== this.userTeam) {
          if (p.x * this.attackDirection(team) > 24 || p.gk)
            this.kick(
              p,
              p.gk ? 24 : 29,
              {
                x: p.gk
                  ? -this.attackDirection(team) * 5
                  : this.attackDirection(team) * 54,
                z: p.gk ? 0 : Math.sin(this.time) * 2,
              },
              p.gk ? 5 : 2,
            );
        }
      }
    }
    separatePlayers(this.players.filter((p) => !p.sentOff));
    const carrier = this.players[b.owner];
    if (
      !this.penalty &&
      carrier?.team === this.userTeam &&
      inDefendingPenaltyArea(carrier, this.attackDirection(carrier.team)) &&
      this.time - (this.lastBoxChallengeAt ?? -1) >= 1.2
    ) {
      const challenger = this.players
        .filter(
          (p) =>
            !p.sentOff &&
            p.team !== carrier.team &&
            !p.gk &&
            Math.hypot(p.x - carrier.x, p.z - carrier.z) < 1.6,
        )
        .sort(
          (a, c) =>
            Math.hypot(a.x - carrier.x, a.z - carrier.z) -
            Math.hypot(c.x - carrier.x, c.z - carrier.z),
        )[0];
      if (challenger) {
        this.lastBoxChallengeAt = this.time;
        this.attemptTackle(challenger);
        if (this.phase !== "playing") return;
      }
    }
    if (b.owner !== null) {
      const p = this.players[b.owner];
      b.x =
        this.indirect && !this.indirect.kicked
          ? (this.restart?.x ?? b.x)
          : p.x + Math.sin(p.angle) * 0.85;
      b.z =
        this.indirect && !this.indirect.kicked
          ? (this.restart?.z ?? b.z)
          : p.z + Math.cos(p.angle) * 0.85;
      b.y = BALL_RADIUS;
      b.vx = b.vz = b.vy = 0;
      if (
        p.team !== this.userTeam &&
        Math.hypot(cp.x - p.x, cp.z - p.z) < 0.9
      ) {
        b.owner = cp.id;
        this.stats.tackles++;
      }
    } else {
      b.vz += (b.curve || 0) * dt;
      b.curve = (b.curve || 0) * Math.exp(-dt * 2);
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.y += b.vy * dt;
      b.vy -= 9.81 * dt;
      if (b.y < BALL_RADIUS) {
        b.y = BALL_RADIUS;
        b.vy = Math.abs(b.vy) * 0.45;
        if (b.vy < 0.4) b.vy = 0;
      }
      const friction = Math.exp(
        -dt *
          (b.y < BALL_RADIUS + 0.02
            ? MATCH_WEATHER[this.weather].groundDrag
            : 0.06),
      );
      b.vx *= friction;
      b.vz *= friction;
      if (!b.cooldown) {
        const catcher = this.players
          .filter(
            (p) =>
              !p.sentOff &&
              Math.hypot(p.x - b.x, p.z - b.z) < (p.gk ? 1.8 : 1) &&
              b.y < (p.gk ? 2.5 : 0.9),
          )
          .sort(
            (a, c) =>
              Math.hypot(a.x - b.x, a.z - b.z) -
              Math.hypot(c.x - b.x, c.z - b.z),
          )[0];
        if (catcher) {
          if (offsideOnTouch(this.offside, catcher)) {
            this.offsides[catcher.team]++;
            this.phase = "restart";
            this.wait = 1.8;
            this.restart = {
              team: 1 - catcher.team,
              x: clamp(catcher.x, -52, 52),
              z: clamp(catcher.z, -33, 33),
              label: "OFFSIDE · INDIRECT FREE KICK",
              indirect: true,
            };
            Object.assign(b, {
              owner: null,
              vx: 0,
              vz: 0,
              vy: 0,
              x: this.restart.x,
              z: this.restart.z,
              y: BALL_RADIUS,
            });
            this.offside = null;
            this.indirect = null;
            this.lastOwner = null;
            this.events.push({ type: "restart", label: this.restart.label });
            return;
          }
          if (
            (this.indirect?.kicked && catcher.id === this.indirect.takerId) ||
            (this.penalty?.status === "flight" &&
              catcher.id === this.penalty.takerId)
          ) {
            if (this.penalty?.extended) {
              endPenaltyPeriod(this);
              return;
            }
            this.phase = "restart";
            this.wait = 1.8;
            this.restart = {
              team: 1 - catcher.team,
              x: catcher.x,
              z: catcher.z,
              label: "SECOND TOUCH · INDIRECT FREE KICK",
              indirect: true,
            };
            Object.assign(b, { owner: null, vx: 0, vz: 0, vy: 0 });
            this.offside = null;
            this.indirect = null;
            this.lastOwner = null;
            this.events.push({ type: "restart", label: this.restart.label });
            return;
          }
          this.offside = null;
          this.indirect = null;
          b.owner = catcher.id;
          b.last = catcher.team;
          this.events.push({
            type: catcher.gk ? "save" : "receive",
            player: catcher.id,
          });
        }
      }
    }
    if (Math.abs(b.x) > 52.5) {
      if (Math.abs(b.z) < 3.66 && b.y < 2.44 && !this.indirect) {
        const team = this.attackDirection(0) === Math.sign(b.x) ? 0 : 1;
        this.score[team]++;
        this.phase = "goal";
        this.wait = 3;
        this.kickoff = 1 - team;

        this.events.push({ type: "goal", team });
      } else {
        const defending = this.attackDirection(0) === Math.sign(b.x) ? 1 : 0;
        const corner = b.last === defending;
        this.phase = "restart";
        this.wait = 2;
        this.restart = {
          team: corner ? 1 - defending : defending,
          x: corner ? Math.sign(b.x) * 51 : Math.sign(b.x) * 46,
          z: corner ? Math.sign(b.z || 1) * 33 : 0,
          label: corner ? "CORNER" : "GOAL KICK",
        };
        this.indirect = null;
        this.events.push({ type: "restart", label: this.restart.label });
      }
    } else if (Math.abs(b.z) > 34) {
      this.phase = "restart";
      this.wait = 1.5;
      this.restart = {
        team: 1 - b.last,
        x: clamp(b.x, -50, 50),
        z: Math.sign(b.z) * 33,
        label: "THROW-IN",
      };
      this.indirect = null;
      this.events.push({ type: "restart", label: "THROW-IN" });
    }
    finishPenaltyFlight(this, dt);
    if (
      penaltyInFlight?.extended &&
      this.phase !== "goal" &&
      (this.restart !== penaltyInFlight ||
        penaltyInFlight.status === "complete")
    )
      endPenaltyPeriod(this);
    this.lastOwner = b.owner;
    recordFrame(this, dt);
    if (this.events.some((event) => event.type === "goal"))
      this.replay = this.frames.slice();
  }
}

export function screenMovement(x, z, portrait = false) {
  return portrait ? { x: -z, z: x } : { x, z };
}
// Project screen-right/up onto the pitch so controls remain aligned across camera/ends changes.
export function cameraMovement(x, z, right, up) {
  const r = Math.hypot(right.x, right.z) || 1;
  const rx = right.x / r,
    rz = right.z / r,
    u = Math.hypot(up.x, up.z);
  const ux = u > 1e-6 ? up.x / u : rz,
    uz = u > 1e-6 ? up.z / u : -rx;
  return { x: x * rx - z * ux, z: x * rz - z * uz };
}
