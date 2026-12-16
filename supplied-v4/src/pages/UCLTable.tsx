import { useUCLStore } from "../store/useUCLStore";
import { TEAMS_BY_ID } from "../ucl/teams";

export default function UCLTable() {
  const { state } = useUCLStore();
  if (!state)
    return <div className="text-ps-muted">No active competition.</div>;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-black">League Phase Table</h1>
      <div className="glass rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ps-panel2/60 text-xs text-ps-muted">
            <tr>
              <th className="text-left p-3">#</th>
              <th className="text-left p-3">Team</th>
              <th className="text-center p-3">P</th>
              <th className="text-center p-3">W</th>
              <th className="text-center p-3">D</th>
              <th className="text-center p-3">L</th>
              <th className="text-center p-3">GF</th>
              <th className="text-center p-3">GA</th>
              <th className="text-center p-3">GD</th>
              <th className="text-center p-3 font-bold">Pts</th>
            </tr>
          </thead>
          <tbody>
            {state.table.map((row, i) => {
              const t = TEAMS_BY_ID[row.teamId];
              const isUser = row.teamId === state.userTeamId;
              const qualified =
                i < 8 ? "direct" : i < 24 ? "playoff" : "eliminated";
              return (
                <tr
                  key={row.teamId}
                  className={`border-t border-white/5 ${isUser ? "bg-ps-accent/20" : ""}`}
                >
                  <td className="p-3 font-bold">
                    <div className="flex items-center gap-2">
                      <span>{i + 1}</span>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          qualified === "direct"
                            ? "bg-green-400"
                            : qualified === "playoff"
                              ? "bg-yellow-400"
                              : "bg-red-400"
                        }`}
                      />
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-5 h-5 rounded"
                        style={{ background: t.badgeColors[0] }}
                      />
                      <span className="font-semibold">{t.name}</span>
                    </div>
                  </td>
                  <td className="text-center p-3">{row.played}</td>
                  <td className="text-center p-3">{row.won}</td>
                  <td className="text-center p-3">{row.drawn}</td>
                  <td className="text-center p-3">{row.lost}</td>
                  <td className="text-center p-3">{row.gf}</td>
                  <td className="text-center p-3">{row.ga}</td>
                  <td className="text-center p-3">
                    {row.gd > 0 ? `+${row.gd}` : row.gd}
                  </td>
                  <td className="text-center p-3 font-bold">{row.points}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex gap-4 text-xs text-ps-muted">
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-green-400" /> Direct R16
          (1–8)
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-yellow-400" /> Playoff (9–24)
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-red-400" /> Eliminated
          (25–36)
        </div>
      </div>
    </div>
  );
}
