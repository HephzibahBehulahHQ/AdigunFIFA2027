import { KnockoutTie } from "./types";
import { TEAMS_BY_ID } from "./teams";
import { simulateMatch, simulatePenalties } from "./simulate";

let tieCounter = 1;

export function makeTie(
  round: KnockoutTie["round"],
  homeId: string,
  awayId: string,
): KnockoutTie {
  return {
    id: `tie-${tieCounter++}`,
    round,
    homeId,
    awayId,
    leg1HomeGoals: null,
    leg1AwayGoals: null,
    leg2HomeGoals: null,
    leg2AwayGoals: null,
    extraTime: false,
    penalties: null,
    winnerId: null,
    played: false,
  };
}

export function resolveTie(tie: KnockoutTie): KnockoutTie {
  const home = TEAMS_BY_ID[tie.homeId];
  const away = TEAMS_BY_ID[tie.awayId];
  if (!home || !away) return tie;

  const isFinal = tie.round === "final";

  if (isFinal) {
    const res = simulateMatch(
      home.rating,
      away.rating,
      home.coefficient,
      away.coefficient,
      true,
    );
    let hg = res.homeGoals;
    let ag = res.awayGoals;
    let pens: { home: number; away: number } | null = null;
    if (hg === ag) {
      pens = simulatePenalties(home.rating, away.rating);
    }
    const winnerId = pens
      ? pens.home > pens.away
        ? home.id
        : away.id
      : hg > ag
        ? home.id
        : away.id;
    return {
      ...tie,
      leg1HomeGoals: hg,
      leg1AwayGoals: ag,
      penalties: pens,
      winnerId,
      played: true,
    };
  }

  // Two legs
  let l1h: number, l1a: number, l2h: number, l2a: number;
  if (tie.leg1HomeGoals == null) {
    const r1 = simulateMatch(
      home.rating,
      away.rating,
      home.coefficient,
      away.coefficient,
      true,
    );
    l1h = r1.homeGoals;
    l1a = r1.awayGoals;
  } else {
    l1h = tie.leg1HomeGoals;
    l1a = tie.leg1AwayGoals!;
  }

  if (tie.leg2HomeGoals == null) {
    // Leg 2: away team hosts
    const r2 = simulateMatch(
      away.rating,
      home.rating,
      away.coefficient,
      home.coefficient,
      true,
    );
    l2h = r2.homeGoals; // away team (now home) goals
    l2a = r2.awayGoals; // home team (now away) goals
  } else {
    l2h = tie.leg2HomeGoals;
    l2a = tie.leg2AwayGoals!;
  }

  const aggHome = l1h + l2a;
  const aggAway = l1a + l2h;

  if (aggHome > aggAway) {
    return {
      ...tie,
      leg1HomeGoals: l1h,
      leg1AwayGoals: l1a,
      leg2HomeGoals: l2h,
      leg2AwayGoals: l2a,
      winnerId: home.id,
      played: true,
    };
  }
  if (aggAway > aggHome) {
    return {
      ...tie,
      leg1HomeGoals: l1h,
      leg1AwayGoals: l1a,
      leg2HomeGoals: l2h,
      leg2AwayGoals: l2a,
      winnerId: away.id,
      played: true,
    };
  }

  // Aggregate level → extra time (simulated)
  const etHome = Math.random() < 0.35 ? 1 : 0;
  const etAway = Math.random() < 0.35 ? 1 : 0;
  if (etHome !== etAway) {
    const winnerId = etHome > etAway ? home.id : away.id;
    return {
      ...tie,
      leg1HomeGoals: l1h,
      leg1AwayGoals: l1a,
      leg2HomeGoals: l2h,
      leg2AwayGoals: l2a,
      extraTime: true,
      winnerId,
      played: true,
    };
  }
  const pens = simulatePenalties(home.rating, away.rating);
  const winnerId = pens.home > pens.away ? home.id : away.id;
  return {
    ...tie,
    leg1HomeGoals: l1h,
    leg1AwayGoals: l1a,
    leg2HomeGoals: l2h,
    leg2AwayGoals: l2a,
    extraTime: true,
    penalties: pens,
    winnerId,
    played: true,
  };
}

export function buildPlayoffs(qualifiers: string[]): KnockoutTie[] {
  // 9-24 seeded: 9 vs 24, 10 vs 23, ..., 16 vs 17
  const seeded = qualifiers; // already ordered by table rank 9-24
  const ties: KnockoutTie[] = [];
  for (let i = 0; i < 8; i++) {
    const high = seeded[i];
    const low = seeded[15 - i];
    ties.push(makeTie("playoff", high, low));
  }
  return ties;
}

export function buildR16(
  direct: string[],
  playoffWinners: string[],
): KnockoutTie[] {
  // Direct 1-8 seeded vs playoff winners
  const ties: KnockoutTie[] = [];
  for (let i = 0; i < 8; i++) {
    ties.push(makeTie("r16", direct[i], playoffWinners[i]));
  }
  return ties;
}

export function buildQF(r16Winners: string[]): KnockoutTie[] {
  const ties: KnockoutTie[] = [];
  for (let i = 0; i < 8; i += 2) {
    ties.push(makeTie("qf", r16Winners[i], r16Winners[i + 1]));
  }
  return ties;
}

export function buildSF(qfWinners: string[]): KnockoutTie[] {
  const ties: KnockoutTie[] = [];
  for (let i = 0; i < 4; i += 2) {
    ties.push(makeTie("sf", qfWinners[i], qfWinners[i + 1]));
  }
  return ties;
}

export function buildFinal(sfWinners: string[]): KnockoutTie {
  return makeTie("final", sfWinners[0], sfWinners[1]);
}
