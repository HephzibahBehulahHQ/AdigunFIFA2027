import { useState } from "react";
import { useUCLStore } from "../store/useUCLStore";
import { UCL_TEAMS, TEAMS_BY_ID } from "../ucl/teams";
import { findUserFixture } from "../ucl/engine";
import { motion } from "framer-motion";
import { Trophy, Calendar, BarChart3, ChevronRight } from "lucide-react";

export default function UCLHub() {
  const { state, startCompetition } = useUCLStore();
  const [search, setSearch] = useState("");

  if (!state) {
    const filtered = UCL_TEAMS.filter(
      (t) =>
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.country.toLowerCase().includes(search.toLowerCase()),
    );
    return (
      <div className="space-y-6">
        <div className="text-center py-8">
          <div className="text-6xl mb-4">🏆</div>
          <h1 className="text-4xl font-black mb-2">UEFA Champions League</h1>
          <p className="text-ps-muted">
            Select your club to begin the 2026/27 campaign
          </p>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search 36 clubs..."
          className="w-full max-w-md mx-auto block bg-ps-panel2/60 border border-white/5 rounded-lg px-4 py-2 text-sm"
        />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {filtered.map((team) => (
            <button
              key={team.id}
              onClick={() => startCompetition(team.id)}
              className="glass rounded-xl p-4 text-left hover:shadow-glow transition-all"
            >
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-8 h-8 rounded-lg"
                  style={{
                    background: `linear-gradient(135deg, ${team.badgeColors[0]}, ${team.badgeColors[1]})`,
                  }}
                />
                <div>
                  <div className="text-[10px] text-ps-muted">
                    POT {team.pot}
                  </div>
                  <div className="text-[10px] text-ps-muted">
                    COEFF {team.coefficient}
                  </div>
                </div>
              </div>
              <div className="font-bold text-sm">{team.name}</div>
              <div className="text-xs text-ps-muted">
                {team.country} · ⭐ {team.rating}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const userTeam = TEAMS_BY_ID[state.userTeamId];
  const userFixture = findUserFixture(state, state.currentMatchday);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-xl"
            style={{
              background: `linear-gradient(135deg, ${userTeam.badgeColors[0]}, ${userTeam.badgeColors[1]})`,
            }}
          />
          <div>
            <h1 className="text-2xl font-black">{userTeam.name}</h1>
            <p className="text-xs text-ps-muted">
              UCL {state.season} · {state.phase.toUpperCase()}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-ps-muted">Matchday</div>
          <div className="text-2xl font-black">{state.currentMatchday} / 8</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <LeagueTableMini />
          {userFixture && !userFixture.played && (
            <div className="glass rounded-2xl p-6">
              <div className="text-xs text-ps-muted mb-2">NEXT MATCH</div>
              <div className="flex items-center justify-between mb-4">
                <div className="text-center flex-1">
                  <div
                    className="w-16 h-16 rounded-xl mx-auto mb-2"
                    style={{
                      background: `linear-gradient(135deg, ${TEAMS_BY_ID[userFixture.homeId].badgeColors[0]}, ${TEAMS_BY_ID[userFixture.homeId].badgeColors[1]})`,
                    }}
                  />
                  <div className="font-bold text-sm">
                    {TEAMS_BY_ID[userFixture.homeId].name}
                  </div>
                </div>
                <div className="text-3xl font-black px-4">VS</div>
                <div className="text-center flex-1">
                  <div
                    className="w-16 h-16 rounded-xl mx-auto mb-2"
                    style={{
                      background: `linear-gradient(135deg, ${TEAMS_BY_ID[userFixture.awayId].badgeColors[0]}, ${TEAMS_BY_ID[userFixture.awayId].badgeColors[1]})`,
                    }}
                  />
                  <div className="font-bold text-sm">
                    {TEAMS_BY_ID[userFixture.awayId].name}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  // Simulate user match (in real flow, launch FootballMatch)
                  useUCLStore
                    .getState()
                    .simulateMatchday(state.currentMatchday);
                }}
                className="w-full btn-primary"
              >
                Simulate Matchday {state.currentMatchday}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <MatchdayList />
          <QuickLinks />
        </div>
      </div>
    </div>
  );
}

function LeagueTableMini() {
  const { state } = useUCLStore();
  if (!state) return null;
  const top8 = state.table.slice(0, 8);
  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-bold flex items-center gap-2">
          <BarChart3 size={16} /> League Phase
        </h2>
        <span className="text-xs text-ps-muted">Top 8 qualify directly</span>
      </div>
      <div className="space-y-1 text-xs">
        <div className="grid grid-cols-12 gap-2 text-ps-muted font-semibold pb-1 border-b border-white/5">
          <div className="col-span-1">#</div>
          <div className="col-span-6">Team</div>
          <div className="col-span-1 text-center">P</div>
          <div className="col-span-1 text-center">GD</div>
          <div className="col-span-1 text-center">Pts</div>
        </div>
        {top8.map((row, i) => {
          const t = TEAMS_BY_ID[row.teamId];
          const isUser = row.teamId === state.userTeamId;
          return (
            <div
              key={row.teamId}
              className={`grid grid-cols-12 gap-2 items-center py-1 px-1 rounded ${
                isUser ? "bg-ps-accent/20" : ""
              }`}
            >
              <div className="col-span-1 font-bold">{i + 1}</div>
              <div className="col-span-6 flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded"
                  style={{ background: t.badgeColors[0] }}
                />
                <span className="truncate">{t.short}</span>
              </div>
              <div className="col-span-1 text-center">{row.played}</div>
              <div className="col-span-1 text-center">
                {row.gd > 0 ? `+${row.gd}` : row.gd}
              </div>
              <div className="col-span-1 text-center font-bold">
                {row.points}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MatchdayList() {
  const { state, simulateMatchday, nextMatchday } = useUCLStore();
  if (!state) return null;
  return (
    <div className="glass rounded-2xl p-4">
      <h2 className="font-bold flex items-center gap-2 mb-3">
        <Calendar size={16} /> Matchdays
      </h2>
      <div className="space-y-1">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((md) => {
          const played = state.fixtures
            .filter((f) => f.matchday === md)
            .every((f) => f.played);
          const current = md === state.currentMatchday;
          return (
            <div
              key={md}
              className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs ${
                current
                  ? "bg-ps-accent/20 text-ps-accent"
                  : played
                    ? "text-ps-muted"
                    : ""
              }`}
            >
              <span>MD {md}</span>
              <span>{played ? "✓" : current ? "NEXT" : "—"}</span>
            </div>
          );
        })}
      </div>
      <button
        onClick={() => {
          simulateMatchday(state.currentMatchday);
          nextMatchday();
        }}
        className="w-full btn-primary mt-3 text-xs"
      >
        Simulate & Advance
      </button>
    </div>
  );
}

function QuickLinks() {
  return (
    <div className="glass rounded-2xl p-4 space-y-2">
      <button className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 flex items-center justify-between text-sm">
        <span>Full League Table</span>
        <ChevronRight size={14} />
      </button>
      <button className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 flex items-center justify-between text-sm">
        <span>Knockout Bracket</span>
        <ChevronRight size={14} />
      </button>
      <button className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 flex items-center justify-between text-sm">
        <span>Top Scorers</span>
        <ChevronRight size={14} />
      </button>
    </div>
  );
}
