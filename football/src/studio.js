import {
  accountsEnabled,
  ownerStorage,
  setOwner,
} from "../../src/account/owner.js";
const localStorage = ownerStorage(window.localStorage);
const sessionStorage = ownerStorage(window.sessionStorage);
import { dismissalReport, cautionReport } from "../../src/ucl/suspensions.js";
import { broadcastView } from "./broadcast.js";
import { sampleReplay, replayRate } from "./replay.js";
import { createPitchSurface } from "./pitch-surface.js";
import { createRecordedCrowd } from "./crowd.js";
import { createHumanSupporters } from "./supporters.js";
import { createHomeVenue } from "./venues/allianz-venue.js";
import { attachPlayerPortrait } from "../../src/real-world/player-portraits.js";
import { createWeatherScene } from "./weather-scene.js";
import { matchWeather } from "./weather.js";
import {
  openingSelection,
  createAttractDirector,
  createBackdropBudget,
} from "./attract.js";
import { createMatchCommentator } from "./commentary.js";
import { createImmersiveFootball } from "./immersive.js";
import { menuGamepad } from "./menu-gamepad.js";
import { createSubstitutionPanel } from "./substitution-panel.js";
import { createFootballCharacters } from "./characters.js";
import { PenaltyMatch } from "./penalties.js";
import { periodSettings, periodClock } from "./period.js";
import {
  ACTIVE_MATCH_KEY,
  captureMatch,
  restoreMatch,
  readActiveMatch,
} from "./saves.js";
import { validateSelection } from "../../server/football-provider.mjs";
import { translate, getPreferences, setPreferences } from "../../src/locale.js";
import * as THREE from "three";
import { Match, clamp, cameraMovement, BALL_RADIUS } from "./match.js";
const params = new URLSearchParams(location.search),
  attract = params.has("attract");
if (attract) document.body.classList.add("attract");
const $ = (id) => document.getElementById(id),
  keys = new Set();
let match = null;
let substitutionsPanel = null;
let commentator = null;
let crowdAudio = null;
let weatherEffects = null,
  pitchSurface = null;
let immersive = null,
  xrShotHeld = false;
let prefs = getPreferences();
const t = (text) => translate(text, prefs.language);
function localize() {
  setPreferences(prefs);
  $("studio-language").value = prefs.language;
  for (const e of document.querySelectorAll("[data-i18n]"))
    e.textContent = t(e.dataset.i18n);
  $("studio-theme").textContent = t(
    prefs.theme === "dark" ? "Daylight" : "Night",
  );
  $("pause").querySelector("h1").textContent = t("Take a breath.");
  updatePeriodUI();
  immersive?.labels();
  weatherEffects?.apply(match?.weather || "summer", prefs.theme);
  pitchSurface?.apply(match?.weather || "summer");
  $("restart").textContent = t("Restart match");
  $("pause").querySelector("a").textContent = t("Return to console");
}
$("studio-language").onchange = (e) => {
  prefs = { ...prefs, language: e.target.value };
  localize();
};
$("studio-theme").onclick = () => {
  prefs = { ...prefs, theme: prefs.theme === "dark" ? "light" : "dark" };
  localize();
};
localize();
$("studio-account").onclick = () => {
  if (parent !== window)
    parent.postMessage({ type: "adigun-open-profile" }, location.origin);
  else location.href = "/#profile";
};
let selection = attract ? openingSelection : null;
if (!attract) {
  try {
    selection = validateSelection(
      JSON.parse(sessionStorage.getItem("adigunfifa2027:real-match") || "null"),
    );
  } catch {
    const error = $("error");
    error.hidden = false;
    error.replaceChildren(
      document.createTextNode(
        "Choose a competition and two real squads before entering the match. ",
      ),
    );
    const link = document.createElement("a");
    link.href = "/#competitions";
    link.textContent = "Open real-world team selection";
    error.appendChild(link);
    $("hud").hidden = true;
    throw Error("A sourced match selection is required");
  }
}
const directAttract = createAttractDirector();
const createMatch = (options) =>
  new (options.selection?.ucl?.stage === "penalties" ? PenaltyMatch : Match)(
    options,
  );
function initialWeather() {
  try {
    return matchWeather(
      localStorage.getItem("adigunfifa2027:weather") || "summer",
    );
  } catch {
    return "summer";
  }
}
match = createMatch({
  weather: initialWeather(),
  selection,
  duration: periodSettings(selection).duration,
  difficulty: params.get("difficulty") || "normal",
  training: params.has("training"),
});
let paused = false,
  charge = 0,
  shot = false,
  frame = 0,
  last = performance.now(),
  cameraMode = 0,
  replayTime = 0,
  replaying = false,
  announcement = 2,
  gamepadWas = {},
  lastPausedKey = null,
  menuNavigation = {},
  saved = false,
  visible = true;
const config = () => {
  try {
    return JSON.parse(
      localStorage.getItem("adigunfifa2027:console:v1") || "{}",
    );
  } catch {
    return {};
  }
};
if (params.has("resume")) {
  const saved = readActiveMatch(localStorage);
  if (
    saved &&
    saved.selection.home.id === selection?.home.id &&
    saved.selection.away.id === selection?.away.id
  ) {
    match = createMatch({
      selection: saved.selection,
      duration: saved.duration,
      difficulty: saved.difficulty,
      training: saved.training,
    });
    restoreMatch(match, saved);
    selection = saved.selection;
  }
}
if (match.phase === "halftime") showHalftime();
function persistMatch() {
  if (attract) return;
  try {
    const data = captureMatch(match);
    if (data) localStorage.setItem(ACTIVE_MATCH_KEY, JSON.stringify(data));
    else localStorage.removeItem(ACTIVE_MATCH_KEY);
  } catch {}
}
persistMatch();
window.addEventListener("message", (e) => {
  if (
    e.origin === location.origin &&
    e.source === parent &&
    e.data?.type === "adigun-save-before-exit"
  ) {
    persistMatch();
    parent.postMessage({ type: "adigun-exit-ready" }, location.origin);
  }
});
for (const link of document.querySelectorAll('a[href="/"]')) {
  link.addEventListener("click", (event) => {
    if (parent === window) return;
    event.preventDefault();
    parent.postMessage({ type: "adigun-request-exit" }, location.origin);
  });
}
window.addEventListener("pagehide", persistMatch);
window.addEventListener("blur", persistMatch);
setInterval(persistMatch, 2000);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas: $("pitch"),
    antialias: true,
    powerPreference: "high-performance",
  });
} catch {
  const e = $("error");
  e.hidden = false;
  e.textContent =
    "WebGL is unavailable. Enable graphics acceleration or use another browser to play 3D football.";
  throw Error("WebGL unavailable");
}
renderer.setPixelRatio(
  attract
    ? Math.min(devicePixelRatio, 1)
    : Math.min(devicePixelRatio, config().quality === "high" ? 2 : 1.5),
);
const backdropBudget = createBackdropBudget(Math.min(devicePixelRatio, 1));
renderer.shadowMap.enabled = !attract;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#070d1d");
scene.fog = new THREE.Fog("#070d1d", 105, 260);
const camera = new THREE.PerspectiveCamera(
  47,
  innerWidth / innerHeight,
  0.1,
  350,
);
camera.position.set(0, 58, 66);
scene.add(new THREE.HemisphereLight("#b7ddff", "#16341d", 2.2));
const sun = new THREE.DirectionalLight("#e5f3ff", 2.7);
sun.position.set(-30, 60, 30);
sun.castShadow = true;
const shadowSize = innerWidth >= 1000 ? 2048 : 1024;
sun.shadow.mapSize.set(shadowSize, shadowSize);
Object.assign(sun.shadow.camera, {
  left: -65,
  right: 65,
  top: 50,
  bottom: -50,
  near: 1,
  far: 170,
});
sun.shadow.bias = -0.0002;
scene.add(sun);
const mat = (color, roughness = 0.7) =>
  new THREE.MeshStandardMaterial({ color, roughness });
function box(w, h, d, x, y, z, color) {
  const o = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    typeof color === "string" ? mat(color) : color,
  );
  o.position.set(x, y, z);
  o.receiveShadow = true;
  scene.add(o);
  return o;
}
const grass = mat("#176338");
box(122, 0.4, 86, 0, -0.3, 0, grass);
const pitchMaterials = [grass];
for (let i = 0; i < 14; i++)
  pitchMaterials.push(
    box(
      7.5,
      0.015,
      68,
      -48.75 + i * 7.5,
      -0.075,
      0,
      i % 2 ? "#236f3e" : "#1c6638",
    ).material,
  );
pitchSurface = createPitchSurface(scene, renderer, match.weather);
weatherEffects = createWeatherScene(scene, sun, pitchMaterials);
weatherEffects.apply(match.weather, prefs.theme);
$("studio-weather").value = match.weather;
$("studio-weather").onchange = (event) => {
  match.weather = matchWeather(event.target.value);
  weatherEffects.apply(match.weather, prefs.theme);
  pitchSurface.apply(match.weather);
  try {
    localStorage.setItem("adigunfifa2027:weather", match.weather);
  } catch {}
  persistMatch();
};
function line(points, color = "#d4ecdd") {
  const geo = new THREE.BufferGeometry().setFromPoints(
    points.map(([x, z]) => new THREE.Vector3(x, 0.015, z)),
  );
  scene.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color })));
}
line([
  [-52.5, -34],
  [52.5, -34],
  [52.5, 34],
  [-52.5, 34],
  [-52.5, -34],
]);
line([
  [0, -34],
  [0, 34],
]);
line(
  Array.from({ length: 97 }, (_, i) => [
    Math.cos((i / 96) * Math.PI * 2) * 9.15,
    Math.sin((i / 96) * Math.PI * 2) * 9.15,
  ]),
);
for (const sign of [-1, 1]) {
  const spot = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 12),
    new THREE.MeshBasicMaterial({ color: "#d4ecdd" }),
  );
  spot.rotation.x = -Math.PI / 2;
  spot.position.set(sign * 41.5, 0.016, 0);
  scene.add(spot);
  const arcStart = Math.acos(-5.5 / 9.15);
  line(
    Array.from({ length: 49 }, (_, i) => {
      const angle = arcStart + ((Math.PI * 2 - arcStart * 2) * i) / 48;
      return [sign * (41.5 + Math.cos(angle) * 9.15), Math.sin(angle) * 9.15];
    }),
  );
  line([
    [52.5 * sign, -20.16],
    [36 * sign, -20.16],
    [36 * sign, 20.16],
    [52.5 * sign, 20.16],
  ]);
  line([
    [52.5 * sign, -9.16],
    [47 * sign, -9.16],
    [47 * sign, 9.16],
    [52.5 * sign, 9.16],
  ]);
  const post = mat("#f1f5f9");
  box(0.16, 2.44, 0.16, sign * 52.5, 1.22, -3.66, post);
  box(0.16, 2.44, 0.16, sign * 52.5, 1.22, 3.66, post);
  box(0.16, 0.16, 7.48, sign * 52.5, 2.44, 0, post);
  const netMat = new THREE.MeshBasicMaterial({
    color: "#b8d5d9",
    wireframe: true,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
  });
  const net = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 2.44, 7.32, 5, 5, 12),
    netMat,
  );
  net.position.set(sign * 53.75, 1.22, 0);
  scene.add(net);
}
// A source-backed home venue replaces development stands only for its own club.
let sourcedVenue = null,
  venueError = null;
try {
  sourcedVenue = createHomeVenue(scene, selection);
} catch (error) {
  venueError = error.message;
}
const venueDiagnostics = () =>
  sourcedVenue?.diagnostics() || {
    id: "development",
    name: "Development stadium",
    status: venueError ? "error" : "development",
    error: venueError,
  };
$("venue-summary").textContent = sourcedVenue
  ? venueDiagnostics().name +
    " · source-backed reconstruction; architectural and seating dimensions estimated"
  : "Development stadium · real venue geometry unavailable";
if (!sourcedVenue)
  for (let row = 0; row < 9; row++) {
    for (const s of [-1, 1]) {
      box(126, 0.9, 2, 0, row * 0.95 + 1, s * (39 + row * 1.6), "#17243b");
      box(2, 0.9, 79, s * (59 + row * 1.6), row * 0.95 + 1, 0, "#17243b");
    }
  }
const crowd = new THREE.InstancedMesh(
  new THREE.BoxGeometry(0.48, 0.8, 0.42),
  mat("#6a8c9b"),
  sourcedVenue?.supporterPositions.length || 2800,
);
const dummy = new THREE.Object3D();
let ci = 0;
if (sourcedVenue)
  for (const p of sourcedVenue.supporterPositions) {
    dummy.position.set(p.x, p.y + 0.9, p.z);
    dummy.updateMatrix();
    crowd.setMatrixAt(ci, dummy.matrix);
    crowd.setColorAt(ci, new THREE.Color("#627585"));
    ci++;
  }
else
  for (let row = 0; row < 9; row++)
    for (const s of [-1, 1])
      for (let n = 0; n < 150; n++) {
        if (ci >= 2800) break;
        dummy.position.set(
          -59 + n * 0.79,
          row * 0.95 + 1.9,
          s * (39 + row * 1.6),
        );
        dummy.updateMatrix();
        crowd.setMatrixAt(ci, dummy.matrix);
        crowd.setColorAt(
          ci,
          new THREE.Color(["#2c556b", "#d8c197", "#567c83", "#1b334d"][n % 4]),
        );
        ci++;
      }
crowd.count = ci;
scene.add(crowd);
const humanSupporters = createHumanSupporters(
  scene,
  crowd,
  sourcedVenue?.supporterPositions,
);
const playerPortrait = attachPlayerPortrait($("player-portrait"));
if (!sourcedVenue)
  for (const x of [-55, 55])
    for (const z of [-38, 38]) {
      box(0.5, 29, 0.5, x, 14, z, "#485568");
      box(9, 0.5, 1.8, x, 29, z, "#e1f3ff");
      const lamp = new THREE.PointLight("#b7e5ff", 100, 80, 2);
      lamp.position.set(x, 26, z);
      scene.add(lamp);
    }
// Stadium boards use our identity, never third-party sponsors.
const board = document.createElement("canvas");
board.width = 1024;
board.height = 80;
const bc = board.getContext("2d");
bc.fillStyle = "#070a12";
bc.fillRect(0, 0, 1024, 80);
bc.fillStyle = "#22d3ee";
bc.font = "bold 32px Arial";
bc.fillText("HEPHZIBAH BEHULAH   /   ADIGUNFIFA2027", 28, 53);
const boardTex = new THREE.CanvasTexture(board);
if (!sourcedVenue)
  for (const s of [-1, 1]) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 2.3),
      new THREE.MeshBasicMaterial({ map: boardTex, side: THREE.DoubleSide }),
    );
    mesh.position.set(0, 1.5, s * 36.5);
    if (s > 0) mesh.rotation.y = Math.PI;
    scene.add(mesh);
  }
function playerMesh(p) {
  const g = new THREE.Group(),
    kit = mat(
      p.gk
        ? "#b764df"
        : p.team
          ? selection?.away.color || "#f59e0b"
          : selection?.home.color || "#22d3ee",
    ),
    skin = mat(["#744a36", "#b9825a", "#5a382c"][p.id % 3]),
    shorts = mat("#102337"),
    boots = mat("#edf4e9");
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.24, 0.68, 8),
    kit,
  );
  torso.position.y = 1.22;
  g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), skin);
  head.position.y = 1.86;
  g.add(head);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.48),
    mat("#141314"),
  );
  hair.position.y = 1.9;
  g.add(hair);
  const limbs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.16, 0.9, 0);
    const l = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.08, 0.68, 7),
      shorts,
    );
    l.position.y = -0.3;
    leg.add(l);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.35), boots);
    boot.position.set(0, -0.72, 0.07);
    leg.add(boot);
    g.add(leg);
    limbs.push(leg);
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.065, 0.64, 7),
      skin,
    );
    arm.position.set(side * 0.39, 1.23, 0);
    arm.rotation.z = side * 0.16;
    g.add(arm);
    limbs.push(arm);
  }
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 64;
  labelCanvas.height = 64;
  const ctx = labelCanvas.getContext("2d");
  ctx.font = "bold 42px Arial";
  ctx.textAlign = "center";
  ctx.strokeStyle = "#071a24";
  ctx.lineWidth = 7;
  ctx.lineJoin = "round";
  ctx.strokeText(String(p.number), 32, 48);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(String(p.number), 32, 48);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(labelCanvas),
      depthTest: false,
    }),
  );
  sprite.scale.set(0.76, 0.76, 1);
  sprite.position.set(0, 2.6, 0);
  g.add(sprite);
  scene.add(g);
  return { g, limbs, labelCanvas, label: sprite, displayedNumber: p.number };
}
const models = match.players.map(playerMesh);
const characters = selection
  ? createFootballCharacters(models, match.players, selection, {
      compact: attract,
    })
  : null;
window.addEventListener(
  "pagehide",
  (event) => {
    if (!event.persisted) {
      commentator?.dispose();
      crowdAudio?.dispose();
      humanSupporters.dispose();
      sourcedVenue?.dispose();
      playerPortrait.dispose();
      weatherEffects?.dispose();
      pitchSurface?.dispose();
      characters?.dispose();
      immersive?.dispose();
      renderer.setAnimationLoop(null);
    }
  },
  {
    once: true,
  },
);
if (attract) models.forEach((model) => (model.label.visible = false));
if (selection) {
  $("hud").querySelector(".team.home").textContent =
    selection.home.short || selection.home.name;
  $("hud").querySelector(".team.away").textContent =
    selection.away.short || selection.away.name;
  $("match-summary").textContent =
    selection.home.name + " vs " + selection.away.name;
}
const ballMesh = new THREE.Mesh(
  new THREE.IcosahedronGeometry(BALL_RADIUS, 2),
  mat("#f8fafc"),
);
ballMesh.castShadow = true;
scene.add(ballMesh);
const ring = new THREE.Mesh(
  new THREE.RingGeometry(0.65, 0.78, 40),
  new THREE.MeshBasicMaterial({ color: "#22d3ee", side: THREE.DoubleSide }),
);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.03;
scene.add(ring);
const arrow = new THREE.Mesh(
  new THREE.ConeGeometry(0.15, 0.55, 3),
  new THREE.MeshBasicMaterial({ color: "#22d3ee" }),
);
arrow.rotation.x = Math.PI;
scene.add(arrow);
let ctxAudio;
function sound(freq, dur = 0.1) {
  if (attract || !config().volume) return;
  try {
    ctxAudio ??= new AudioContext();
    ctxAudio.resume();
    const o = ctxAudio.createOscillator(),
      gain = ctxAudio.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq, ctxAudio.currentTime);
    gain.gain.setValueAtTime(config().volume * 0.13, ctxAudio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctxAudio.currentTime + dur);
    o.connect(gain);
    gain.connect(ctxAudio.destination);
    o.start();
    o.stop(ctxAudio.currentTime + dur);
  } catch {}
}
function announce(text, seconds = 2) {
  $("announcement").textContent = text;
  announcement = seconds;
}
function updateCards() {
  const cards = match?.cards || [];
  $("card-history").hidden = !cards.length;
  $("card-history").textContent = cards
    .map((c) =>
      [
        c.reason
          ? "🟥 Straight red · Denied clear chance"
          : c.second
            ? "🟥 Second yellow"
            : "🟨 Yellow",
        match.teams?.[Math.floor(c.id / 11)]?.name,
        c.name,
        c.replacement ? "In goal: " + c.replacement : null,
        periodClock(c.time, selection),
      ]
        .filter(Boolean)
        .join(" · "),
    )
    .join(" / ");
}
function showDiscipline(e) {
  updateCards();
  const c = e.card;
  if (e.type === "abandoned") {
    paused = true;
    persistMatch();
    $("pause").querySelector("h1").textContent = "Match abandoned";
    $("match-summary").textContent =
      "Fewer than seven players remain on one team.";
    $("resume").textContent = "Play again";
    if (!$("pause").open) $("pause").showModal();
    return;
  }
  announce(
    [
      c
        ? c.reason
          ? "🟥 STRAIGHT RED · SENT OFF"
          : c.second
            ? "🟥 SECOND YELLOW · SENT OFF"
            : "🟨 YELLOW CARD"
        : "FOUL",
      c?.name,
      c?.replacement ? "IN GOAL: " + c.replacement : null,
      e.penalty ? "PENALTY KICK" : "FREE KICK",
    ]
      .filter(Boolean)
      .join(" · "),
    3,
  );
}
function perform(kind) {
  if (paused || attract || replaying) return;
  const start = match.events.length;
  if (kind === "shoot") {
    match.action(kind, charge, keys.has("e"));
    charge = 0;
  } else match.action(kind);
  for (const event of match.events.slice(start)) {
    if (event.type === "foul" || event.type === "abandoned") {
      showDiscipline(event);
      commentator?.narrate(event, match, selection);
    }
  }
  sound(kind === "shoot" ? 180 : 320);
}
for (const button of document.querySelectorAll("[data-penalty]"))
  button.onclick = () => perform(button.dataset.penalty);
const keyActions = {
  j: "pass",
  l: "lob",
  i: "through",
  q: "switch",
  " ": "tackle",
  f: "skill",
};
function onKey(e, down) {
  if (
    attract ||
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLSelectElement ||
    (paused && e.target instanceof HTMLButtonElement)
  )
    return;
  if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key))
    e.preventDefault();
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (down) {
    if (keys.has(k)) return;
    keys.add(k);
    if (k === "Escape") {
      togglePause();
      return;
    }
    if (k === "k") shot = true;
    if (keyActions[k]) perform(keyActions[k]);
    if (k === "r") startReplay();
    if (k === "c") cameraMode = (cameraMode + 1) % 3;
  } else {
    keys.delete(k);
    if (k === "k" && shot) {
      perform("shoot");
      shot = false;
    }
  }
}
addEventListener("keydown", (e) => onKey(e, true));
addEventListener("keyup", (e) => onKey(e, false));
function updatePeriodUI() {
  updateCards();
  substitutionsPanel?.refresh();
  const interval = match?.phase === "halftime",
    extra = match?.selection?.ucl?.stage === "extra-time";
  $("pause").querySelector("h1").textContent = t(
    interval ? (extra ? "Extra-time interval" : "Half time") : "Take a breath.",
  );
  $("resume").textContent = t(
    interval
      ? extra
        ? "Start second extra-time half"
        : "Start second half"
      : match?.phase === "finished"
        ? "Play again ↗"
        : "Resume match ↗",
  );
  if (interval)
    $("match-summary").textContent =
      `${match.selection.home.name} ${match.score[0]} — ${match.score[1]} ${match.selection.away.name}`;
}
function showHalftime() {
  paused = true;
  crowdAudio?.sync(true);
  shot = false;
  charge = 0;
  keys.clear();
  updatePeriodUI();
  if (!$("pause").open) $("pause").showModal();
  $("resume").focus();
  persistMatch();
}
function resumePlaying() {
  if (match.phase === "abandoned") return;
  if (match.phase === "halftime") {
    match.startSecondHalf();
    commentator?.narrate({ type: "secondhalf" }, match, selection);
  }
  paused = false;
  crowdAudio?.sync(true);
  $("pause").close();
  updatePeriodUI();
  persistMatch();
}
function togglePause() {
  if (match.phase === "halftime") {
    resumePlaying();
    return;
  }
  if (attract || match.phase === "finished" || match.phase === "abandoned")
    return;
  paused = !paused;
  crowdAudio?.sync(true);
  if (paused) commentator?.stop();
  keys.clear();
  shot = false;
  charge = 0;
  updatePeriodUI();
  if (paused && !$("pause").open) $("pause").showModal();
  else if (!paused) $("pause").close();
}
$("menu").onclick = togglePause;
$("resume").onclick = () => {
  if (match.phase === "finished" || match.phase === "abandoned") {
    restart();
  } else {
    resumePlaying();
  }
};
$("pause").addEventListener("cancel", (e) => {
  e.preventDefault();
  togglePause();
});
function restart() {
  match = createMatch({
    weather: match.weather,
    selection,
    duration: periodSettings(selection).duration,
    difficulty: params.get("difficulty") || "normal",
    training: params.has("training"),
  });
  paused = false;
  saved = false;
  charge = 0;
  shot = false;
  keys.clear();
  replaying = false;
  $("pause").close();
  $("resume").textContent = t("Resume match ↗");
  $("match-summary").textContent =
    (selection?.home.name || "Home") +
    " vs " +
    (selection?.away.name || "Away");
  announce("KICK OFF");
}
$("restart").onclick = restart;
$("camera").onclick = () => (cameraMode = (cameraMode + 1) % 3);
function startReplay() {
  if (match.phase === "halftime") return;
  if (!match.frames.length && !match.replay.length) return;
  replaying = !replaying;
  replayTime = 0;
  keys.clear();
  shot = false;
  charge = 0;
  announce(
    replaying ? "INSTANT REPLAY · ½× · R TO RETURN" : "BACK TO MATCH",
    replaying ? 20 : 2,
  );
}
$("replay").onclick = startReplay;
addEventListener("blur", () => {
  keys.clear();
  shot = false;
  charge = 0;
  if (
    !attract &&
    !paused &&
    !immersive?.presenting &&
    match.phase !== "finished"
  )
    togglePause();
});
document.addEventListener("visibilitychange", () => {
  visible = !document.hidden;
  if (!visible) {
    keys.clear();
    if (!attract && !paused && !immersive?.presenting) togglePause();
  }
});
for (const b of document.querySelectorAll("[data-key]")) {
  const k = b.dataset.key;
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    onKey({ key: k, target: b, preventDefault() {} }, true);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    b.addEventListener(type, () =>
      onKey({ key: k, target: b, preventDefault() {} }, false),
    );
}
function navigatePause(command) {
  if (!$("pause").open) return;
  if (command === "back") {
    if (match.phase !== "finished") resumePlaying();
    return;
  }
  const controls = [
    ...$("pause").querySelectorAll("button, select, input, a[href]"),
  ].filter((e) => !e.disabled && e.getClientRects().length);
  if (!controls.length) return;
  const active = document.activeElement,
    index = controls.indexOf(active);
  if (command === "previous" || command === "next") {
    const delta = command === "next" ? 1 : -1;
    controls[
      index < 0
        ? delta > 0
          ? 0
          : controls.length - 1
        : (index + delta + controls.length) % controls.length
    ].focus();
  } else if (
    (command === "increment" || command === "decrement") &&
    active instanceof HTMLSelectElement &&
    active.options.length
  ) {
    const delta = command === "increment" ? 1 : -1;
    active.selectedIndex =
      (active.selectedIndex + delta + active.options.length) %
      active.options.length;
    active.dispatchEvent(new Event("change", { bubbles: true }));
  } else if (command === "confirm") {
    if (
      active instanceof HTMLButtonElement ||
      active instanceof HTMLAnchorElement
    )
      active.click();
    else controls[index < 0 ? 0 : index].focus();
  }
}
function gamepad() {
  let pad;
  try {
    pad = [...navigator.getGamepads()].find(Boolean);
  } catch {}
  if (!pad) {
    if (gamepadWas[2]) {
      shot = false;
      charge = 0;
    }
    gamepadWas = {};
    menuNavigation = {};
    $("controller").textContent = "KEYBOARD / TOUCH";
    return { x: 0, z: 0, sprint: false };
  }
  $("controller").textContent = pad.id.includes("DualSense")
    ? "DUALSENSE CONNECTED"
    : "GAMEPAD CONNECTED";
  const pressed = pad.buttons.map((b) => b.pressed);
  if (pressed[9] && !gamepadWas[9]) {
    togglePause();
    gamepadWas = pressed;
    menuNavigation = {};
    return { x: 0, z: 0, sprint: false };
  }
  if (paused) {
    const result = menuGamepad(
      pad,
      gamepadWas,
      menuNavigation,
      performance.now(),
    );
    menuNavigation = result.state;
    gamepadWas = pressed;
    result.commands.forEach(navigatePause);
    return { x: 0, z: 0, sprint: false };
  }
  const actions = {
    0: "pass",
    1: "tackle",
    3: "through",
    4: "switch",
    5: "lob",
    11: "skill",
  };
  for (let i = 0; i < pad.buttons.length; i++) {
    const down = pad.buttons[i].pressed,
      was = gamepadWas[i];
    if (down && !was) {
      if (i === 9) togglePause();
      else if (actions[i]) perform(actions[i]);
      if (i === 2) shot = true;
    }
    if (!down && was && i === 2 && shot) {
      perform("shoot");
      shot = false;
    }
    gamepadWas[i] = down;
  }
  return {
    x: Math.abs(pad.axes[0]) > 0.15 ? pad.axes[0] : 0,
    z: Math.abs(pad.axes[1]) > 0.15 ? pad.axes[1] : 0,
    sprint: pad.buttons[7]?.pressed,
  };
}
function recordResult() {
  if (saved || attract || match.training) return;
  saved = true;
  try {
    localStorage.removeItem(ACTIVE_MATCH_KEY);
  } catch {}
  const record = {
    home: match.score[0],
    away: match.score[1],
    controlledTeam: match.userTeam,
    date: new Date().toISOString(),
    homeName: selection?.home.name,
    awayName: selection?.away.name,
    competition: selection?.competition.name,
    ucl: selection?.ucl,
    ...(selection?.ucl
      ? { dismissals: dismissalReport(match), cautions: cautionReport(match) }
      : {}),
    ...(match.shootout
      ? { attempts: structuredClone(match.shootout.attempts) }
      : {}),
  };
  parent.postMessage({ type: "adigun-match-result", record }, location.origin);
  if (parent === window) {
    try {
      localStorage.setItem(
        "adigunfifa2027:last-result",
        JSON.stringify(record),
      );
    } catch {}
  }
}
$("player-search").oninput = () => {
  const q = $("player-search").value.trim().toLowerCase();
  const results = $("search-results");
  results.replaceChildren();
  if (!q) return;
  for (const p of match.players.filter(
    (p) =>
      match.phase !== "abandoned" &&
      !p.sentOff &&
      p.team === match.userTeam &&
      (!(
        match.shootout ||
        (match.penalty &&
          (match.penalty.status !== "flight" ||
            match.penalty.team !== match.userTeam))
      ) ||
        p.id === match.controlled) &&
      (p.name.toLowerCase().includes(q) || String(p.number) === q),
  )) {
    const b = document.createElement("button");
    b.textContent = p.name + " · " + p.number;
    b.onclick = () => {
      match.controlled = p.id;
      if (match.phase === "halftime") {
        updatePeriodUI();
        $("resume").focus();
        persistMatch();
        return;
      }
      paused = false;
      $("pause").close();
    };
    results.appendChild(b);
  }
  if (!results.children.length) results.textContent = "—";
};
const radar = $("radar").getContext("2d");
function drawRadar(view) {
  radar.clearRect(0, 0, 210, 136);
  radar.strokeStyle = "#ffffff4d";
  radar.strokeRect(4, 4, 202, 128);
  radar.beginPath();
  radar.moveTo(105, 4);
  radar.lineTo(105, 132);
  radar.stroke();
  radar.beginPath();
  radar.arc(105, 68, 17, 0, Math.PI * 2);
  radar.stroke();
  for (const p of view.players) {
    if (p.sentOff) continue;
    radar.fillStyle =
      p.id === view.controlled
        ? "#fff"
        : p.team
          ? selection?.away.color || "#f59e0b"
          : selection?.home.color || "#22d3ee";
    radar.beginPath();
    radar.arc(
      105 + p.x * 1.9,
      68 + p.z * 1.87,
      p.id === view.controlled ? 3.5 : 2.4,
      0,
      Math.PI * 2,
    );
    radar.fill();
  }
  radar.fillStyle = "#fff";
  radar.fillRect(103 + view.ball.x * 1.9, 66 + view.ball.z * 1.87, 4, 4);
}
function resize() {
  if (immersive?.presenting) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (frame === 0) {
    const portrait = camera.aspect < 0.75;
    camera.up.set(portrait ? 1 : 0, portrait ? 0 : 1, 0);
    camera.position.set(
      0,
      portrait ? 170 : sourcedVenue ? 30 : 51,
      portrait ? 0.01 : sourcedVenue ? 38 : 53,
    );
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }
}
addEventListener("resize", resize);
resize();
substitutionsPanel = createSubstitutionPanel(
  () => match,
  () => {
    persistMatch();
    $("player-search").dispatchEvent(new Event("input"));
  },
  t,
);
if (!attract)
  crowdAudio = createRecordedCrowd({
    button: $("crowd-toggle"),
    status: $("crowd-status"),
    volume: () => config().volume ?? 0.6,
    isPaused: () => paused,
  });
if (!attract)
  commentator = createMatchCommentator({
    button: $("commentary-toggle"),
    status: $("commentary-status"),
    volume: () => config().volume ?? 0.6,
  });
if (!attract)
  immersive = createImmersiveFootball({
    renderer,
    scene,
    camera,
    button: $("vr-enter"),
    status: $("vr-status"),
    view: $("vr-view"),
    getMatch: () => match,
    isPaused: () => paused,
    t,
    clock: () =>
      match.training ? t("Training") : periodClock(match.time, selection),
    onPause: () => {
      if (!paused && match.phase !== "finished") togglePause();
    },
    onLeave: () => {
      shot = false;
      charge = 0;
      xrShotHeld = false;
      if (!paused && match.phase !== "finished") togglePause();
      resize();
    },
  });
function immersiveInput() {
  const input = immersive.input(),
    wasPaused = paused;
  for (const action of input.actions) {
    if (action === "exit") immersive.end().catch(() => {});
    else if (action === "pause") togglePause();
    else perform(action);
  }
  if (input.shooting && !xrShotHeld && !wasPaused && !paused) shot = true;
  if (!input.shooting && xrShotHeld && shot) {
    if (!paused) perform("shoot");
    shot = false;
  }
  xrShotHeld = input.shooting;
  return input;
}
// Bounded diagnostics expose real state for verification, without a gameplay mutation API.
$("menu").disabled = false;
window.adigunMatch = {
  snapshot: () => ({
    score: [...match.score],
    characters: characters?.diagnostics() || null,
    ...(match.shootout ? { shootout: structuredClone(match.shootout) } : {}),
    penalty: match.penalty ? structuredClone(match.penalty) : null,
    phase: match.phase,
    half: match.half,
    cards: structuredClone(match.cards || []),
    substitutions: structuredClone(match.substitutions),
    vr: immersive?.diagnostics() || null,
    weather: weatherEffects?.diagnostics() || null,
    pitchSurface: pitchSurface?.diagnostics() || null,
    commentary: commentator?.diagnostics() || null,
    crowd: crowdAudio?.diagnostics() || null,
    supporters: humanSupporters.diagnostics(),
    venue: venueDiagnostics(),
    portrait: playerPortrait.diagnostics(),
    attackDirections: [match.attackDirection(0), match.attackDirection(1)],
    time: match.time,
    players: match.players.map((p) => ({
      id: p.id,
      gk: !!p.gk,
      sentOff: !!p.sentOff,
      rendered: models[p.id].g.visible,
      externalId: p.externalId,
      name: p.name,
      number: p.number,
      angle: p.angle,
      x: p.x,
      z: p.z,
    })),
    controlled: match.controlled,
    ball: { ...match.ball },
    stats: { ...match.stats },
    offside: {
      pending: match.offside ? structuredClone(match.offside) : null,
      calls: [...match.offsides],
    },
    paused,
    frames: match.frames.length,
    replaying,
    replayTime,
    renderedFrames: renderer.info.render.frame,
    camera: {
      mode: cameraMode,
      position: camera.position.toArray(),
      right: [camera.matrixWorld.elements[0], camera.matrixWorld.elements[2]],
      up: [camera.matrixWorld.elements[4], camera.matrixWorld.elements[6]],
    },
    renderer: {
      width: renderer.domElement.width,
      height: renderer.domElement.height,
    },
  }),
};
let lastAttract = 0,
  lastViewTime = performance.now();
function loop(now) {
  if (attract && now - lastAttract < 1000 / 24) return;
  if (attract) {
    const ratio = backdropBudget.sample(
      lastAttract ? now - lastAttract : 1000 / 24,
    );
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
    lastAttract = now;
  }
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!visible && !immersive?.presenting) return;
  frame++;
  const pad = attract
    ? { x: 0, z: 0 }
    : immersive?.presenting
      ? immersiveInput()
      : gamepad();
  crowdAudio?.sync();
  humanSupporters.update(dt, paused, match.weather);
  // Poll controls every frame, but redraw a paused flat scene only when it changes.
  if (paused && !renderer.xr.isPresenting) {
    const key = JSON.stringify([
      match.phase,
      match.half,
      match.score,
      match.controlled,
      cameraMode,
      match.weather,
      match.substitutions.length,
      prefs.language,
      prefs.theme,
      innerWidth,
      innerHeight,
      characters?.state.status,
      characters?.state.loaded,
      pitchSurface?.diagnostics().status,
      humanSupporters.diagnostics().status,
      replaying,
    ]);
    if (key === lastPausedKey) return;
    lastPausedKey = key;
  } else lastPausedKey = null;
  if (attract) {
    if (match.phase === "halftime") match.startSecondHalf();
    if (match.phase === "finished")
      match = createMatch({
        weather: match.weather,
        selection,
        duration: periodSettings(selection).duration,
      });
    match.tick(dt, directAttract(match, now / 1000));
  }
  if (!paused && !attract && !replaying) {
    if (shot) charge = Math.min(1, charge + dt / 0.95);
    const rawX =
      (keys.has("d") || keys.has("ArrowRight") ? 1 : 0) -
      (keys.has("a") || keys.has("ArrowLeft") ? 1 : 0) +
      pad.x;
    const rawZ =
      (keys.has("s") || keys.has("ArrowDown") ? 1 : 0) -
      (keys.has("w") || keys.has("ArrowUp") ? 1 : 0) +
      pad.z;
    match.tick(dt, {
      ...(match.shootout ||
      (match.penalty &&
        (match.penalty.status !== "flight" ||
          match.penalty.team !== match.userTeam))
        ? { x: rawX, z: rawZ }
        : cameraMovement(
            rawX,
            rawZ,
            {
              x: camera.matrixWorld.elements[0],
              z: camera.matrixWorld.elements[2],
            },
            {
              x: camera.matrixWorld.elements[4],
              z: camera.matrixWorld.elements[6],
            },
          )),
      sprint: keys.has("Shift") || pad.sprint,
    });
    for (const e of match.events) {
      commentator?.narrate(e, match, selection);
      if (e.type === "goal") {
        crowdAudio?.goal();
        humanSupporters.goal();
        announce(
          "GOAL · " + (e.team ? selection?.away.name : selection?.home.name),
          3,
        );
        sound(660, 0.6);
        const p = [...(navigator.getGamepads?.() || [])].find(Boolean);
        if (config().vibration)
          p?.vibrationActuator
            ?.playEffect("dual-rumble", {
              duration: 500,
              strongMagnitude: 0.6,
              weakMagnitude: 0.5,
            })
            .catch(() => {});
      }
      if (e.type === "penalty") announce(e.label);
      if (e.type === "restart") announce(e.label);
      if (e.type === "foul" || e.type === "abandoned") showDiscipline(e);
      if (e.type === "halftime") showHalftime();
      if (e.type === "fulltime") {
        recordResult();
        paused = true;
        crowdAudio?.sync(true);
        $("match-summary").textContent =
          `${periodSettings(selection).label} · ${selection?.home.name} ${match.score[0]} — ${match.score[1]} ${selection?.away.name}`;
        $("resume").textContent = t("Play again ↗");
        $("pause").showModal();
      }
    }
  }
  let replayFrame;
  if (replaying) {
    const frames = match.replay.length ? match.replay : match.frames;
    if (!paused) replayTime += dt * replayRate;
    if (replayTime > frames.at(-1).recorded - frames[0].recorded + 0.35) {
      replaying = false;
      announce("BACK TO MATCH");
    } else replayFrame = sampleReplay(frames, replayTime);
  }
  const view = replayFrame ?? match;
  const cp = view.players[view.controlled];
  const motionDt = replayFrame ? dt * replayRate : dt;
  for (let i = 0; i < models.length; i++) {
    const p = replayFrame?.players[i] || match.players[i],
      { g, limbs } = models[i];
    g.visible = !p.sentOff;
    const distance = g.position.distanceTo(new THREE.Vector3(p.x, 0, p.z));
    const moved = distance > 0.004;
    g.position.set(p.x, 0, p.z);
    g.rotation.y = p.angle;
    const identity = { ...match.players[i], ...p };
    if (models[i].displayedNumber !== identity.number) {
      const context = models[i].labelCanvas.getContext("2d");
      context.clearRect(0, 0, 64, 64);
      context.strokeText(String(identity.number), 32, 48);
      context.fillText(String(identity.number), 32, 48);
      models[i].label.material.map.needsUpdate = true;
      models[i].displayedNumber = identity.number;
    }
    if (models[i].rig)
      characters?.update(
        models[i],
        motionDt > 0 ? distance / motionDt : 0,
        motionDt,
        paused,
        identity,
      );
    else if (!paused && moved) {
      limbs.forEach(
        (l, n) =>
          (l.rotation.x = Math.sin(now * 0.012 + (n % 2) * Math.PI) * 0.45),
      );
    } else limbs.forEach((l) => (l.rotation.x = 0));
  }
  const b = replayFrame?.ball || match.ball;
  ballMesh.position.set(b.x, b.y, b.z);
  ballMesh.rotation.z -= b.vx * motionDt;
  ballMesh.rotation.x += b.vz * motionDt;
  ring.position.set(cp.x, 0.025, cp.z);
  arrow.position.set(cp.x, 3.4 + Math.sin(now * 0.004) * 0.08, cp.z);
  const activePenalty = !replaying ? match.penalty : null;
  const portrait = !attract && !activePenalty && camera.aspect < 0.75;
  const broadcast =
    !activePenalty && !attract && cameraMode === 0
      ? broadcastView(b, portrait)
      : null;
  const target = broadcast
    ? new THREE.Vector3(...broadcast.target)
    : activePenalty
      ? new THREE.Vector3(activePenalty.direction * 50.5, 1.1, 0)
      : portrait
        ? new THREE.Vector3(
            cameraMode === 1 ? 0 : cp.x,
            0,
            cameraMode === 1 ? 0 : cp.z,
          )
        : cameraMode === 2
          ? new THREE.Vector3(cp.x, 1, cp.z)
          : new THREE.Vector3(b.x * 0.55, 0, b.z * 0.4);
  const cam = broadcast
    ? new THREE.Vector3(...broadcast.eye)
    : attract
      ? new THREE.Vector3(
          b.x * 0.3 + Math.sin(now * 0.00012) * 8,
          30 + Math.sin(now * 0.00008) * 4,
          56,
        )
      : activePenalty
        ? new THREE.Vector3(activePenalty.direction * 30.5, 5.8, 0)
        : portrait
          ? new THREE.Vector3(
              target.x,
              cameraMode === 1 ? 170 : 36,
              target.z + 0.01,
            )
          : cameraMode === 1
            ? new THREE.Vector3(target.x, 80, target.z + 0.01)
            : cameraMode === 2
              ? new THREE.Vector3(
                  cp.x - match.attackDirection(match.userTeam) * 6,
                  2.7,
                  cp.z + 6,
                )
              : new THREE.Vector3(target.x, 30, 38);
  if (sourcedVenue && !portrait && cameraMode === 2 && !activePenalty) {
    cam.x = Math.max(-51, Math.min(51, cam.x));
    cam.z = Math.max(-33, Math.min(33, cam.z));
  }
  if (immersive?.presenting) immersive.update();
  else {
    camera.up.set(portrait ? 1 : 0, portrait ? 0 : 1, 0);
    camera.position.lerp(
      cam,
      1 -
        Math.exp(
          -Math.min(0.25, Math.max(dt, (now - lastViewTime) / 1000)) *
            (broadcast ? 5 : 2),
        ),
    );
    lastViewTime = now;
    camera.lookAt(target);
  }
  if (!paused) weatherEffects?.update(dt);
  renderer.render(scene, camera);
  if (!attract) {
    $("score").textContent = `${view.score[0]} : ${view.score[1]}`;
    $("model-status").hidden =
      !characters || characters.state.status === "ready";
    $("model-status").textContent =
      characters?.state.status === "error"
        ? "Player models failed to load. Reload to retry."
        : "Loading player models…";
    $("clock").textContent = match.shootout
      ? "PENALTIES"
      : match.training
        ? t("Training")
        : periodClock(view.time, selection);
    const penalty = match.shootout || match.penalty;
    document.body.classList.toggle("penalty-mode", !!match.penalty);
    document.body.classList.toggle(
      "penalty-defending",
      !!match.penalty && match.penalty.team !== match.userTeam,
    );
    const penaltyTeam = penalty?.turn ?? penalty?.team;
    $("penalty-help").hidden = !penalty;
    $("penalty-targets").hidden =
      !penalty || penaltyTeam !== match.userTeam || penalty.status !== "aim";
    if (penalty) {
      const s = penalty;
      $("penalty-help").textContent =
        s.status === "setup"
          ? "PENALTY KICK · Preparing the mark"
          : match.penalty?.status === "flight"
            ? s.extended
              ? "EXTENDED PENALTY · Kick in progress"
              : "PENALTY IN PLAY"
            : penaltyTeam === match.userTeam
              ? `YOUR KICK · Aim ← → / ↑ ↓ or stick · Hold/release K, □ or Shoot · Aim ${(s.aimZ * (s.direction || 1)).toFixed(1)} m / height ${s.aimHeight.toFixed(1)} m`
              : "DEFEND · Move keeper ← → or left stick · Opponent kicks after the ready interval";
    }
    $("player").textContent = `${cp.name.toUpperCase()} · ${cp.number}`;
    playerPortrait.update(cp.externalId);
    $("stamina").style.width = `${cp.stamina * 100}%`;
    $("power").style.width = `${charge * 100}%`;
    announcement -= paused ? 0 : dt;
    $("announcement").style.opacity = announcement > 0 ? "1" : "0";
    if (frame % 3 === 0) drawRadar(view);
  }
}
renderer.setAnimationLoop(loop);
