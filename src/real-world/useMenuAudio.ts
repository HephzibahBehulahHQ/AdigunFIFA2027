import { useCallback, useEffect, useRef } from "react";
export function useMenuAudio(volume: number) {
  const context = useRef<AudioContext | null>(null),
    level = useRef(volume);
  level.current = volume;
  const unlock = useCallback(() => {
    if (level.current <= 0) return;
    try {
      context.current ??= new AudioContext();
      if (context.current.state === "suspended") void context.current.resume();
    } catch {}
  }, []);
  useEffect(() => {
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      void context.current?.close();
    };
  }, [unlock]);
  return useCallback((kind: "focus" | "confirm" | "back") => {
    const ctx = context.current;
    if (!ctx || ctx.state !== "running" || level.current <= 0) return;
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(
      kind === "focus" ? 420 : kind === "back" ? 260 : 660,
      now,
    );
    oscillator.frequency.exponentialRampToValueAtTime(
      kind === "confirm" ? 880 : 320,
      now + 0.07,
    );
    gain.gain.setValueAtTime(0.035 * level.current, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(now + 0.12);
  }, []);
}
