// Native simulation seconds: one second represents thirty football seconds.
export function periodSettings(selection) {
  if (selection?.ucl?.stage === "penalties")
    return { duration: 10000, offsetMinutes: 120, label: "PENALTIES" };
  return selection?.ucl?.stage === "extra-time"
    ? { duration: 60, offsetMinutes: 90, label: "EXTRA TIME" }
    : { duration: 180, offsetMinutes: 0, label: "FULL TIME" };
}
export function periodClock(time, selection) {
  const settings = periodSettings(selection);
  const seconds =
    Math.floor(Math.max(0, Math.min(time, settings.duration)) * 30) +
    settings.offsetMinutes * 60;
  return (
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0")
  );
}
