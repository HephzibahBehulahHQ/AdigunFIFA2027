import HistoricalMatches from "./HistoricalMatches";
import HighlightLibrary from "./HighlightLibrary";
import { useState, useRef, useEffect, type ReactNode } from "react";
import {
  Play,
  Globe2,
  Layers,
  Target,
  FolderOpen,
  Settings,
  ChevronRight,
  ChevronLeft,
  Volume2,
  VolumeX,
} from "lucide-react";
import WorldFootball from "./WorldFootball";
import SeasonHub from "../ucl/SeasonHub";
import { translate } from "../locale.js";
export default function OpeningMenu({
  language,
  volume,
  setVolume,
  onLaunch,
  onContinue,
  canContinue,
  settingsContent,
  savesContent,
  sound,
}: {
  language: string;
  volume: number;
  setVolume: (n: number) => void;
  onLaunch: (s: any) => void;
  onContinue: () => void;
  canContinue: boolean;
  settingsContent: ReactNode;
  savesContent: ReactNode;
  sound: (kind: "focus" | "confirm" | "back") => void;
}) {
  const [view, setView] = useState("root"),
    [selected, setSelected] = useState("play"),
    [training, setTraining] = useState(false),
    [filter, setFilter] = useState("");
  const menu = useRef<HTMLElement>(null),
    lastVolume = useRef(0.35);
  const t = (v: string) => translate(v, language);
  const entries = [
    {
      id: "continue",
      title: "Continue match",
      detail: canContinue
        ? "Return to your unfinished match"
        : "No unfinished match saved",
      icon: Play,
      disabled: !canContinue,
    },
    {
      id: "play",
      title: "Play / select club or country",
      detail: "Real leagues, clubs and national squads",
      icon: Globe2,
    },
    {
      id: "scenarios",
      title: "Match library",
      detail: "Club football, international play and training",
      icon: Layers,
    },
    {
      id: "training",
      title: "Training",
      detail: "Untimed practice with your selected real squads",
      icon: Target,
    },
    {
      id: "saves",
      title: "Game saves",
      detail: "Your local progress, export and restore",
      icon: FolderOpen,
    },
    {
      id: "settings",
      title: "Settings",
      detail: "Language, sound and controller preferences",
      icon: Settings,
    },
  ];
  const open = (id: string) => {
    sound("confirm");
    if (id === "continue") {
      if (canContinue) onContinue();
      return;
    }
    if (id === "settings" || id === "saves" || id === "ucl") {
      setView(id);
      return;
    }
    setTraining(id === "training");
    setFilter("");
    setView(id === "scenarios" ? "scenarios" : "teams");
  };
  const back = () => {
    sound("back");
    setView("root");
    requestAnimationFrame(() =>
      menu.current
        ?.querySelector<HTMLButtonElement>('[data-choice="' + selected + '"]')
        ?.focus(),
    );
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && view !== "root") {
        e.preventDefault();
        e.stopPropagation();
        back();
      }
    };
    const controllerBack = () => {
      if (view !== "root") back();
    };
    window.addEventListener("keydown", key, true);
    window.addEventListener("adigun-menu-back", controllerBack);
    const controllerSettings = () => {
      sound("confirm");
      setView("settings");
    };
    window.addEventListener("adigun-menu-settings", controllerSettings);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("adigun-menu-back", controllerBack);
      window.removeEventListener("adigun-menu-settings", controllerSettings);
    };
  }, [view, selected]);
  return (
    <>
      <button
        className="opening-sound"
        data-nav
        aria-label={volume > 0 ? "Mute menu sound" : "Enable menu sound"}
        onClick={() => {
          if (volume > 0) {
            lastVolume.current = volume;
            setVolume(0);
          } else setVolume(lastVolume.current || 0.35);
        }}
      >
        {volume > 0 ? <Volume2 size={16} /> : <VolumeX size={16} />}
        <span>{volume > 0 ? "SOUND ON" : "SOUND OFF"}</span>
      </button>
      {view === "root" ? (
        <nav
          className="opening-menu"
          aria-label="Football opening menu"
          ref={menu}
        >
          <div className="opening-menu-caption">
            <span>YOUR MATCHDAY STARTS HERE</span>
            <i />
          </div>
          {entries.map(({ id, title, detail, icon: Icon, disabled }, i) => (
            <button
              data-nav
              data-choice={id}
              key={id}
              disabled={disabled}
              className={
                "opening-option " + (selected === id ? "selected" : "")
              }
              style={{ "--entry": i } as any}
              onMouseEnter={() => {
                if (!disabled && selected !== id) {
                  setSelected(id);
                  sound("focus");
                }
              }}
              onFocus={() => {
                if (!disabled && selected !== id) {
                  setSelected(id);
                  sound("focus");
                }
              }}
              onClick={() => open(id)}
            >
              <Icon size={20} />
              <span>
                <strong>{t(title)}</strong>
                <small>{t(detail)}</small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
          <p className="opening-navigation">
            <span>↑ ↓ Navigate</span>
            <span>↵ Select</span>
            <span>Esc Back</span>
          </p>
        </nav>
      ) : (
        <section
          className="opening-submenu"
          aria-label={
            view === "highlights"
              ? "Real football highlights"
              : view === "history"
                ? "Historical match archive"
                : view === "ucl"
                  ? "UEFA campaign panel"
                  : view === "scenarios"
                    ? "Match library"
                    : view === "settings"
                      ? "Opening settings"
                      : view === "saves"
                        ? "Game saves"
                        : "Real team selection"
          }
        >
          <header>
            <button data-nav className="opening-back" onClick={back}>
              <ChevronLeft size={17} /> {t("Back")}
            </button>
            <span>
              ADIGUNFIFA2027 /{" "}
              {view === "highlights"
                ? "LICENSED MATCH HIGHLIGHTS"
                : view === "history"
                  ? "HISTORICAL MATCH ARCHIVE"
                  : view === "ucl"
                    ? "EUROPEAN CAMPAIGN"
                    : view === "scenarios"
                      ? "MATCH LIBRARY"
                      : training
                        ? "TRAINING"
                        : "REAL-WORLD FOOTBALL"}
            </span>
            <button data-nav aria-label="Close submenu" onClick={back}>
              ×
            </button>
          </header>
          <div className="opening-submenu-body">
            {view === "highlights" ? (
              <HighlightLibrary />
            ) : view === "history" ? (
              <HistoricalMatches />
            ) : view === "settings" ? (
              settingsContent
            ) : view === "saves" ? (
              savesContent
            ) : view === "ucl" ? (
              <SeasonHub onLaunch={onLaunch} />
            ) : view === "scenarios" ? (
              <>
                <p className="eyebrow">CHOOSE HOW YOU PLAY</p>
                <h2>A world of matchdays.</h2>
                <button
                  data-nav
                  onClick={() => {
                    sound("confirm");
                    setView("highlights");
                  }}
                >
                  Watch real football highlights
                </button>
                <button
                  data-nav
                  onClick={() => {
                    sound("confirm");
                    setView("ucl");
                  }}
                >
                  UEFA season hub · saved campaigns
                </button>
                <button
                  data-nav
                  onClick={() => {
                    sound("confirm");
                    setView("history");
                  }}
                >
                  Historical results · clubs &amp; World Cups
                </button>
                <div className="opening-scenarios">
                  {[
                    {
                      name: "Club exhibition",
                      detail:
                        "Choose real clubs from the competition catalogue.",
                      filter: "",
                      training: false,
                    },
                    {
                      name: "International football",
                      detail:
                        "Browse national competitions and sourced national squads.",
                      filter: "World Cup",
                      training: false,
                    },
                    {
                      name: "Free training",
                      detail:
                        "No match clock. Practise movement, passing and shooting.",
                      filter: "",
                      training: true,
                    },
                  ].map((s) => (
                    <button
                      data-nav
                      key={s.name}
                      onClick={() => {
                        sound("confirm");
                        setFilter(s.filter);
                        setTraining(s.training);
                        setView("teams");
                      }}
                    >
                      <span>
                        {s.training ? (
                          <Target size={23} />
                        ) : (
                          <Globe2 size={23} />
                        )}
                      </span>
                      <h3>{s.name}</h3>
                      <p>{s.detail}</p>
                      <ChevronRight size={17} />
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <WorldFootball
                key={training + "-" + filter}
                initialQuery={filter}
                onLaunch={(s) => {
                  sound("confirm");
                  onLaunch({ ...s, training });
                }}
              />
            )}
          </div>
        </section>
      )}
    </>
  );
}
