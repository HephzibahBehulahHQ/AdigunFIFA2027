import { useEffect, useState } from "react";
import { useStore } from "./store/useStore";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Library from "./pages/Library";
import GameDetail from "./pages/GameDetail";
import Trophies from "./pages/Trophies";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import Competitions from "./pages/Competitions";
import TeamSelect from "./pages/TeamSelect";
import FootballMatch from "./components/FootballMatch";
import { useStorageSync } from "./hooks/useStorageSync";
import { audio } from "./engine/audio";
import { gamepad } from "./engine/gamepad";
import { useGamepadNav } from "./hooks/useGamepadNav";
import { teamFor } from "./data/leagues";

export default function App() {
  const {
    currentPage,
    selectedGameId,
    launchGame,
    launchingGameId,
    exitGame,
    settings,
    homeTeamId,
    activeCompetitionId,
  } = useStore();
  const [ready, setReady] = useState(false);
  const [inMatch, setInMatch] = useState(false);

  useStorageSync();
  useGamepadNav();

  useEffect(() => {
    (async () => {
      gamepad.start();
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    audio.setVolume(settings.volume);
    audio.setEnabled(settings.audioEnabled);
  }, [settings.volume, settings.audioEnabled]);

  if (!ready) return <div className="fixed inset-0 bg-black" />;

  if (inMatch && homeTeamId) {
    const home = teamFor(homeTeamId)!;
    const away = teamFor(
      activeCompetitionId === "worldcup" ? "england" : "mancity",
    )!;
    return (
      <div className="fixed inset-0 z-50 bg-black">
        <FootballMatch
          home={home}
          away={away}
          onFinish={(h, a) => {
            console.log("Final", h, a);
            setInMatch(false);
          }}
        />
      </div>
    );
  }

  if (launchingGameId) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-black mb-4">FIFA 2027</h2>
          {homeTeamId ? (
            <button
              onClick={() => {
                exitGame();
                setInMatch(true);
              }}
              className="btn-primary"
            >
              Kick Off {teamFor(homeTeamId)?.name}
            </button>
          ) : (
            <p className="text-ps-muted">
              Select a competition and team first.
            </p>
          )}
          <button onClick={exitGame} className="btn mt-3">
            Exit
          </button>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    if (currentPage === ("competitions" as any)) return <Competitions />;
    if (currentPage === ("teamselect" as any)) return <TeamSelect />;
    if (selectedGameId && currentPage === "library") return <GameDetail />;
    switch (currentPage) {
      case "home":
        return <Home />;
      case "library":
        return <Library />;
      case "trophies":
        return <Trophies />;
      case "settings":
        return <Settings />;
      case "profile":
        return <Profile />;
      default:
        return <Home />;
    }
  };

  return <Layout>{renderPage()}</Layout>;
}
