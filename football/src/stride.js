// Each supplied locomotion loop contains two steps. These cadence targets
// are animation tuning, not measured individual athlete performance.
export function stride(speed, height, previous) {
  if (speed <= 0.1) return { clip: "Idle_Loop", cycles: 0 };
  const walk = "Walk_Loop",
    jog = "Jog_Fwd_Loop";
  const running = speed > (previous === jog ? 2.3 : 2.6);
  const scale = Math.sqrt(1.8 / Math.min(2.2, Math.max(1.4, height || 1.8)));
  const steps = running
    ? Math.min(4.6, 2.3 + 0.21 * speed)
    : Math.min(2.65, Math.max(0.55, speed / 0.77));
  return { clip: running ? jog : walk, cycles: (steps * scale) / 2 };
}
