export function createRecordedCrowd({
  button,
  status,
  volume,
  isPaused,
  AudioClass = globalThis.Audio,
  now = () => performance.now(),
}) {
  if (typeof AudioClass !== "function") {
    button.disabled = true;
    status.textContent = "Audio playback is unavailable in this browser.";
    return {
      sync() {},
      goal() {},
      dispose() {},
      diagnostics: () => ({
        enabled: false,
        supported: false,
        playing: false,
        currentTime: 0,
        readyState: 0,
        cheering: false,
      }),
    };
  }
  const ambience = new AudioClass("/football/audio/stadium-ambience.mp3"),
    cheer = new AudioClass("/football/audio/stadium-cheer.mp3");
  ambience.loop = true;
  ambience.preload = cheer.preload = "none";
  let enabled = false,
    disposed = false,
    pending = false,
    lastSync = -Infinity;
  const supported = !!ambience.canPlayType("audio/mpeg");
  function labels() {
    button.disabled = !supported;
    button.textContent = enabled
      ? "Disable stadium crowd"
      : "Enable stadium crowd";
    button.setAttribute("aria-pressed", String(enabled));
  }
  function stop() {
    ambience.pause();
    cheer.pause();
  }
  function failed(error) {
    if (disposed || error?.name === "AbortError") return;
    enabled = false;
    stop();
    labels();
    status.textContent =
      error?.name === "NotAllowedError"
        ? "Use Enable stadium crowd to allow browser audio."
        : "The stadium recording could not play. Retry with Enable stadium crowd.";
  }
  function sync(force = false) {
    if (disposed || (!force && now() - lastSync < 250)) return;
    lastSync = now();
    if (!enabled) return;
    const level = Math.max(0, Math.min(1, Number(volume()) || 0));
    if (isPaused() || !level) {
      stop();
      status.textContent = !level
        ? "Crowd muted by sound settings."
        : "Crowd paused with the match.";
      return;
    }
    ambience.volume = level * (cheer.paused ? 0.28 : 0.12);
    cheer.volume = level * 0.65;
    if (ambience.paused && !pending) {
      pending = true;
      status.textContent = "Loading stadium recording…";
      ambience
        .play()
        .then(() => {
          if (disposed || !enabled || isPaused()) return ambience.pause();
          status.textContent = "Stadium crowd playing.";
        })
        .catch(failed)
        .finally(() => {
          pending = false;
        });
    }
  }
  function toggle() {
    if (!supported) return;
    enabled = !enabled;
    labels();
    if (enabled) sync(true);
    else {
      stop();
      status.textContent = "Stadium crowd off.";
    }
  }
  const mediaError = () => failed(new Error("Recording unavailable"));
  ambience.addEventListener("error", mediaError);
  cheer.addEventListener("error", mediaError);
  button.addEventListener("click", toggle);
  labels();
  status.textContent = supported
    ? "Enable recorded stadium atmosphere, then resume play."
    : "MP3 playback is unavailable in this browser.";
  return {
    sync,
    goal() {
      if (!enabled || disposed || isPaused()) return;
      const level = Math.max(0, Math.min(1, Number(volume()) || 0));
      if (!level) return;
      try {
        cheer.pause();
        cheer.currentTime = 0;
        cheer.volume = level * 0.65;
        cheer.play().catch(failed);
      } catch (error) {
        failed(error);
      }
    },
    diagnostics: () => ({
      enabled,
      supported,
      playing: !ambience.paused && ambience.readyState >= 2,
      currentTime: ambience.currentTime,
      readyState: ambience.readyState,
      cheering: !cheer.paused,
    }),
    dispose() {
      disposed = true;
      enabled = false;
      stop();
      button.removeEventListener("click", toggle);
      ambience.removeEventListener("error", mediaError);
      cheer.removeEventListener("error", mediaError);
      for (const media of [ambience, cheer]) {
        media.removeAttribute("src");
        media.load();
      }
    },
  };
}
