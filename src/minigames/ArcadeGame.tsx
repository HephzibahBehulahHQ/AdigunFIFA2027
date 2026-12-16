import { useEffect, useRef, useState } from "react";
import type { MiniGameProps } from "./registry";
type Mode = "runner" | "racing" | "shooter";
export default function ArcadeGame({
  mode,
  onTrophy,
  onExit,
}: MiniGameProps & { mode: Mode }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    keys = useRef(new Set<string>()),
    [round, setRound] = useState(0),
    [over, setOver] = useState(false),
    [score, setScore] = useState(0),
    [paused, setPaused] = useState(false);
  const pauseRef = useRef(false);
  pauseRef.current = paused;
  useEffect(() => {
    setOver(false);
    setScore(0);
    setPaused(false);
    const c = canvas.current!,
      ctx = c.getContext("2d")!,
      W = 960,
      H = 540;
    let raf = 0,
      last = performance.now(),
      time = 0,
      total = 0,
      speed = mode === "runner" ? 310 : mode === "racing" ? 270 : 120,
      dead = false,
      fired = false,
      next = 0.9,
      vy = 0,
      y = 0,
      jumps = 0,
      x = mode === "runner" ? 70 : W / 2,
      jumpWas = false,
      fireCooldown = 0,
      optionsWas = false;
    let items: { x: number; y: number; w: number; h: number }[] = [],
      bullets: { x: number; y: number }[] = [];
    const down = (e: KeyboardEvent) => {
      if ([" ", "ArrowLeft", "ArrowRight", "ArrowUp"].includes(e.key))
        e.preventDefault();
      keys.current.add(e.key);
      if (e.key === "Escape") onExit();
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key);
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    const blur = () => {
      keys.current.clear();
      setPaused(true);
    };
    addEventListener("blur", blur);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      let dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (document.hidden || pauseRef.current) dt = 0;
      let pad;
      try {
        pad = [...navigator.getGamepads()].find(Boolean);
      } catch {}
      if (pad?.buttons[1]?.pressed) {
        onExit();
        return;
      }
      const options = !!pad?.buttons[9]?.pressed;
      if (options && !optionsWas) setPaused((p) => !p);
      optionsWas = options;
      const left =
          keys.current.has("a") ||
          keys.current.has("ArrowLeft") ||
          (pad?.axes[0] || 0) < -0.2,
        right =
          keys.current.has("d") ||
          keys.current.has("ArrowRight") ||
          (pad?.axes[0] || 0) > 0.2,
        action =
          keys.current.has(" ") ||
          keys.current.has("w") ||
          keys.current.has("ArrowUp") ||
          !!pad?.buttons[0]?.pressed;
      if (!dead && dt) {
        time += dt;
        fireCooldown -= dt;
        if (mode === "runner") {
          if (action && !jumpWas && y === 0) {
            vy = -570;
            jumps++;
          }
          jumpWas = action;
          vy += 1550 * dt;
          y = Math.min(0, y + vy * dt);
          if (y === 0) vy = 0;
        } else {
          x = Math.max(
            35,
            Math.min(W - 35, x + ((right ? 1 : 0) - (left ? 1 : 0)) * 420 * dt),
          );
        }
        if (mode === "shooter" && action && fireCooldown <= 0) {
          bullets.push({ x, y: H - 72 });
          fireCooldown = 0.18;
        }
        next -= dt;
        if (next <= 0) {
          items.push(
            mode === "runner"
              ? { x: W + 40, y: H - 100, w: 28 + Math.random() * 22, h: 40 }
              : {
                  x: time < 2 ? W / 2 : 35 + Math.random() * (W - 70),
                  y: -50,
                  w: mode === "racing" ? 48 : 36,
                  h: mode === "racing" ? 74 : 36,
                },
          );
          next =
            mode === "runner"
              ? 1.2 + Math.random() * 0.7
              : mode === "racing"
                ? 0.55 + Math.random() * 0.5
                : 0.5 + Math.random() * 0.5;
        }
        speed += dt * (mode === "shooter" ? 1.5 : 3);
        for (const item of items) {
          if (mode === "runner") item.x -= speed * dt;
          else item.y += speed * dt;
        }
        for (const b of bullets) b.y -= 650 * dt;
        bullets = bullets.filter((b) => b.y > 0);
        if (mode === "shooter") {
          for (const b of bullets)
            for (const item of items)
              if (
                Math.abs(b.x - item.x) < item.w / 2 + 4 &&
                Math.abs(b.y - item.y) < item.h / 2 + 7
              ) {
                item.y = H + 100;
                b.y = -200;
                total += 100;
              }
        } else total += dt * 60;
        const py = mode === "runner" ? H - 80 + y : H - 60;
        for (const item of items) {
          if (mode === "runner") {
            if (item.x < x + 19 && item.x + item.w > x - 19 && py + 20 > item.y)
              dead = true;
          } else if (
            Math.abs(item.x - x) < (item.w + 35) / 2 &&
            Math.abs(item.y - py) < (item.h + 35) / 2
          )
            dead = true;
          if (mode === "shooter" && item.y > H + 30 && item.y < H + 90)
            dead = true;
        }
        items = items.filter((item) =>
          mode === "runner" ? item.x + item.w > 0 : item.y < H + 95,
        );
        if (
          !fired &&
          ((mode === "runner" && (total >= 300 || jumps >= 10)) ||
            (mode === "racing" && total >= 1000) ||
            (mode === "shooter" && total >= 300))
        ) {
          fired = true;
          onTrophy("__achievement");
        }
        if (dead) {
          setOver(true);
          setScore(Math.floor(total));
        } else setScore(Math.floor(total));
      }
      ctx.fillStyle = "#070e1b";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#22d3ee12";
      ctx.lineWidth = 1;
      for (let i = 0; i < 24; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 45, 0);
        ctx.lineTo(i * 45, H);
        ctx.stroke();
      }
      if (mode === "runner") {
        ctx.fillStyle = "#14283a";
        ctx.fillRect(0, H - 60, W, 60);
        ctx.fillStyle = "#22d3ee";
        ctx.fillRect(x - 19, H - 100 + y, 38, 40);
      } else if (mode === "racing") {
        ctx.strokeStyle = "#9fb7cc55";
        ctx.setLineDash([25, 25]);
        for (let i = 1; i < 5; i++) {
          ctx.beginPath();
          ctx.moveTo((i * W) / 5, 0);
          ctx.lineTo((i * W) / 5, H);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.fillStyle = "#22d3ee";
        ctx.fillRect(x - 20, H - 95, 40, 70);
        ctx.fillStyle = "#082338";
        ctx.fillRect(x - 15, H - 80, 30, 18);
      } else {
        ctx.fillStyle = "#22d3ee";
        ctx.beginPath();
        ctx.moveTo(x, H - 90);
        ctx.lineTo(x - 23, H - 40);
        ctx.lineTo(x + 23, H - 40);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#efc75d";
        for (const b of bullets) ctx.fillRect(b.x - 3, b.y - 8, 6, 16);
      }
      ctx.fillStyle = mode === "shooter" ? "#8b5cf6" : "#efc75d";
      for (const item of items)
        if (mode === "runner") ctx.fillRect(item.x, item.y, item.w, item.h);
        else {
          ctx.fillRect(
            item.x - item.w / 2,
            item.y - item.h / 2,
            item.w,
            item.h,
          );
          if (mode === "racing") {
            ctx.fillStyle = "#071119";
            ctx.fillRect(item.x - 15, item.y + 8, 30, 16);
            ctx.fillStyle = "#efc75d";
          }
        }
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 19px Arial";
      ctx.fillText("SCORE " + Math.floor(total), 24, 35);
      ctx.fillStyle = "#788da7";
      ctx.font = "10px Arial";
      ctx.fillText("ADIGUN GAMES / " + mode.toUpperCase(), 24, H - 20);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", blur);
      keys.current.clear();
    };
  }, [mode, round, onTrophy, onExit]);
  return (
    <div className="arcade-area">
      <div className="arcade-stage">
        <canvas
          ref={canvas}
          width="960"
          height="540"
          aria-label={`${mode} game canvas`}
        />
        {(over || paused) && (
          <div className="arcade-overlay">
            <h2>
              {over
                ? mode === "racing"
                  ? "End of the road."
                  : "Try another run."
                : "Game paused"}
            </h2>
            <p>Score: {score}</p>
            {over ? (
              <button
                className="primary"
                onClick={() => setRound((n) => n + 1)}
              >
                Retry
              </button>
            ) : (
              <button className="primary" onClick={() => setPaused(false)}>
                Resume
              </button>
            )}
            <button className="outline" onClick={onExit}>
              Exit game
            </button>
          </div>
        )}
      </div>
      <div className="arcade-buttons">
        {mode !== "runner" && (
          <button
            onPointerDown={() => keys.current.add("a")}
            onPointerUp={() => keys.current.delete("a")}
            onPointerLeave={() => keys.current.delete("a")}
            aria-label="Move left"
          >
            ←
          </button>
        )}
        {mode !== "racing" && (
          <button
            onPointerDown={() => keys.current.add(" ")}
            onPointerUp={() => keys.current.delete(" ")}
            onPointerLeave={() => keys.current.delete(" ")}
          >
            {mode === "runner" ? "Jump" : "Fire"}
          </button>
        )}
        {mode !== "runner" && (
          <button
            onPointerDown={() => keys.current.add("d")}
            onPointerUp={() => keys.current.delete("d")}
            onPointerLeave={() => keys.current.delete("d")}
            aria-label="Move right"
          >
            →
          </button>
        )}
        <button onClick={() => setPaused((p) => !p)}>
          {paused ? "Resume" : "Pause"}
        </button>
      </div>
    </div>
  );
}
