import { useEffect, useRef, useState } from "react";
import { MatchEngine, createEngine } from "../football/engine";
import { updateAI } from "../football/ai";
import { updateRules, resetKickoff } from "../football/rules";
import { updateBall, PITCH } from "../football/physics";
import { renderMatch } from "../football/renderer";
import { Team, RosterPlayer } from "../football/types";
import { audio } from "../engine/audio";
import { gamepad } from "../engine/gamepad";

interface Props {
  home: Team;
  away: Team;
  onTrophy?: (id: string) => void;
  onFinish?: (homeScore: number, awayScore: number) => void;
}

export default function FootballMatch({
  home,
  away,
  onTrophy,
  onFinish,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<MatchEngine | null>(null);
  const [ui, setUi] = useState<any>({});
  const [commentary, setCommentary] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const pausedRef = useRef(false);

  useEffect(() => {
    const engine = createEngine(
      home,
      away,
      (text) => setCommentary((c) => [text, ...c].slice(0, 5)),
      (type, text) => {
        if (type === "goal") audio.play("trophy");
        if (type === "fulltime") {
          onFinish?.(engine.state.scoreHome, engine.state.scoreAway);
        }
        setCommentary((c) => [text, ...c].slice(0, 5));
      },
      (id) => onTrophy?.(id),
    );
    engineRef.current = engine;

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = true;
      if (e.key === "Escape") {
        setPaused((p) => !p);
        pausedRef.current = !pausedRef.current;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const unsubPad = gamepad.subscribe((btn, down) => {
      if (!down) return;
      if (btn === "cross") {
        engine.input.pass = true;
        setTimeout(() => (engine.input.pass = false), 100);
      }
      if (btn === "circle") {
        engine.input.shoot = true;
        setTimeout(() => (engine.input.shoot = false), 150);
      }
      if (btn === "square") {
        engine.input.tackle = true;
        setTimeout(() => (engine.input.tackle = false), 100);
      }
      if (btn === "options") {
        setPaused((p) => !p);
        pausedRef.current = !pausedRef.current;
      }
    });

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const e = engineRef.current!;

      if (!pausedRef.current) {
        const k = keysRef.current;
        e.input.up = !!(k["w"] || k["arrowup"]);
        e.input.down = !!(k["s"] || k["arrowdown"]);
        e.input.left = !!(k["a"] || k["arrowleft"]);
        e.input.right = !!(k["d"] || k["arrowright"]);
        e.input.sprint = !!k["shift"];
        if (k["j"] || k[" "]) {
          if (!e.input.pass) {
            import("../football/engine").then(({ passToNearestTeammate }) =>
              passToNearestTeammate(e, false),
            );
          }
          e.input.pass = true;
        } else e.input.pass = false;
        if (k["k"]) {
          e.input.shoot = true;
        } else if (e.input.shoot) {
          e.input.shoot = false;
        }

        const { updateControlledInput } = require("../football/engine");
        updateControlledInput(e, dt);
        updateAI(e, dt);
        updateBall(e.ball, dt);
        updateRules(e, dt);

        // update players position
        for (const p of [...e.homePlayers, ...e.awayPlayers]) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.x = Math.max(1.5, Math.min(PITCH.W - 1.5, p.x));
          p.y = Math.max(1.5, Math.min(PITCH.H - 1.5, p.y));
        }
      }

      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) renderMatch(ctx, e, now);

      setUi({
        scoreHome: e.state.scoreHome,
        scoreAway: e.state.scoreAway,
        clock: e.state.clock,
        phase: e.state.phase,
        controlledName: e.state.controlledPlayerId
          ? [...e.homePlayers, ...e.awayPlayers].find(
              (p) => p.data.id === e.state.controlledPlayerId,
            )?.data.name
          : "",
        controlledNumber: e.state.controlledPlayerId
          ? [...e.homePlayers, ...e.awayPlayers].find(
              (p) => p.data.id === e.state.controlledPlayerId,
            )?.data.number
          : "",
        shootPower: e.input.shootHeld,
      });

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      unsubPad();
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-black flex flex-col">
      <div className="relative flex-1 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={PITCH.W * 12}
          height={PITCH.H * 12}
          className="max-w-full max-h-full rounded-lg shadow-2xl"
        />

        {/* Scoreboard */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur-md rounded-2xl px-6 py-3 border border-white/10 flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">{home.short}</span>
            <div
              className="w-6 h-6 rounded"
              style={{ background: home.badgeColors[0] }}
            />
          </div>
          <div className="text-3xl font-black tabular-nums">
            {ui.scoreHome ?? 0} : {ui.scoreAway ?? 0}
          </div>
          <div className="flex items-center gap-2">
            <div
              className="w-6 h-6 rounded"
              style={{ background: away.badgeColors[0] }}
            />
            <span className="text-sm font-bold">{away.short}</span>
          </div>
          <div className="text-sm text-ps-muted font-mono">
            {String(Math.floor((ui.clock ?? 0) / 60)).padStart(2, "0")}:
            {String(Math.floor((ui.clock ?? 0) % 60)).padStart(2, "0")}
          </div>
        </div>

        {/* Pause */}
        <button
          onClick={() => {
            setPaused((p) => !p);
            pausedRef.current = !pausedRef.current;
          }}
          className="absolute top-4 right-4 px-4 py-2 rounded-lg bg-black/80 border border-white/10 text-sm"
        >
          {paused ? "▶" : "⏸"}
        </button>

        {/* Kickoff banner */}
        {ui.phase === "kickoff" && (
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 bg-black/80 px-8 py-3 rounded-lg border-l-4 border-ps-accent text-lg font-bold tracking-widest">
            KICK OFF
          </div>
        )}
        {ui.phase === "goal" && (
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-black/80 px-8 py-3 rounded-lg border-l-4 border-ps-gold text-2xl font-black tracking-widest animate-pulse">
            GOAL!
          </div>
        )}
        {ui.phase === "halftime" && (
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-black/80 px-8 py-3 rounded-lg border-l-4 border-white text-2xl font-black tracking-widest">
            HALF TIME
          </div>
        )}
        {ui.phase === "fulltime" && (
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-black/80 px-8 py-3 rounded-lg border-l-4 border-ps-gold text-2xl font-black tracking-widest">
            FULL TIME
          </div>
        )}

        {/* In control */}
        <div className="absolute bottom-4 left-4 bg-black/80 backdrop-blur-md rounded-2xl px-4 py-3 border-l-4 border-ps-accent w-56">
          <div className="text-[10px] tracking-widest text-ps-muted">
            IN CONTROL
          </div>
          <div className="text-lg font-bold">
            {ui.controlledName} · {ui.controlledNumber}
          </div>
          <div className="text-[10px] tracking-widest text-ps-muted">
            KEYBOARD / TOUCH
          </div>
          <div className="mt-2">
            <div className="text-[10px] tracking-widest text-ps-muted mb-1">
              SHOT POWER
            </div>
            <div className="h-1.5 rounded-full bg-ps-panel2 overflow-hidden">
              <div
                className="h-full bg-ps-accent"
                style={{ width: `${(ui.shootPower ?? 0) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Commentary */}
        <div className="absolute bottom-4 left-64 right-64 bg-black/70 rounded-xl p-2 space-y-1">
          {commentary.map((c, i) => (
            <div
              key={i}
              className={`text-xs ${i === 0 ? "text-ps-accent font-semibold" : "text-ps-muted"}`}
            >
              {c}
            </div>
          ))}
        </div>

        {/* Controls hint */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] text-ps-muted tracking-widest">
          WASD MOVE · SHIFT SPRINT · J PASS · K HOLD / RELEASE SHOT · L LOB ·
          SPACE TACKLE
        </div>
      </div>
    </div>
  );
}
