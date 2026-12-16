import { shuffledPuzzle } from "../state.js";
import { useState, useEffect } from "react";
import { MiniGameProps } from "./registry";

// Real 15-puzzle
export default function PuzzleGame({ onTrophy, onExit }: MiniGameProps) {
  const [grid, setGrid] = useState<number[]>(() => shuffledPuzzle());
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  const isSolved = (g: number[]) =>
    g.every((v, i) => (i === 15 ? v === 0 : v === i + 1));

  const move = (idx: number) => {
    if (solved) return;
    const blank = grid.indexOf(0);
    const r1 = Math.floor(idx / 4),
      c1 = idx % 4;
    const r2 = Math.floor(blank / 4),
      c2 = blank % 4;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    const next = [...grid];
    [next[idx], next[blank]] = [next[blank], next[idx]];
    setGrid(next);
    setMoves((m) => m + 1);
    if (isSolved(next)) {
      setSolved(true);
      onTrophy("__solved");
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
      const blank = grid.indexOf(0);
      const r = Math.floor(blank / 4),
        c = blank % 4;
      if (e.key === "ArrowUp" && r < 3) move(blank + 4);
      if (e.key === "ArrowDown" && r > 0) move(blank - 4);
      if (e.key === "ArrowLeft" && c < 3) move(blank + 1);
      if (e.key === "ArrowRight" && c > 0) move(blank - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="flex flex-col items-center justify-center gap-4 p-5">
      <div className="grid grid-cols-4 gap-2 puzzle-grid">
        {grid.map((v, i) => (
          <button
            key={i}
            onClick={() => move(i)}
            className={`w-20 h-20 rounded-xl text-xl font-bold transition-all ${
              v === 0
                ? "bg-ps-panel2 cursor-default"
                : "bg-gradient-to-br from-ps-accent/40 to-ps-accent2/40 hover:from-ps-accent/60"
            }`}
          >
            {v || ""}
          </button>
        ))}
      </div>
      <div className="flex gap-4 text-sm text-ps-muted">
        <span>Moves: {moves}</span>
        {solved && (
          <span className="text-green-400">Solved in {moves} moves!</span>
        )}
      </div>
      <div className="flex gap-4">
        <button
          className="btn-primary"
          onClick={() => {
            setGrid(shuffledPuzzle());
            setMoves(0);
            setSolved(false);
          }}
        >
          New puzzle
        </button>
        <button onClick={onExit} className="btn-secondary">
          Exit (Esc)
        </button>
      </div>
    </div>
  );
}
