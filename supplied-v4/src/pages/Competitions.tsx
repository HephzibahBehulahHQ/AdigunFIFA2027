import { useState } from "react";
import { COMPETITIONS } from "../data/leagues";
import { useStore } from "../store/useStore";

export default function Competitions() {
  const { setCompetition } = useStore();
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black">Competitions</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {COMPETITIONS.map((comp) => (
          <button
            key={comp.id}
            onClick={() => setCompetition(comp.id)}
            className="glass rounded-2xl p-6 text-left hover:shadow-glow transition-all"
          >
            <div className="text-4xl mb-3">{comp.logo}</div>
            <div className="font-bold text-lg">{comp.name}</div>
            <div className="text-xs text-ps-muted">
              {comp.region} · {comp.teamIds.length} teams
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
