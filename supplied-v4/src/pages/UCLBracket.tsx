import { useUCLStore } from "../store/useUCLStore";
import { TEAMS_BY_ID } from "../ucl/teams";
import { KnockoutTie } from "../ucl/types";
import { motion } from "framer-motion";

export default function UCLBracket() {
  const {
    state,
    resolvePlayoffs,
    resolveR16,
    resolveQF,
    resolveSF,
    resolveFinal,
  } = useUCLStore();
  if (!state)
    return <div className="text-ps-muted">No active competition.</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black">Knockout Bracket</h1>

      {state.phase === "playoff" && (
        <Section
          title="Playoff Round"
          ties={state.playoffs}
          onResolve={resolvePlayoffs}
        />
      )}
      {state.r16.length > 0 && (
        <Section title="Round of 16" ties={state.r16} onResolve={resolveR16} />
      )}
      {state.qf.length > 0 && (
        <Section title="Quarter-Finals" ties={state.qf} onResolve={resolveQF} />
      )}
      {state.sf.length > 0 && (
        <Section title="Semi-Finals" ties={state.sf} onResolve={resolveSF} />
      )}
      {state.final && (
        <Section
          title="Final — Wembley Stadium"
          ties={[state.final]}
          onResolve={resolveFinal}
        />
      )}
      {state.championId && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="glass rounded-3xl p-12 text-center"
        >
          <div className="text-7xl mb-4">🏆</div>
          <div className="text-sm text-ps-muted mb-2">CHAMPIONS OF EUROPE</div>
          <div className="text-4xl font-black">
            {TEAMS_BY_ID[state.championId].name}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function Section({
  title,
  ties,
  onResolve,
}: {
  title: string;
  ties: KnockoutTie[];
  onResolve: () => void;
}) {
  const allPlayed = ties.every((t) => t.played);
  return (
    <div className="glass rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">{title}</h2>
        {!allPlayed && (
          <button onClick={onResolve} className="btn-primary text-xs">
            Resolve Round
          </button>
        )}
      </div>
      <div className="space-y-3">
        {ties.map((tie) => (
          <TieCard key={tie.id} tie={tie} />
        ))}
      </div>
    </div>
  );
}

function TieCard({ tie }: { tie: KnockoutTie }) {
  const home = TEAMS_BY_ID[tie.homeId];
  const away = TEAMS_BY_ID[tie.awayId];
  const aggHome = (tie.leg1HomeGoals ?? 0) + (tie.leg2AwayGoals ?? 0);
  const aggAway = (tie.leg1AwayGoals ?? 0) + (tie.leg2HomeGoals ?? 0);

  return (
    <div className="bg-ps-panel2/40 rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1">
          <div
            className="w-8 h-8 rounded"
            style={{ background: home.badgeColors[0] }}
          />
          <span className="font-semibold">{home.name}</span>
        </div>
        <div className="text-center px-4">
          {tie.played ? (
            <div>
              <div className="text-2xl font-black">
                {aggHome} : {aggAway}
              </div>
              {tie.penalties && (
                <div className="text-xs text-ps-muted">
                  Pens: {tie.penalties.home}-{tie.penalties.away}
                </div>
              )}
              <div className="text-[10px] text-ps-muted">
                {tie.leg1HomeGoals ?? "—"}-{tie.leg1AwayGoals ?? "—"},{" "}
                {tie.leg2AwayGoals ?? "—"}-{tie.leg2HomeGoals ?? "—"}
              </div>
            </div>
          ) : (
            <div className="text-ps-muted text-sm">vs</div>
          )}
        </div>
        <div className="flex items-center gap-3 flex-1 justify-end">
          <span className="font-semibold">{away.name}</span>
          <div
            className="w-8 h-8 rounded"
            style={{ background: away.badgeColors[0] }}
          />
        </div>
      </div>
      {tie.played && tie.winnerId && (
        <div className="mt-2 text-center text-xs text-ps-accent">
          Winner: {TEAMS_BY_ID[tie.winnerId].name}
        </div>
      )}
    </div>
  );
}
