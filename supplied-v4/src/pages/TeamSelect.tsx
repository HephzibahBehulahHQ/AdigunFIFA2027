import { useStore } from "../store/useStore";
import { teamsForCompetition } from "../data/leagues";

export default function TeamSelect() {
  const { activeCompetitionId, setHomeTeam, setPage } = useStore();
  const teams = teamsForCompetition(activeCompetitionId || "");
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black">Select Your Team</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {teams.map((team) => (
          <button
            key={team.id}
            onClick={() => {
              setHomeTeam(team.id);
              setPage("home");
            }}
            className="glass rounded-2xl p-4 text-left hover:shadow-glow transition-all"
          >
            <div
              className="w-12 h-12 rounded-xl mb-2"
              style={{ background: team.badgeColors[0] }}
            />
            <div className="font-bold">{team.name}</div>
            <div className="text-xs text-ps-muted">
              {team.country} · ⭐ {team.rating}
            </div>
            <div className="text-[10px] text-ps-muted mt-1">
              {team.formation} · {team.roster.length} players
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
