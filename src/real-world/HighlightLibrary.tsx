import { useEffect, useRef, useState } from "react";
import { filterHighlights, validateHighlights } from "./highlight-library.js";

export default function HighlightLibrary() {
  const [clips, setClips] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [mediaError, setMediaError] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    void fetch("/football/highlights/manifest.json", {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok)
          throw Error("The highlight catalogue could not be loaded.");
        return response.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) setClips(validateHighlights(data));
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted)
          setError(
            failure instanceof Error
              ? failure.message
              : "The highlight catalogue could not be loaded.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);
  const reset = () => {
    setSelected(null);
    setMediaError("");
    setPlaying(false);
    setSpeed(1);
  };
  const play = () => {
    const element = video.current;
    if (!element) return;
    if (!element.paused) element.pause();
    else
      void element
        .play()
        .catch(() =>
          setMediaError(
            "Playback could not start. Use the original recording link or try again.",
          ),
        );
  };
  const visible = filterHighlights(clips, query, year);
  const years = [...new Set(clips.map((clip) => clip.year))].sort(
    (a, b) => b - a,
  );
  return (
    <section
      className="highlight-library"
      aria-label="Licensed football highlights"
    >
      <p className="eyebrow">REAL MATCH RECORDINGS</p>
      <h2>From the stands.</h2>
      <p>
        Creator-licensed goals and celebrations from Samsunspor fixtures,
        2022–2026. Silent archive recordings; not live broadcasts or ADIGUN
        gameplay.
      </p>
      {loading ? (
        <p role="status">Loading licensed highlights…</p>
      ) : error ? (
        <div role="alert">
          <p>{error}</p>
          <button data-nav onClick={() => setAttempt((n) => n + 1)}>
            Retry highlights
          </button>
        </div>
      ) : (
        <>
          <div className="highlight-filters">
            <label>
              Search highlights
              <input
                aria-label="Search highlights"
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  reset();
                }}
                placeholder="Club, date or goal"
              />
            </label>
            <label>
              Archive year
              <select
                aria-label="Archive year"
                value={year}
                onChange={(event) => {
                  setYear(event.target.value);
                  reset();
                }}
              >
                <option value="">All years</option>
                {years.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <button
              data-nav
              aria-label="Next archive year"
              onClick={() => {
                const choices = ["", ...years.map(String)];
                setYear(choices[(choices.indexOf(year) + 1) % choices.length]);
                reset();
              }}
            >
              Year: {year || "All years"}
            </button>
            <button
              data-nav
              onClick={() => {
                setQuery("");
                setYear("");
                reset();
              }}
            >
              Clear filters
            </button>
          </div>
          <p aria-live="polite">
            {visible.length} of {clips.length} licensed clips
          </p>
          {selected && (
            <article
              className="highlight-player"
              aria-label="Selected highlight"
            >
              <h3>
                {selected.home} · {selected.away}
              </h3>
              <p>
                <time dateTime={selected.date}>{selected.date}</time> ·{" "}
                {selected.title}
              </p>
              <video
                key={selected.id}
                ref={video}
                src={selected.video}
                poster={selected.poster}
                controls
                autoPlay
                playsInline
                preload="metadata"
                aria-label={`${selected.home} against ${selected.away} archive recording`}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                onError={() =>
                  setMediaError(
                    "This recording could not be loaded. Retry playback or open its original source.",
                  )
                }
              />
              {mediaError && <p role="alert">{mediaError}</p>}
              <div className="highlight-playback">
                <button data-nav onClick={play}>
                  {playing ? "Pause highlight" : "Play highlight"}
                </button>
                <button
                  data-nav
                  onClick={() => {
                    if (video.current) {
                      video.current.currentTime = 0;
                      setMediaError("");
                      void video.current
                        .play()
                        .catch(() =>
                          setMediaError("Playback could not start."),
                        );
                    }
                  }}
                >
                  Replay highlight
                </button>
                <button
                  data-nav
                  onClick={() => {
                    if (video.current)
                      video.current.currentTime = Math.max(
                        0,
                        video.current.currentTime - 5,
                      );
                  }}
                >
                  Back 5 seconds
                </button>
                <button
                  data-nav
                  onClick={() => {
                    if (
                      video.current &&
                      Number.isFinite(video.current.duration)
                    )
                      video.current.currentTime = Math.min(
                        video.current.duration,
                        video.current.currentTime + 5,
                      );
                  }}
                >
                  Forward 5 seconds
                </button>
                <button
                  data-nav
                  onClick={() => {
                    const rate = speed === 1 ? 0.5 : 1;
                    if (video.current) video.current.playbackRate = rate;
                    setSpeed(rate);
                  }}
                >
                  Playback speed: {speed}×
                </button>
                <button
                  data-nav
                  onClick={() => {
                    setMediaError("");
                    video.current?.load();
                  }}
                >
                  Retry recording
                </button>
              </div>
              <p className="highlight-credit">
                By{" "}
                <a href={selected.authorUrl} target="_blank" rel="noreferrer">
                  {selected.author}
                </a>{" "}
                ·{" "}
                <a href={selected.sourcePage} target="_blank" rel="noreferrer">
                  Original recording
                </a>{" "}
                ·{" "}
                <a
                  href={`https://commons.wikimedia.org/w/index.php?oldid=${selected.sourceRevision}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Source declaration
                </a>{" "}
                ·{" "}
                <a href={selected.licenseUrl} target="_blank" rel="noreferrer">
                  {selected.license}
                </a>
              </p>
              <p className="highlight-credit">
                Silent adaptation; poster extracted from the same recording.
                Adapted recording and poster retain the same licence. No club,
                player or creator endorsement is implied.
              </p>
            </article>
          )}
          <div className="highlight-grid">
            {visible.map((clip: any) => (
              <button
                data-nav
                key={clip.id}
                className="highlight-card"
                aria-pressed={selected?.id === clip.id}
                onClick={() => {
                  reset();
                  setSelected(clip);
                }}
              >
                <img loading="lazy" src={clip.poster} alt="" />
                <strong>
                  {clip.home} · {clip.away}
                </strong>
                <span>
                  {clip.date} · {Math.round(clip.durationSeconds)}s
                </span>
                <span>{clip.title}</span>
              </button>
            ))}
          </div>
          {!visible.length && (
            <p>No licensed highlights match these filters.</p>
          )}
        </>
      )}
    </section>
  );
}
