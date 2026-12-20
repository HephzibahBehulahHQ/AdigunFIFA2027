import { substitutionState } from "./substitutions.js";
export function createSubstitutionPanel(getMatch, onChange, t) {
  const section = document.getElementById("substitutions");
  const off = document.getElementById("sub-off"),
    on = document.getElementById("sub-on");
  const apply = document.getElementById("sub-apply"),
    status = document.getElementById("sub-status");
  let state,
    allowed = false;
  function incoming() {
    const match = getMatch(),
      outgoing = match.players[Number(off.value)];
    const previous = on.value;
    on.replaceChildren();
    for (const p of state.available[match.userTeam].filter(
      (p) => (p.role === "GK") === !!outgoing?.gk,
    ))
      on.add(new Option(`${p.name} · ${p.number} · ${p.role}`, p.id));
    if ([...on.options].some((o) => o.value === previous)) on.value = previous;
    apply.disabled = !allowed || !on.options.length;
    on.disabled = !on.options.length;
  }
  function refresh() {
    const match = getMatch();
    section.hidden = !match?.selection;
    if (section.hidden) return;
    try {
      state = substitutionState(match.selection, match.substitutions, {
        cards: match.cards,
        time: match.time,
        duration: match.duration,
      });
      const team = match.userTeam,
        previous = off.value;
      off.replaceChildren();
      for (const p of match.players.filter(
        (p) => !p.sentOff && p.team === team,
      ))
        off.add(
          new Option(
            `${p.name} · ${p.number}${p.gk ? " · GK" : ""}`,
            String(p.id),
          ),
        );
      if ([...off.options].some((o) => o.value === previous))
        off.value = previous;
      const sameWindow = match.substitutions.some(
        (e) =>
          e.team === team &&
          e.time === match.time &&
          e.half === match.half &&
          e.phase === match.phase,
      );
      const stageBlocked = ["extra-time", "penalties"].includes(
        match.selection.ucl?.stage,
      );
      allowed =
        !stageBlocked &&
        ["goal", "restart", "halftime"].includes(match.phase) &&
        state.counts[team] < 5 &&
        (match.phase === "halftime" || state.windows[team] < 3 || sameWindow);
      let reason = stageBlocked
        ? "Regulation lineup continuity is required before changes in this period"
        : !state.available[team].length
          ? "No eligible sourced substitutes are available."
          : allowed
            ? "Halftime does not use a substitution window."
            : "Changes require a stoppage and an available allowance.";
      status.textContent = `${state.counts[team]}/5 ${t("Changes")} · ${state.windows[team]}/3 ${t("Windows")} · ${t(reason)}`;
      incoming();
    } catch (error) {
      status.textContent = error.message;
      apply.disabled = true;
    }
  }
  off.onchange = incoming;
  apply.onclick = () => {
    try {
      const match = getMatch(),
        outgoing = match.players[Number(off.value)];
      match.substitute([
        { slot: outgoing.id % 11, outId: outgoing.externalId, inId: on.value },
      ]);
      onChange();
      refresh();
      apply.focus();
    } catch (error) {
      status.textContent = error.message;
    }
  };
  refresh();
  return { refresh };
}
