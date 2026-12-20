export function matchCommentary(event, match, selection) {
  const teams = [selection?.home?.name, selection?.away?.name];
  if (!teams.every(Boolean)) return null;
  const score = `${teams[0]} ${match.score[0]}, ${teams[1]} ${match.score[1]}.`;
  switch (event.type) {
    case "goal":
      return teams[event.team]
        ? `Goal for ${teams[event.team]}! ${score}`
        : null;
    case "halftime":
      return `The half-time whistle. ${score}`;
    case "fulltime":
      return `The final whistle. ${score}`;
    case "secondhalf":
      return "The second half is underway.";
    case "abandoned":
      return "The match is abandoned. Fewer than seven players remain.";
    case "foul":
      if (event.card)
        return (
          event.card.name +
          (event.card.reason
            ? " is sent off for denying an obvious goal-scoring opportunity. "
            : event.card.second
              ? " is sent off for a second yellow card. "
              : " receives a yellow card. ") +
          (event.penalty ? "Penalty kick." : "Free kick.")
        );
      return event.penalty
        ? "A foul. The referee awards a penalty kick."
        : "A foul. The referee awards a free kick.";
    case "restart":
      return event.label ? `${event.label}.` : null;
    case "save":
    case "receive": {
      const player = match.players.find((p) => p.id === event.player);
      if (!player?.name) return null;
      return event.type === "save"
        ? `${player.name} gathers the ball.`
        : `${player.name} takes possession.`;
    }
    default:
      return null;
  }
}

export function createMatchCommentator({
  button,
  status,
  volume,
  speech = globalThis.speechSynthesis,
  Utterance = globalThis.SpeechSynthesisUtterance,
  now = () => performance.now(),
}) {
  let enabled = false,
    voice = null,
    lastSpoken = -Infinity,
    disposed = false;
  function refresh() {
    if (disposed) return;
    voice =
      speech?.getVoices().find((v) => /^en(?:[-_]|$)/i.test(v.lang)) || null;
    if (!voice && enabled) {
      enabled = false;
      stop();
    }
    button.disabled = !voice || !Utterance;
    button.textContent = enabled
      ? "Disable English commentary"
      : "Enable English commentary";
    button.setAttribute("aria-pressed", String(enabled));
    status.textContent = voice
      ? `Browser voice: ${voice.name}. Commentary starts only when enabled.`
      : "No English speech voice is available in this browser.";
  }
  function stop() {
    speech?.cancel();
  }
  function toggle() {
    if (!voice || !Utterance) return;
    enabled = !enabled;
    stop();
    refresh();
  }
  button.addEventListener("click", toggle);
  speech?.addEventListener("voiceschanged", refresh);
  refresh();
  return {
    narrate(event, match, selection) {
      if (disposed || !enabled || !voice || !Utterance) return;
      const level = Math.max(0, Math.min(1, Number(volume()) || 0));
      if (!level) return stop();
      const text = matchCommentary(event, match, selection);
      if (!text) return;
      const priority = ["goal", "halftime", "fulltime"].includes(event.type);
      if (!priority && (speech.speaking || now() - lastSpoken < 5000)) return;
      try {
        if (priority) stop();
        const utterance = new Utterance(text);
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.volume = level;
        utterance.rate = 1.04;
        utterance.onerror = (error) => {
          if (disposed || ["canceled", "interrupted"].includes(error.error))
            return;
          enabled = false;
          refresh();
          status.textContent = `Speech unavailable: ${error.error}.`;
        };
        speech.speak(utterance);
        status.textContent = text;
        lastSpoken = now();
      } catch {
        enabled = false;
        refresh();
        status.textContent = "The browser could not start speech.";
      }
    },
    stop,
    diagnostics: () => ({
      enabled,
      available: !!voice,
      language: voice?.lang || null,
    }),
    dispose() {
      disposed = true;
      enabled = false;
      stop();
      button.removeEventListener("click", toggle);
      speech?.removeEventListener("voiceschanged", refresh);
    },
  };
}
