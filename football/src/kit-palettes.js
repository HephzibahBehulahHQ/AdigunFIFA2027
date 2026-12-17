import catalogue from "../data/kit-palettes.json" with { type: "json" };

export function kitPalette(selection, teamIndex, variant = "home") {
  if (
    ![0, 1].includes(teamIndex) ||
    !["home", "away", "third"].includes(variant)
  )
    return null;
  const season = selection?.seasons?.[teamIndex];
  const match =
    typeof season === "string" && season.match(/\b(20\d{2})[–-](\d{2})\b/);
  if (!match) return null;
  const team = [selection.home, selection.away][teamIndex];
  const record = catalogue.records.find(
    (r) =>
      r.teamId === team?.id &&
      r.competition === selection.competition?.id &&
      r.season === `${match[1]}-${match[2]}`,
  );
  return record?.kits[variant]
    ? {
        ...record.kits[variant],
        season: record.season,
        variant,
        source: record.source,
      }
    : null;
}
