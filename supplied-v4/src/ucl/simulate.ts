// Realistic xG-based match simulation
export interface SimResult {
  homeGoals: number;
  awayGoals: number;
  homeXG: number;
  awayXG: number;
  events: {
    minute: number;
    team: "home" | "away";
    type: "goal" | "chance" | "save";
    text: string;
  }[];
}

function poisson(lambda: number): number {
  // Knuth's algorithm
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

export function simulateMatch(
  homeRating: number,
  awayRating: number,
  homeCoefficient: number,
  awayCoefficient: number,
  isKnockout = false,
): SimResult {
  // Base expected goals from ratings + coefficient + home advantage
  const ratingDiff = (homeRating - awayRating) / 10;
  const coeffDiff = (homeCoefficient - awayCoefficient) / 100;
  const homeAdv = isKnockout ? 0.15 : 0.25;

  const homeXG = Math.max(
    0.3,
    1.45 + ratingDiff * 0.35 + coeffDiff * 0.4 + homeAdv,
  );
  const awayXG = Math.max(
    0.3,
    1.25 - ratingDiff * 0.35 - coeffDiff * 0.4 - homeAdv * 0.5,
  );

  const homeGoals = poisson(homeXG);
  const awayGoals = poisson(awayXG);

  const events: SimResult["events"] = [];
  const totalGoals = homeGoals + awayGoals;
  const minutes: number[] = [];
  for (let i = 0; i < totalGoals; i++) {
    minutes.push(Math.floor(Math.random() * 90) + 1);
  }
  minutes.sort((a, b) => a - b);

  let hi = 0,
    ai = 0;
  for (const min of minutes) {
    const isHome = Math.random() < homeGoals / (homeGoals + awayGoals || 1);
    if (isHome && hi < homeGoals) {
      hi++;
      events.push({
        minute: min,
        team: "home",
        type: "goal",
        text: `Goal for ${isHome ? "home" : "away"} side`,
      });
    } else if (ai < awayGoals) {
      ai++;
      events.push({
        minute: min,
        team: "away",
        type: "goal",
        text: "Goal for away side",
      });
    }
  }

  return { homeGoals, awayGoals, homeXG, awayXG, events };
}

export function simulatePenalties(
  homeRating: number,
  awayRating: number,
): { home: number; away: number } {
  const skill = (rating: number) => 0.78 + (rating - 80) * 0.006;
  const homeSkill = skill(homeRating);
  const awaySkill = skill(awayRating);
  let h = 0,
    a = 0;
  for (let i = 0; i < 5; i++) {
    if (Math.random() < homeSkill) h++;
    if (Math.random() < awaySkill) a++;
  }
  while (h === a) {
    if (Math.random() < homeSkill) h++;
    if (Math.random() < awaySkill) a++;
  }
  return { home: h, away: a };
}
