import NativeProjects from "./account/NativeProjects";
import AccountProfile from "./account/AccountProfile";
import { accountsEnabled, ownerStorage, ownerFence } from "./account/owner.js";
import { loadSeason, saveSeason } from "./ucl/store.js";
import { applySeasonMatch } from "./ucl/match-bridge.js";
import OpeningMenu from "./real-world/OpeningMenu";
import MatchBackdrop from "./real-world/MatchBackdrop";
import { useMenuAudio } from "./real-world/useMenuAudio";
import {
  ACTIVE_MATCH_KEY,
  readActiveMatch,
  validateMatchSave,
} from "../football/src/saves.js";
import WorldFootball from "./real-world/WorldFootball";
import { validateSelection } from "../server/football-provider.mjs";
import {
  languages,
  translate,
  getPreferences,
  setPreferences,
} from "./locale.js";
import {
  useState,
  useEffect,
  useRef,
  useCallback,
  lazy,
  Suspense,
} from "react";
import {
  Play,
  Gamepad2,
  Grid2X2,
  Trophy,
  Settings,
  ArrowUpRight,
  Volume2,
  VolumeX,
  ChevronLeft,
  Download,
  Upload,
  Check,
  Wifi,
  WifiOff,
  Search,
  Clock,
  User,
  Flag,
  LogOut,
} from "lucide-react";
import { freshSave, loadSave, validateSave, SAVE_KEY } from "./state.js";
const Runner = lazy(() => import("./minigames/RunnerGame"));
const Puzzle = lazy(() => import("./minigames/PuzzleGame"));
const Racing = lazy(() => import("./minigames/RacingGame"));
const Shooter = lazy(() => import("./minigames/ShooterGame"));
const games = [
  {
    id: "football",
    title: "ADIGUNFIFA2027",
    tag: "THE BEAUTIFUL GAME",
    genre: "Sport",
    number: "01",
    desc: "Your club. Your moment. Original 11v11 football under the floodlights.",
    color: "#22d3ee",
    symbol: "◉",
    achievement: "Win a full football match",
    controls:
      "WASD move · Shift sprint · J pass · hold K to shoot · L lob · I through · Q switch · Space tackle · F skill · E curve",
  },
  {
    id: "runner",
    title: "NIGHT RUN",
    tag: "CHASE THE HORIZON",
    genre: "Arcade",
    number: "02",
    desc: "Find your rhythm. Jump the obstacles and chase 300 points.",
    color: "#8b5cf6",
    symbol: "↗",
    achievement: "Score 300 points or jump ten times",
    controls: "Space / W / ↑ to jump",
  },
  {
    id: "puzzle",
    title: "SHIFT / 15",
    tag: "ONE MOVE AHEAD",
    genre: "Puzzle",
    number: "03",
    desc: "Fifteen tiles. One empty space. A solvable puzzle, every time.",
    color: "#f59e0b",
    symbol: "▦",
    achievement: "Solve the fifteen-tile puzzle",
    controls: "Click or tap a tile beside the empty space",
  },
  {
    id: "racing",
    title: "APEX DRIVE",
    tag: "OWN YOUR LANE",
    genre: "Racing",
    number: "04",
    desc: "Read the traffic. Change lanes. Keep your run alive.",
    color: "#67e8f9",
    symbol: "〰",
    achievement: "Reach 1,000 driving points",
    controls: "A / D or ← / → to change lane",
  },
  {
    id: "shooter",
    title: "ORBIT GUARD",
    tag: "HOLD THE LINE",
    genre: "Action",
    number: "05",
    desc: "Defend your orbit in an original arcade space shooter.",
    color: "#fb7185",
    symbol: "✧",
    achievement: "Score 300 points",
    controls: "A / D or ← / → to move · Space to fire",
  },
];
const components = {
  runner: Runner,
  puzzle: Puzzle,
  racing: Racing,
  shooter: Shooter,
};
function CompanyLinks() {
  return (
    <details className="company-links">
      <summary>Company ↗</summary>
      <div>
        <a href="https://hephzibahbehulah.com/brands/elektroniker">
          ⚡ Elektroniker
        </a>
        <a href="https://hephzibahbehulah.com/brands/trading">📈 Trading</a>
        <a href="https://hephzibahbehulah.com/brands/ai">🤖 AI</a>
        <a href="https://hephzibahbehulah.com/brands/evangelist">
          ✝️ Evangelist
        </a>
        <a href="https://hephzibahbehulah.com/brands/politics">🏛️ Politics</a>
        <a href="https://hephzibahbehulah.com/contact">Contact</a>
        <a href="https://github.com/HephzibahBehulah">GitHub</a>
        <a href="https://www.linkedin.com/in/isaacoluwoleadigun/">LinkedIn</a>
      </div>
    </details>
  );
}
function Brand() {
  return (
    <a
      className="brand"
      aria-label="Hephzibah Behulah"
      href="https://hephzibahbehulah.com/"
      target="_blank"
      rel="noreferrer"
    >
      <img src="/brand/hephzibah-behulah-banner.jpg" alt="Hephzibah Behulah" />
    </a>
  );
}
export default function App({
  guest = false,
  onGuestSnapshot,
}: { guest?: boolean; onGuestSnapshot?: (snapshot: any) => void } = {}) {
  const [localStorage] = useState(() => ownerStorage(window.localStorage));
  const [sessionStorage] = useState(() => ownerStorage(window.sessionStorage));
  const [identityFence] = useState(ownerFence);
  const [initial] = useState(() => loadSave(localStorage)),
    [save, setSave] = useState<any>(initial.save),
    [notice, setNotice] = useState(initial.error || ""),
    [screen, setScreen] = useState(location.hash ? "console" : "landing"),
    [page, setPage] = useState(
      location.hash === "#profile"
        ? "profile"
        : location.hash === "#competitions"
          ? "competitions"
          : "home",
    ),
    [selected, setSelected] = useState("football"),
    [playing, setPlaying] = useState<string | null>(null),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState("All"),
    [online, setOnline] = useState(navigator.onLine),
    [pad, setPad] = useState(""),
    [now, setNow] = useState(new Date()),
    [difficulty, setDifficulty] = useState("normal"),
    [training, setTraining] = useState(false),
    [launchToken, setLaunchToken] = useState(0);
  const [prefs, setPrefs] = useState(getPreferences);
  const [activeMatch, setActiveMatch] = useState(() =>
    readActiveMatch(localStorage),
  );
  useEffect(() => {
    if (guest) onGuestSnapshot?.({ ...save, activeMatch });
  }, [guest, save, activeMatch, onGuestSnapshot]);
  const [resumeMatch, setResumeMatch] = useState(false);
  const [manualSave, setManualSave] = useState(false);
  const pendingExit = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitDestination = useRef<"profile" | null>(null);
  const menuSound = useMenuAudio(save.volume);
  useEffect(() => {
    const update = (e: StorageEvent) => {
      if (e.key === identityFence.prefix + ACTIVE_MATCH_KEY)
        setActiveMatch(readActiveMatch(localStorage));
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);
  const t = (text: string) => translate(text, prefs.language);
  useEffect(() => setPreferences(prefs), [prefs]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === "adigunfifa2027:preferences")
        setPrefs(getPreferences());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const preferences = (
    <div className="preferences">
      <select
        aria-label="Language"
        value={prefs.language}
        onChange={(e) => setPrefs((p) => ({ ...p, language: e.target.value }))}
      >
        {Object.entries(languages).map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      <button
        data-nav
        aria-label="Switch theme"
        onClick={() =>
          setPrefs((p) => ({
            ...p,
            theme: p.theme === "dark" ? "light" : "dark",
          }))
        }
      >
        {t(prefs.theme === "dark" ? "Daylight" : "Night")}
      </button>
    </div>
  );
  const file = useRef<HTMLInputElement>(null),
    saveRef = useRef(save),
    started = useRef(0),
    lastPad = useRef<Record<number, boolean>>({}),
    activeRef = useRef(playing);
  saveRef.current = save;
  activeRef.current = playing;
  const notify = useCallback((text: string) => setNotice(text), []);
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      notify("Storage unavailable. Export your save before leaving.");
    }
  }, [save]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 6500);
    return () => clearTimeout(t);
  }, [notice]);
  const finishTime = useCallback(() => {
    const id = activeRef.current;
    if (!id || !started.current) return;
    const seconds = (Date.now() - started.current) / 1000;
    started.current = Date.now();
    setSave((s: any) => ({
      ...s,
      minutes: { ...s.minutes, [id]: (s.minutes[id] || 0) + seconds / 60 },
    }));
  }, []);
  const finishExit = useCallback(() => {
    if (pendingExit.current) clearTimeout(pendingExit.current);
    pendingExit.current = null;
    const destination = exitDestination.current;
    exitDestination.current = null;
    finishTime();
    setPlaying(null);
    started.current = 0;
    setActiveMatch(readActiveMatch(localStorage));
    if (destination === "profile") {
      setScreen("console");
      setPage("profile");
    }
  }, [finishTime]);
  const exit = useCallback(
    (destination: unknown = null) => {
      exitDestination.current = destination === "profile" ? "profile" : null;
      if (pendingExit.current) clearTimeout(pendingExit.current);
      const frame = document.querySelector<HTMLIFrameElement>(".match-frame");
      if (activeRef.current === "football" && frame?.contentWindow) {
        frame.contentWindow.postMessage(
          { type: "adigun-save-before-exit" },
          location.origin,
        );
        pendingExit.current = setTimeout(finishExit, 700);
      } else finishExit();
    },
    [finishExit],
  );
  const award = useCallback(
    (id: string) => {
      setSave((s: any) =>
        s.trophies.includes(id) ? s : { ...s, trophies: [...s.trophies, id] },
      );
      notify("Achievement unlocked · " + games.find((g) => g.id === id)?.title);
    },
    [notify],
  );
  const launch = useCallback((id: string) => {
    if (id === "football") {
      setScreen("console");
      setPage("competitions");
      return;
    }
    started.current = Date.now();
    setPlaying(id);
    setLaunchToken((n) => n + 1);
  }, []);
  const launchRealMatch = useCallback(
    (selection: any) => {
      try {
        validateSelection(selection);
        sessionStorage.setItem(
          "adigunfifa2027:real-match",
          JSON.stringify(selection),
        );
        setResumeMatch(false);
        setTraining(!!selection.training);
        started.current = Date.now();
        setPlaying("football");
        setLaunchToken((n) => n + 1);
      } catch (e: any) {
        notify(e.message);
      }
    },
    [notify],
  );
  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    addEventListener("online", on);
    addEventListener("offline", on);
    const clock = setInterval(() => setNow(new Date()), 1000);
    return () => {
      removeEventListener("online", on);
      removeEventListener("offline", on);
      clearInterval(clock);
    };
  }, []);
  useEffect(() => {
    const t = setInterval(() => {
      let p;
      try {
        p = [...navigator.getGamepads()].find(Boolean);
      } catch {}
      setPad(p ? "Controller connected" : "");
      if (!p || playing) return;
      const links = Array.from(
        document.querySelectorAll<HTMLButtonElement>(
          screen === "landing"
            ? ".opening-menu button[data-nav]:not(:disabled), .opening-submenu button[data-nav]:not(:disabled)"
            : "button[data-nav]:not(:disabled)",
        ),
      );
      let idx = links.indexOf(document.activeElement as HTMLButtonElement);
      for (const n of [12, 13, 14, 15, 0, 1, 9]) {
        const pressed = p.buttons[n]?.pressed;
        if (pressed && !lastPad.current[n]) {
          if ([12, 14].includes(n)) {
            idx = (idx - 1 + links.length) % links.length;
            links[idx]?.focus();
          }
          if ([13, 15].includes(n)) {
            idx = (idx + 1) % links.length;
            links[idx]?.focus();
          }
          if (n === 0) {
            const active = document.activeElement as HTMLElement;
            if (screen === "landing" && active === document.body)
              document
                .querySelector<HTMLButtonElement>(
                  ".opening-option.selected:not(:disabled)",
                )
                ?.click();
            else active?.click();
          }
          if (n === 1) {
            if (screen === "landing") {
              window.dispatchEvent(new Event("adigun-menu-back"));
              return;
            }
            setPage("home");
          }
          if (n === 9) {
            if (screen === "landing")
              window.dispatchEvent(new Event("adigun-menu-settings"));
            else setPage("settings");
          }
        }
        lastPad.current[n] = !!pressed;
      }
    }, 80);
    return () => clearInterval(t);
  }, [playing, screen]);
  useEffect(() => {
    const e = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        if (playing && playing !== "football") exit();
        else if (page !== "home") setPage("home");
      }
      if (
        screen === "landing" &&
        !playing &&
        ev.key === "Enter" &&
        (document.activeElement === document.body ||
          document.activeElement === document.documentElement)
      ) {
        document
          .querySelector<HTMLButtonElement>(
            ".opening-option.selected:not(:disabled)",
          )
          ?.click();
        return;
      }
      if (
        playing ||
        ["INPUT", "SELECT", "VIDEO"].includes(
          (ev.target as HTMLElement)?.tagName,
        )
      )
        return;
      if (
        ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(ev.key)
      ) {
        const els = [
          ...document.querySelectorAll<HTMLButtonElement>(
            screen === "landing"
              ? ".opening-menu button[data-nav]:not(:disabled), .opening-submenu button[data-nav]:not(:disabled)"
              : "button[data-nav]:not(:disabled)",
          ),
        ];
        const index = els.indexOf(document.activeElement as HTMLButtonElement);
        const next =
          (index +
            (["ArrowLeft", "ArrowUp"].includes(ev.key) ? -1 : 1) +
            els.length) %
          els.length;
        els[next]?.focus();
        ev.preventDefault();
      }
    };
    addEventListener("keydown", e);
    return () => removeEventListener("keydown", e);
  }, [playing, page, exit, screen]);
  useEffect(() => {
    const handle = (e: MessageEvent) => {
      if (
        e.origin !== location.origin ||
        e.source !==
          document.querySelector<HTMLIFrameElement>(".match-frame")
            ?.contentWindow
      )
        return;
      if (e.data?.type === "adigun-request-exit") {
        exit();
        return;
      }
      if (e.data?.type === "adigun-exit-ready") {
        if (pendingExit.current) finishExit();
        return;
      }
      if (e.data?.type === "adigun-open-profile") {
        exit("profile");
        return;
      }
      if (e.data?.type !== "adigun-match-result") return;
      const r = e.data.record;
      try {
        validateSave({ ...saveRef.current, career: [r] });
      } catch {
        return;
      }
      if (r.ucl) {
        void (async () => {
          try {
            const current = await loadSeason(r.ucl.seasonId);
            if (!current) throw Error("The UEFA season save is missing.");
            const next = applySeasonMatch(current, r.ucl, r);
            await saveSeason(next, { expectedRevision: current.revision });
            notify("UEFA match result saved to your season.");
          } catch (error: any) {
            notify(error.message);
          }
        })();
      }
      setSave((s: any) => ({ ...s, career: [...s.career.slice(-199), r] }));
      if (r.controlledTeam === 1 ? r.away > r.home : r.home > r.away)
        award("football");
      notify(
        `Full time · ${r.homeName || "Home"} ${r.home} — ${r.away} ${r.awayName || "Away"} · Match saved`,
      );
    };
    addEventListener("message", handle);
    const t = setInterval(finishTime, 15000);
    const flush = () => finishTime();
    addEventListener("pagehide", flush);
    return () => {
      removeEventListener("message", handle);
      removeEventListener("pagehide", flush);
      clearInterval(t);
    };
  }, [award, finishTime, notify, exit, finishExit]);
  function exportSave() {
    finishTime();
    if (accountsEnabled) {
      setManualSave(true);
      return;
    }
    const blob = new Blob(
        [
          JSON.stringify(
            { ...saveRef.current, activeMatch: readActiveMatch(localStorage) },
            null,
            2,
          ),
        ],
        {
          type: "application/json",
        },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "adigunfifa2027-save.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    notify("Save exported to your downloads.");
  }
  async function importSave(f?: File) {
    if (!f) return;
    try {
      if (f.size > 1000000) throw Error();
      const parsed = JSON.parse(await f.text());
      identityFence.assert();
      const valid = validateSave(parsed);
      if (valid.project)
        valid.project = { ...valid.project, destination: "file", revision: 0 };
      if (parsed.activeMatch) validateMatchSave(parsed.activeMatch);
      if (parsed.activeMatch)
        localStorage.setItem(
          ACTIVE_MATCH_KEY,
          JSON.stringify(parsed.activeMatch),
        );
      setActiveMatch(readActiveMatch(localStorage));
      setSave(valid);
      notify("Save restored successfully.");
    } catch {
      notify("Invalid save file. Your existing progress is unchanged.");
    }
    if (file.current) file.current.value = "";
  }
  const continueMatch = () => {
    const saved = readActiveMatch(localStorage);
    if (!saved) {
      notify("No valid unfinished match is available.");
      return;
    }
    sessionStorage.setItem(
      "adigunfifa2027:real-match",
      JSON.stringify(saved.selection),
    );
    setTraining(saved.training);
    setDifficulty(saved.difficulty);
    setResumeMatch(true);
    started.current = Date.now();
    setPlaying("football");
    setLaunchToken((n) => n + 1);
  };
  const arcadeAward = useCallback(() => {
    if (activeRef.current) award(activeRef.current);
  }, [award]);
  const game = games.find((g) => g.id === selected)!,
    active = games.find((g) => g.id === playing),
    Mini =
      playing && playing !== "football"
        ? components[playing as keyof typeof components]
        : null;
  const totalMinutes = Object.values(save.minutes).reduce(
    (a: any, b: any) => a + b,
    0,
  ) as number;
  return (
    <div className={"console " + (screen === "landing" ? "on-landing" : "")}>
      {!playing && <MatchBackdrop />}
      {screen === "landing" && !playing ? (
        <section className="landing" aria-label="Welcome to ADIGUNFIFA2027">
          <header>
            <Brand />
            {preferences}
          </header>
          <div className="hero">
            <div className="eyebrow">
              <span /> ORIGINAL FOOTBALL. YOUR CONSOLE.
            </div>
            <div className="wordmark">
              ADIGUN
              <span>
                FIFA<span className="year">2027</span>
                <em>™</em>
              </span>
            </div>
            <h1>{t("The pitch is yours.")}</h1>
            <p>
              {t("Under the lights. Beyond the ordinary.")}
              <br />
              {t("Step into your own world of play.")}
            </p>
            <div className="hero-meta">
              <span>
                <b>11v11</b> ORIGINAL FOOTBALL
              </span>
              <span>
                <b>CLUB / COUNTRY</b> YOUR CHOICE
              </span>
              <span>
                <Gamepad2 size={21} />
                <small>
                  KEYBOARD · TOUCH
                  <br />
                  COMPATIBLE GAMEPADS
                </small>
              </span>
            </div>
          </div>
          <OpeningMenu
            language={prefs.language}
            volume={save.volume}
            setVolume={(volume) =>
              setSave((state: any) => ({ ...state, volume }))
            }
            sound={menuSound}
            onLaunch={launchRealMatch}
            canContinue={!!activeMatch}
            onContinue={continueMatch}
            settingsContent={
              <section className="opening-settings">
                <p className="eyebrow">YOUR CONSOLE. YOUR PREFERENCES.</p>
                <h2>{t("Console settings.")}</h2>
                <label>
                  {t("Player name")}
                  <input
                    aria-label="Player name"
                    value={save.name}
                    maxLength={28}
                    onChange={(e) =>
                      setSave((state: any) => ({
                        ...state,
                        name: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  {t("Audio volume")} · {Math.round(save.volume * 100)}%
                  <input
                    aria-label="Audio volume"
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={save.volume}
                    onChange={(e) =>
                      setSave((state: any) => ({
                        ...state,
                        volume: Number(e.target.value),
                      }))
                    }
                  />
                </label>
                <label>
                  {t("Graphics")}
                  <select
                    aria-label="Graphics"
                    value={save.quality}
                    onChange={(e) =>
                      setSave((state: any) => ({
                        ...state,
                        quality: e.target.value,
                      }))
                    }
                  >
                    <option value="balanced">Balanced</option>
                    <option value="high">High</option>
                  </select>
                </label>
                <label>
                  {t("Controller vibration")}
                  <input
                    aria-label="Controller vibration"
                    type="checkbox"
                    checked={save.vibration}
                    onChange={(e) =>
                      setSave((state: any) => ({
                        ...state,
                        vibration: e.target.checked,
                      }))
                    }
                  />
                </label>
                <p>
                  Language and appearance stay available in the opening header.
                  Sound begins after your first click, touch or keypress.
                </p>
              </section>
            }
            savesContent={
              <section className="opening-settings">
                <p className="eyebrow">YOUR MATCHDAYS, KEPT WITH YOU.</p>
                <h2>{t("Your save data")}</h2>
                <p>
                  {activeMatch
                    ? `${activeMatch.selection.home.name} vs ${activeMatch.selection.away.name} · unfinished match saved`
                    : "No unfinished match is saved yet."}
                </p>
                <p>
                  {save.career.length} completed matches ·{" "}
                  {save.trophies.length} earned achievements
                </p>
                <div className="hero-actions">
                  <button data-nav className="primary" onClick={exportSave}>
                    {t(accountsEnabled ? "Save game progress" : "Export save")}
                  </button>
                  <button
                    data-nav
                    className="outline"
                    onClick={() => file.current?.click()}
                  >
                    {t("Import save")}
                  </button>
                </div>
                <input
                  hidden
                  ref={file}
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => importSave(e.target.files?.[0])}
                />
                <p>
                  Actual local saves only. No account or cloud sync is
                  connected.
                </p>
              </section>
            }
          />
          <footer>
            <CompanyLinks />
            <span>
              HEPHZIBAH BEHULAH <b>/</b> ADIGUN GAMES
            </span>
            <a
              className="match-footage-credit"
              href="/licenses/match-footage.html"
              target="_blank"
              rel="noreferrer"
            >
              REAL MATCH FOOTAGE · CREDITS
            </a>
            <button
              data-nav
              onClick={() => {
                setScreen("console");
                setPage("home");
              }}
            >
              {t("Open Studio ↗")}
            </button>
          </footer>
        </section>
      ) : !playing ? (
        <div className="dashboard">
          <header className="console-header">
            <Brand />
            <CompanyLinks />
            <span className="product-name">
              ADIGUN<span>FIFA2027</span>
            </span>
            {preferences}
            <div className="system-status">
              <span title="Browser connectivity; no online multiplayer">
                {online ? <Wifi size={16} /> : <WifiOff size={16} />}
              </span>
              {pad && <Gamepad2 size={17} />}
              <time>
                {now.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
              <button
                data-nav
                className="avatar"
                onClick={() => setPage("profile")}
                aria-label="Player profile"
              >
                {save.name.slice(0, 1).toUpperCase()}
              </button>
            </div>
          </header>
          <nav aria-label="Console navigation">
            {[
              ["home", Play, "Play"],
              ["library", Grid2X2, "Game library"],
              ["competitions", Flag, "Competitions"],
              ["trophies", Trophy, "Achievements"],
              ["settings", Settings, "Settings"],
            ].map(([id, Icon, label]) => {
              const I = Icon as typeof Play;
              return (
                <button
                  data-nav
                  key={id as string}
                  className={page === id ? "active" : ""}
                  onClick={() => setPage(id as string)}
                >
                  <I size={17} />
                  {t(label as string)}
                </button>
              );
            })}
            <button
              data-nav
              className="back-landing"
              onClick={() => setScreen("landing")}
            >
              ← Landing
            </button>
          </nav>
          <main>
            {page === "competitions" && (
              <WorldFootball onLaunch={launchRealMatch} />
            )}
            {page === "home" && (
              <>
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">
                      WELCOME BACK, {save.name.toUpperCase()}
                    </div>
                    <h1>{t("Make it your game.")}</h1>
                  </div>
                  <span className="local-badge">
                    <i /> YOUR LOCAL CONSOLE
                  </span>
                </div>
                <section className="feature">
                  <div className="feature-copy">
                    <p className="eyebrow">MATCHDAY / ADIGUN ARENA</p>
                    <h2>
                      ADIGUN<span>FIFA2027</span>
                    </h2>
                    <p>
                      Own the ball. Find the space.
                      <br />
                      Write your story on the pitch.
                    </p>
                    <div className="feature-tags">
                      <span>11v11</span>
                      <span>3D FOOTBALL</span>
                      <span>LOCAL CAREER</span>
                    </div>
                    <div className="feature-actions">
                      <button
                        data-nav
                        className="primary"
                        onClick={() => launch("football")}
                      >
                        <Play size={17} /> {t("Kick off")}{" "}
                        <ArrowUpRight size={17} />
                      </button>
                      <button
                        data-nav
                        className="outline"
                        onClick={() => {
                          setPage("library");
                          setSelected("football");
                        }}
                      >
                        {t("Match setup")}
                      </button>
                    </div>
                  </div>
                  <div className="feature-stamp">
                    <span>27</span>
                    <small>
                      THE BEAUTIFUL GAME
                      <br />
                      REIMAGINED BY ADIGUN
                    </small>
                  </div>
                </section>
                <div className="library-heading">
                  <h2>
                    {t("Your games")} <span>05</span>
                  </h2>
                  <button
                    data-nav
                    className="text-button"
                    onClick={() => setPage("library")}
                  >
                    {t("View library ↗")}
                  </button>
                </div>
                <div className="game-grid">
                  {games.map((g) => (
                    <button
                      data-nav
                      className={"game-card " + g.id}
                      key={g.id}
                      onClick={() => {
                        setSelected(g.id);
                        setPage("library");
                      }}
                      style={{ "--game-color": g.color } as any}
                    >
                      <div className="card-art">
                        <small>ADIGUN GAMES</small>
                        <strong>{g.symbol}</strong>
                        <b>{g.title}</b>
                        <span>{g.number}</span>
                      </div>
                      <div className="card-info">
                        <strong>{g.title}</strong>
                        <span>
                          {g.genre} <i /> Ready to play
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}
            {page === "library" && (
              <>
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">FIVE ORIGINAL EXPERIENCES</div>
                    <h1>{t("Your game library.")}</h1>
                  </div>
                  <label className="search">
                    <Search size={16} />
                    <input
                      aria-label="Search games"
                      placeholder={t("Find your game")}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                </div>
                <div className="filters">
                  {["All", "Sport", "Arcade", "Puzzle", "Racing", "Action"].map(
                    (f) => (
                      <button
                        data-nav
                        className={filter === f ? "active" : ""}
                        onClick={() => setFilter(f)}
                        key={f}
                      >
                        {t(f)}
                      </button>
                    ),
                  )}
                </div>
                <div className="library-layout">
                  <div className="game-list">
                    {games
                      .filter(
                        (g) =>
                          (filter === "All" || g.genre === filter) &&
                          g.title.toLowerCase().includes(search.toLowerCase()),
                      )
                      .map((g) => (
                        <button
                          data-nav
                          key={g.id}
                          onClick={() => setSelected(g.id)}
                          className={selected === g.id ? "selected" : ""}
                        >
                          <span style={{ color: g.color }}>{g.symbol}</span>
                          <div>
                            <b>{g.title}</b>
                            <small>{g.genre} · Ready to play</small>
                          </div>
                          <ChevronLeft
                            style={{ transform: "rotate(180deg)" }}
                            size={16}
                          />
                        </button>
                      ))}
                    {!games.some(
                      (g) =>
                        (filter === "All" || g.genre === filter) &&
                        g.title.toLowerCase().includes(search.toLowerCase()),
                    ) && <p>No games match this search.</p>}
                  </div>
                  <article className="game-detail">
                    <span
                      className="detail-symbol"
                      style={{ color: game.color }}
                    >
                      {game.symbol}
                    </span>
                    <p className="eyebrow">{game.tag}</p>
                    <h2>{game.title}</h2>
                    <p>{game.desc}</p>
                    <dl>
                      <div>
                        <dt>Creator</dt>
                        <dd>Hephzibah Behulah</dd>
                      </div>
                      <div>
                        <dt>Play time</dt>
                        <dd>{Math.floor(save.minutes[game.id] || 0)} min</dd>
                      </div>
                      <div>
                        <dt>Availability</dt>
                        <dd>Included · Browser play</dd>
                      </div>
                    </dl>
                    {game.id === "football" && (
                      <div className="match-options">
                        <label>
                          {t("Challenge")}
                          <select
                            aria-label="Difficulty"
                            value={difficulty}
                            onChange={(e) => setDifficulty(e.target.value)}
                          >
                            <option value="easy">{t("Relaxed")}</option>
                            <option value="normal">{t("Balanced")}</option>
                            <option value="hard">{t("Competitive")}</option>
                          </select>
                        </label>
                        <label>
                          {t("Match mode")}
                          <select
                            aria-label="Match mode"
                            value={training ? "training" : "match"}
                            onChange={(e) =>
                              setTraining(e.target.value === "training")
                            }
                          >
                            <option value="match">{t("3-minute match")}</option>
                            <option value="training">
                              {t("Free training")}
                            </option>
                          </select>
                        </label>
                      </div>
                    )}
                    <button
                      data-nav
                      className="primary"
                      onClick={() => launch(game.id)}
                    >
                      <Play size={17} /> {t("Play now")}{" "}
                      <ArrowUpRight size={17} />
                    </button>
                    <p className="controls-hint">{game.controls}</p>
                  </article>
                </div>
              </>
            )}
            {page === "trophies" && (
              <>
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">EARNED THROUGH PLAY</div>
                    <h1>{t("Your achievements.")}</h1>
                  </div>
                  <span className="trophy-total">
                    {save.trophies.length}
                    <small> / 5 UNLOCKED</small>
                  </span>
                </div>
                <div className="achievement-list">
                  {games.map((g) => (
                    <article
                      key={g.id}
                      className={save.trophies.includes(g.id) ? "earned" : ""}
                    >
                      <div className="trophy-icon">
                        <Trophy size={26} />
                      </div>
                      <div>
                        <small>{g.title}</small>
                        <h2>
                          {g.id === "football"
                            ? "First victory"
                            : g.title + " champion"}
                        </h2>
                        <p>{g.achievement}</p>
                      </div>
                      <span>
                        {save.trophies.includes(g.id) ? (
                          <>
                            <Check size={16} /> UNLOCKED
                          </>
                        ) : (
                          "LOCKED"
                        )}
                      </span>
                    </article>
                  ))}
                </div>
                <section className="career">
                  <h2>
                    Match history <Flag size={19} />
                  </h2>
                  {!save.career.length ? (
                    <p>Finish a football match to start your record.</p>
                  ) : (
                    save.career
                      .slice(-8)
                      .reverse()
                      .map((r: any, i: number) => (
                        <div key={i}>
                          <span>{new Date(r.date).toLocaleDateString()}</span>
                          <strong>
                            {r.homeName || "ADG"} {r.home} — {r.away}{" "}
                            {r.awayName || "CYB"}
                          </strong>
                          <span>
                            {r.home > r.away
                              ? "WIN"
                              : r.home === r.away
                                ? "DRAW"
                                : "LOSS"}
                          </span>
                        </div>
                      ))
                  )}
                </section>
              </>
            )}
            {(page === "settings" || page === "profile") && (
              <>
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">BUILT AROUND YOU</div>
                    <h1>
                      {t(
                        page === "profile"
                          ? "Your player profile."
                          : "Console settings.",
                      )}
                    </h1>
                  </div>
                  {page === "profile" && accountsEnabled && (
                    <button className="outline" onClick={() => setPage("home")}>
                      {t("Close")}
                    </button>
                  )}
                </div>
                <div className="settings-layout">
                  {page === "profile" && <AccountProfile />}
                  {accountsEnabled && (
                    <NativeProjects
                      language={prefs.language}
                      saving={manualSave}
                      onClose={() => setManualSave(false)}
                      value={{
                        ...save,
                        activeMatch: readActiveMatch(localStorage),
                      }}
                      onOpen={(snapshot: any) => {
                        identityFence.assert();
                        if (snapshot.activeMatch)
                          localStorage.setItem(
                            ACTIVE_MATCH_KEY,
                            JSON.stringify(snapshot.activeMatch),
                          );
                        else localStorage.removeItem(ACTIVE_MATCH_KEY);
                        setActiveMatch(readActiveMatch(localStorage));
                        setSave(validateSave(snapshot));
                      }}
                    />
                  )}
                  <section className="settings-card">
                    <h2>
                      <User size={18} /> {t("Player & preferences")}
                    </h2>
                    <label>
                      {t("Player name")}
                      <input
                        aria-label="Player name"
                        maxLength={28}
                        value={save.name}
                        onChange={(e) =>
                          setSave((s: any) => ({ ...s, name: e.target.value }))
                        }
                      />
                    </label>
                    <label>
                      {t("Audio volume")}{" "}
                      <span>{Math.round(save.volume * 100)}%</span>
                      <input
                        aria-label="Audio volume"
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={save.volume}
                        onChange={(e) =>
                          setSave((s: any) => ({
                            ...s,
                            volume: Number(e.target.value),
                          }))
                        }
                      />
                    </label>
                    <label>
                      {t("Graphics")}
                      <select
                        aria-label="Graphics"
                        value={save.quality}
                        onChange={(e) =>
                          setSave((s: any) => ({
                            ...s,
                            quality: e.target.value,
                          }))
                        }
                      >
                        <option value="balanced">
                          Balanced · up to 1.5× pixels
                        </option>
                        <option value="high">High · up to 2× pixels</option>
                      </select>
                    </label>
                    <label className="toggle-row">
                      {t("Controller vibration")}
                      <input
                        aria-label="Controller vibration"
                        type="checkbox"
                        checked={save.vibration}
                        onChange={(e) =>
                          setSave((s: any) => ({
                            ...s,
                            vibration: e.target.checked,
                          }))
                        }
                      />
                    </label>
                    <p className="muted">
                      Rumble depends on your browser and connected controller.
                      Adaptive triggers are not provided by the standard Gamepad
                      API.
                    </p>
                  </section>
                  <section className="settings-card">
                    <h2>
                      <Download size={18} /> {t("Your save data")}
                    </h2>
                    <p>
                      {accountsEnabled
                        ? t(
                            guest
                              ? "Guest progress stays in this browser's current trial scope. Sign-in does not adopt it. Download a file to keep a copy."
                              : "Progress recovery is automatic and private to your verified account in this browser. Use Save game progress to name a separate project and choose its destination.",
                          )
                        : "Your achievements, match history, preferences and play time stay in this browser. Export them to move to another device."}
                    </p>
                    <div className="save-stats">
                      <span>
                        <b>{Math.floor(totalMinutes)}</b> MIN PLAYED
                      </span>
                      <span>
                        <b>{save.career.length}</b> MATCHES
                      </span>
                      <span>
                        <b>{save.trophies.length}</b> ACHIEVEMENTS
                      </span>
                    </div>
                    <button data-nav className="outline" onClick={exportSave}>
                      <Download size={16} />{" "}
                      {t(
                        accountsEnabled ? "Save game progress" : "Export save",
                      )}
                    </button>
                    <button
                      data-nav
                      className="outline"
                      onClick={() => file.current?.click()}
                    >
                      <Upload size={16} /> {t("Import save")}
                    </button>
                    <input
                      ref={file}
                      type="file"
                      accept="application/json,.json"
                      hidden
                      onChange={(e) => importSave(e.target.files?.[0])}
                    />
                    <button
                      data-nav
                      className="danger"
                      onClick={() => {
                        if (
                          confirm(
                            "Delete your local console progress? This cannot be undone.",
                          )
                        ) {
                          setSave(freshSave());
                          notify("Local console progress cleared.");
                        }
                      }}
                    >
                      {t("Reset local progress")}
                    </button>
                    <p className="muted">
                      {pad || "No controller detected"} ·{" "}
                      {online ? "Browser is online" : "Browser is offline"}
                      <br />
                      {accountsEnabled
                        ? guest
                          ? t(
                              "Guest progress stays in this browser's current trial scope. Sign-in does not adopt it. Download a file to keep a copy.",
                            )
                          : "Private browser progress is scoped to your verified account. Cloud project storage is not connected."
                        : "No account, online multiplayer or cloud sync is connected."}
                    </p>
                  </section>
                </div>
              </>
            )}
            {page === "guide" && (
              <>
                <div className="eyebrow">GET INTO THE GAME</div>
                <h1>{t("One console. Your controls.")}</h1>
                <section className="settings-card">
                  <h2>{t("3D football")}</h2>
                  <p>{games[0].controls}</p>
                  <p>
                    Controller: left stick move, × pass, □ hold/release shot, △
                    through, R1 lob, R2 sprint, L1 switch, ○ tackle, R3 skill,
                    Options pause.
                  </p>
                  <p>
                    Touch: use the directional pad and action buttons. Release
                    Shoot to strike. A match lasts three minutes; free training
                    has no time limit. Replay shows the recent match frames.
                    Select difficulty and mode from Game library.
                  </p>
                  <h2>Actual gameplay recording</h2>
                  <video
                    controls
                    preload="none"
                    src="/media/gameplay.webm"
                    aria-label="Actual ADIGUNFIFA2027 console and football recording"
                  />
                  <p>
                    Recorded from this native browser console and match. Silent
                    footage; not a performance benchmark.
                  </p>{" "}
                  <h2>Console & arcade</h2>
                  <p>
                    Arrow keys and Tab navigate. Enter selects. Escape exits
                    arcade games. Gamepads use D-pad, × select, ○ return. Every
                    arcade game includes retry.
                  </p>
                  <p>
                    Local saves are browser-specific. Export before clearing
                    browser data.
                  </p>
                  <button
                    data-nav
                    className="primary"
                    onClick={() => setPage("home")}
                  >
                    {t("Let's play ↗")}
                  </button>
                </section>
              </>
            )}
          </main>
          <p className="translation-note">
            {t(
              "Specialist game descriptions and original specification documents remain in English.",
            )}
          </p>
          <footer className="console-footer">
            <CompanyLinks />
            <span>
              <span className="status-dot" /> ALL FIVE GAMES INCLUDED
            </span>
            <span>HEPHZIBAH BEHULAH / ADIGUN GAMES</span>
            <button data-nav onClick={() => setPage("guide")}>
              {t("Controls & guide ↗")}
            </button>
          </footer>
        </div>
      ) : null}
      {playing && (
        <section
          className={
            "game-launcher " +
            (playing === "football" ? "football-launcher" : "")
          }
          aria-label={active?.title}
        >
          {playing === "football" ? (
            <>
              <iframe
                key={launchToken}
                className="match-frame"
                src={`/football/?selection=real&difficulty=${difficulty}${training ? "&training=1" : ""}${resumeMatch ? "&resume=1" : ""}`}
                title="ADIGUNFIFA2027 match"
                allow="gamepad; fullscreen; autoplay; xr-spatial-tracking"
              />
              <button
                className="quit-match"
                aria-label="Exit football to console"
                onClick={exit}
              >
                <LogOut size={14} /> Console
              </button>
            </>
          ) : (
            <>
              <header>
                <span>{active?.title}</span>
                <small>{active?.controls}</small>
                <button onClick={exit}>
                  <LogOut size={15} /> Exit game
                </button>
              </header>
              <Suspense fallback={<p>Loading game…</p>}>
                {Mini && (
                  <Mini gameId={playing} onTrophy={arcadeAward} onExit={exit} />
                )}
              </Suspense>
            </>
          )}
        </section>
      )}
      {notice && (
        <div role="status" className="toast">
          <span>ADIGUN CONSOLE</span>
          {notice}
          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
