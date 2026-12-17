// Standard Gamepad mapping; elapsed-time repeat keeps navigation independent of FPS.
export function menuGamepad(pad, previous = {}, state = {}, now = 0) {
  const pressed = (i) => !!pad.buttons[i]?.pressed;
  if (pressed(1) && !previous[1])
    return { commands: ["back"], state: { direction: "", last: now } };
  if (pressed(0) && !previous[0])
    return { commands: ["confirm"], state: { direction: "", last: now } };
  let direction =
    [
      [12, "previous"],
      [13, "next"],
      [14, "decrement"],
      [15, "increment"],
    ].find(([i]) => pressed(i))?.[1] || "";
  if (!direction) {
    const [x = 0, y = 0] = pad.axes || [];
    if (Math.abs(y) > 0.55 && Math.abs(y) >= Math.abs(x))
      direction = y > 0 ? "next" : "previous";
    else if (Math.abs(x) > 0.55) direction = x > 0 ? "increment" : "decrement";
  }
  if (!direction)
    return { commands: [], state: { direction: "", last: state.last ?? now } };
  if (direction !== state.direction || now - (state.last ?? -Infinity) >= 180)
    return { commands: [direction], state: { direction, last: now } };
  return { commands: [], state };
}
