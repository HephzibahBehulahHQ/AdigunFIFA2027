export function readXRInput(sources, previous = {}, paused = false) {
  const hands = Object.fromEntries(
    [...sources]
      .filter((s) => ["left", "right"].includes(s.handedness) && s.gamepad)
      .map((s) => [s.handedness, s.gamepad]),
  );
  const axis = (value) =>
    Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
  const state = {},
    actions = [];
  const pressed = (hand, index) => {
    const key = hand + ":" + index;
    state[key] = !!hands[hand]?.buttons[index]?.pressed;
    return state[key];
  };
  const edge = (hand, index, action) => {
    if (pressed(hand, index) && !previous[hand + ":" + index])
      actions.push(action);
  };
  const menuButton = (hand) =>
    (hands[hand]?.buttons.length || 0) > 5
      ? 5
      : (hands[hand]?.buttons.length || 0) > 3
        ? 3
        : 2;
  edge("left", menuButton("left"), "pause");
  edge("right", menuButton("right"), paused ? "exit" : "tackle");
  edge("left", 0, "switch");
  edge("left", 4, "lob");
  edge("right", 1, "pass");
  edge("right", 4, "through");
  const shooting = pressed("right", 0),
    sprint = pressed("left", 1);
  const axes = hands.left?.axes || [],
    turnAxes = hands.right?.axes || [];
  const x = axes.length >= 2 ? axis(axes.at(-2)) : 0,
    z = axes.length >= 2 ? axis(axes.at(-1)) : 0;
  const turnX = turnAxes.length >= 2 ? axis(turnAxes.at(-2)) : 0;
  state.turnHeld = Math.abs(turnX) > (previous.turnHeld ? 0.3 : 0.7);
  return {
    x: Math.abs(x) > 0.15 ? x : 0,
    z: Math.abs(z) > 0.15 ? z : 0,
    sprint,
    shooting,
    actions:
      paused && actions.includes("exit")
        ? ["exit"]
        : actions.includes("pause")
          ? ["pause"]
          : paused
            ? []
            : actions,
    turn:
      !paused && state.turnHeld && !previous.turnHeld ? Math.sign(turnX) : 0,
    state,
  };
}
