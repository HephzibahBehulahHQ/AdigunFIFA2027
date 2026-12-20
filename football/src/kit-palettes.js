import catalogue from "../data/kit-palettes.json" with { type: "json" };

export function kitPalette(selection, teamIndex, variant = "home") {
  if (
    ![0, 1].includes(teamIndex) ||
    !["home", "away", "third"].includes(variant)
  )
    return null;
  const season = selection?.seasons?.[teamIndex];
  if (typeof season !== "string") return null;
  const match = season.match(/\b(20\d{2})[–-](\d{2})\b/);
  const years = season.match(/\b20\d{2}\b/g) || [];
  const team = [selection.home, selection.away][teamIndex];
  const national =
    !match && years.length === 1
      ? catalogue.records.find(
          (r) =>
            r.kind === "national" &&
            r.teamId === team?.id &&
            r.season === years[0] &&
            r.eligibleCompetitions?.includes(selection.competition?.id),
        )
      : null;
  const record =
    national ||
    (match
      ? catalogue.records.find(
          (r) =>
            r.kind !== "national" &&
            r.teamId === team?.id &&
            (r.competition === selection.competition?.id ||
              selection.competition?.id === "uefa.champions") &&
            r.season === `${match[1]}-${match[2]}`,
        )
      : null);
  return record?.kits[variant]
    ? {
        ...record.kits[variant],
        season: record.season,
        variant,
        source: record.source,
        sourceCompetition: record.competition,
      }
    : null;
}

// A base-colour selection heuristic, not certification of patterned-kit
// contrast. Keep actual sourced variants; never recolour an unavailable strip.
export function matchKitPalettes(selection) {
  const variants = ["home", "away", "third"];
  const available = [0, 1].map((team) =>
    variants
      .map((variant) => kitPalette(selection, team, variant))
      .filter(Boolean),
  );
  const home = available[0][0] || null;
  let away = available[1][0] || null;
  const distance = (a, b) => {
    const rgb = (hex) =>
      [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const x = rgb(a),
      y = rgb(b);
    return Math.sqrt(
      [0.2126, 0.7152, 0.0722].reduce(
        (sum, weight, i) => sum + weight * (x[i] - y[i]) ** 2,
        0,
      ),
    );
  };
  if (home && away && distance(home.shirt, away.shirt) < 0.3) {
    // Prefer the published away strip, then third, when either clears the
    // threshold. If neither does, retain the best sourced option, not a fake.
    away =
      available[1].find((kit) => distance(home.shirt, kit.shirt) >= 0.3) ||
      available[1].reduce(
        (best, kit) =>
          distance(home.shirt, kit.shirt) > distance(home.shirt, best.shirt)
            ? kit
            : best,
        away,
      );
  }
  return [home, away];
}
