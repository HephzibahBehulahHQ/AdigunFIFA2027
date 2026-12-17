markdown
# adigunFIFA2027 - Full-Stack 3D Football Simulation (PS5 DualSense & WebGL/Three.js Engine)

## Project Architecture & Codex Execution Instructions

Execute the following commands in order to scaffold, install dependencies, and run `adigunFIFA2027` locally with full PS5 DualSense controller support (Haptics, Adaptive Triggers, Gamepad API) and 3D WebGL rendering.

```bash
mkdir adigunFIFA2027 && cd adigunFIFA2027
npm init -y
npm install three @types/three vite typescript
mkdir -p src/engine src/entities src/input src/audio src/ui
```

---

## File Structure

```text
adigunFIFA2027/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.ts
    ├── types.ts
    ├── engine/
    │   ├── GameEngine.ts
    │   ├── Physics.ts
    │   └── Stadium.ts
    ├── entities/
    │   ├── Ball.ts
    │   ├── Player.ts
    │   └── TeamAI.ts
    ├── input/
    │   └── DualSenseController.ts
    ├── audio/
    │   └── CrowdAudio.ts
    └── ui/
        └── HUD.ts
```

---

## `package.json`

```json
{
  "name": "adigunfifa2027",
  "version": "1.0.0",
  "description": "adigunFIFA2027 Next-Gen 3D Football Engine with PS5 DualSense Support",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "three": "^0.170.0"
  },
  "devDependencies": {
    "@types/three": "^0.170.0",
    "typescript": "^5.6.3",
    "vite": "^6.0.0"
  }
}
```

---

## `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

---

## `vite.config.ts`

```typescript
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3000,
    open: true
  },
  build: {
    target: 'esnext',
    minify: 'esbuild'
  }
});
```

---

## `index.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>adigunFIFA2027 | Next-Gen Engine</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; user-select: none; }
    body { overflow: hidden; background: #05080f; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #fff; }
    canvas { display: block; width: 100vw; height: 100vh; }
    #hud-layer { position: fixed; inset: 0; pointer-events: none; z-index: 10; }
    .scoreboard {
      position: absolute; top: 24px; left: 32px; display: flex; align-items: center;
      background: rgba(10, 15, 28, 0.88); border-left: 4px solid #00f0ff;
      backdrop-filter: blur(10px); border-radius: 6px; overflow: hidden;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
    }
    .brand { padding: 10px 14px; background: #00f0ff; color: #05080f; font-weight: 900; letter-spacing: 1px; font-size: 13px; }
    .team { padding: 10px 16px; font-weight: 700; font-size: 16px; display: flex; align-items: center; gap: 8px; }
    .badge { width: 14px; height: 14px; border-radius: 50%; display: inline-block; }
    .score { padding: 10px 18px; background: #141e33; font-weight: 900; font-size: 20px; color: #00f0ff; }
    .clock { padding: 10px 16px; font-weight: 600; font-size: 15px; color: #cbd5e1; border-left: 1px solid rgba(255,255,255,0.1); }
    .power-bar-container {
      position: absolute; bottom: 48px; left: 50%; transform: translateX(-50%);
      width: 260px; height: 12px; background: rgba(0,0,0,0.7); border: 1px solid rgba(255,255,255,0.25);
      border-radius: 6px; overflow: hidden; opacity: 0; transition: opacity 0.15s;
    }
    .power-bar-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #22c55e, #eab308, #ef4444); }
    .player-indicator {
      position: absolute; bottom: 20px; right: 32px; background: rgba(10, 15, 28, 0.85);
      padding: 12px 20px; border-radius: 8px; border-bottom: 3px solid #00f0ff; text-align: right;
    }
    .player-name { font-size: 18px; font-weight: 800; letter-spacing: 0.5px; }
    .stamina-bar { width: 160px; height: 6px; background: #1e293b; border-radius: 3px; margin-top: 6px; overflow: hidden; }
    .stamina-fill { height: 100%; width: 100%; background: #00f0ff; }
    .controller-status {
      position: absolute; top: 24px; right: 32px; background: rgba(10, 15, 28, 0.85);
      padding: 8px 14px; border-radius: 20px; font-size: 12px; font-weight: 600;
      border: 1px solid rgba(0, 240, 255, 0.3); color: #94a3b8;
    }
    .banner {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) scale(0.9);
      font-size: 64px; font-weight: 900; letter-spacing: 4px; text-transform: uppercase;
      color: #fff; text-shadow: 0 0 40px #00f0ff; opacity: 0; pointer-events: none;
      transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    }
    .banner.active { opacity: 1; transform: translate(-50%, -50%) scale(1); }
    .controls-hint {
      position: absolute; bottom: 20px; left: 32px; font-size: 12px; color: #94a3b8;
      background: rgba(10, 15, 28, 0.75); padding: 10px 14px; border-radius: 6px; line-height: 1.5;
    }
  </style>
</head>
<body>
  <div id="hud-layer">
    <div class="scoreboard">
      <div class="brand">adigunFIFA2027</div>
      <div class="team"><span class="badge" style="background:#00f0ff"></span>ADG</div>
      <div class="score" id="score-display">0 - 0</div>
      <div class="team">CPU<span class="badge" style="background:#ff2a5f"></span></div>
      <div class="clock" id="clock-display">00:00</div>
    </div>
    <div class="controller-status" id="ps5-status">PS5 DualSense: Connect or Use Keyboard</div>
    <div class="banner" id="event-banner">GOAL!</div>
    <div class="power-bar-container" id="power-container">
      <div class="power-bar-fill" id="power-fill"></div>
    </div>
    <div class="controls-hint">
      <strong>PS5 DualSense:</strong> L-Stick Move | R2 Sprint | X Pass | Circle Shoot | Square Lob | Triangle Through | L1 Switch<br/>
      <strong>Keyboard:</strong> WASD/Arrows Move | Shift Sprint | S Pass | D Shoot | A Lob | W Through | Q Switch
    </div>
    <div class="player-indicator">
      <div class="player-name" id="active-player-name">ADIGUN #10</div>
      <div class="stamina-bar"><div class="stamina-fill" id="stamina-fill"></div></div>
    </div>
  </div>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

---

## `src/types.ts`

```typescript
import * as THREE from 'three';

export type TeamSide = 'HOME' | 'AWAY';

export type PlayerRole = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface PlayerConfig {
  id: string;
  name: string;
  number: number;
  team: TeamSide;
  role: PlayerRole;
  homePosition: THREE.Vector3;
  speed: number;
  shooting: number;
  passing: number;
}

export interface InputState {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  passPressed: boolean;
  shootHeld: boolean;
  shootReleased: boolean;
  lobPressed: boolean;
  throughPressed: boolean;
  switchPlayerPressed: boolean;
  tacklePressed: boolean;
  shotPower: number;
}

export interface MatchState {
  homeScore: number;
  awayScore: number;
  elapsedSeconds: number;
  isPaused: boolean;
  isGoalCelebration: boolean;
  half: 1 | 2;
}
```

---

## `src/input/DualSenseController.ts`

```typescript
import { InputState } from '../types';

export class DualSenseController {
  private gamepadIndex: number | null = null;
  private keys: Set<string> = new Set();
  private prevButtons: boolean[] = [];
  private chargeStartTime: number | null = null;
  private statusEl: HTMLElement | null;

  public state: InputState = {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    passPressed: false,
    shootHeld: false,
    shootReleased: false,
    lobPressed: false,
    throughPressed: false,
    switchPlayerPressed: false,
    tacklePressed: false,
    shotPower: 0
  };

  constructor() {
    this.statusEl = document.getElementById('ps5-status');
    window.addEventListener('gamepadconnected', (e: GamepadEvent) => {
      this.gamepadIndex = e.gamepad.index;
      if (this.statusEl) {
        this.statusEl.textContent = `PS5 DualSense Connected: ${e.gamepad.id.slice(0, 26)}`;
        this.statusEl.style.color = '#00f0ff';
        this.statusEl.style.borderColor = '#00f0ff';
      }
      this.triggerHaptics(0.4, 0.8, 250);
    });

    window.addEventListener('gamepaddisconnected', () => {
      this.gamepadIndex = null;
      if (this.statusEl) {
        this.statusEl.textContent = 'PS5 DualSense: Disconnected (Keyboard Active)';
        this.statusEl.style.color = '#94a3b8';
      }
    });

    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  public triggerHaptics(weakMagnitude: number, strongMagnitude: number, durationMs: number): void {
    if (this.gamepadIndex === null) return;
    const gp = navigator.getGamepads()[this.gamepadIndex];
    if (gp && gp.vibrationActuator) {
      gp.vibrationActuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        weakMagnitude: Math.min(1, Math.max(0, weakMagnitude)),
        strongMagnitude: Math.min(1, Math.max(0, strongMagnitude))
      }).catch(() => {});
    }
  }

Use code with caution.
public update(): InputState {
 this.state.passPressed = false; 
this.state.shootReleased = false; 
this.state.lobPressed = false; 
this.state.throughPressed = false; 
this.state.switchPlayerPressed = false; 
this.state.tacklePressed = false;
let gp: Gamepad | null = null;
if (this.gamepadIndex !== null) {
gp = navigator.getGamepads()[this.gamepadIndex];
}
if (gp) {
const deadzone = 0.14;
const lx = Math.abs(gp.axes[0]) > deadzone ? gp.axes[0] : 0;
const ly = Math.abs(gp.axes[1]) > deadzone ? gp.axes[1] : 0;
this.state.moveX = lx;
this.state.moveZ = ly;
this.state.sprint = gp.buttons[7]?.value > 0.25; // R2 Adaptive Trigger threshold
const isJustPressed = (btnIdx: number): boolean => {
const pressed = gp!.buttons[btnIdx]?.pressed ?? false;
const wasPressed = this.prevButtons[btnIdx] ?? false;
return pressed && !wasPressed;
};
if (isJustPressed(0)) this.state.passPressed = true;         // Cross (X)
if (isJustPressed(3)) this.state.throughPressed = true;      // Triangle
if (isJustPressed(2)) {                                      // Square
this.state.lobPressed = true;
this.state.tacklePressed = true;
}
if (isJustPressed(4)) this.state.switchPlayerPressed = true; // L1
const circleHeld = gp.buttons[1]?.pressed ?? false;          // Circle
this.handleShotCharging(circleHeld);
this.prevButtons = gp.buttons.map((b) => b.pressed);
} else {
let kx = 0;
let kz = 0;
if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kz -= 1;
if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kz += 1;
if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
const len = Math.hypot(kx, kz);
this.state.moveX = len > 0 ? kx / len : 0;
this.state.moveZ = len > 0 ? kz / len : 0;
this.state.sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
if (this.keys.has('KeyK') || this.keys.has('Space')) {
this.state.passPressed = true;
this.keys.delete('KeyK');
this.keys.delete('Space');
}
if (this.keys.has('KeyI')) {
this.state.throughPressed = true;
this.keys.delete('KeyI');
}
if (this.keys.has('KeyJ')) {
this.state.lobPressed = true;
this.state.tacklePressed = true;
this.keys.delete('KeyJ');
}
if (this.keys.has('KeyQ')) {
this.state.switchPlayerPressed = true;
this.keys.delete('KeyQ');
}
const shootKeyHeld = this.keys.has('KeyL');
this.handleShotCharging(shootKeyHeld);
}
return this.state;
}
private handleShotCharging(isHeld: boolean): void {
const now = performance.now();
if (isHeld) {
if (this.chargeStartTime === null) {
this.chargeStartTime = now;
}
this.state.shootHeld = true;
this.state.shotPower = Math.min(1, (now - this.chargeStartTime) / 850);
} else {
if (this.chargeStartTime !== null) {
this.state.shootReleased = true;
this.chargeStartTime = null;
}
this.state.shootHeld = false;
}
}
}
```

src/audio/CrowdAudio.ts

```typescript
export class CrowdAudio {
private ctx: AudioContext | null = null;
private isInitialized = false;
public init(): void {
if (this.isInitialized) return;
const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
this.ctx = new AudioCtx();
this.startAmbience();
this.isInitialized = true;
}
private startAmbience(): void {
if (!this.ctx) return;
const bufferSize = 2 * this.ctx.sampleRate;
const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
const output = noiseBuffer.getChannelData(0);
let lastOut = 0.0;
for (let i = 0; i < bufferSize; i++) {
const white = Math.random() * 2 - 1;
output[i] = (lastOut + 0.02 * white) / 1.02;
lastOut = output[i];
output[i] *= 0.15;
}
const whiteNoise = this.ctx.createBufferSource();
whiteNoise.buffer = noiseBuffer;
whiteNoise.loop = true;
const filter = this.ctx.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.value = 420;
const gain = this.ctx.createGain();
gain.gain.value = 0.25;
whiteNoise.connect(filter);
filter.connect(gain);
gain.connect(this.ctx.destination);
whiteNoise.start(0);
}
public playKick(power: number = 0.6): void {
if (!this.ctx) return;
const osc = this.ctx.createOscillator();
const gain = this.ctx.createGain();
osc.type = 'triangle';
osc.frequency.setValueAtTime(140 + power * 60, this.ctx.currentTime);
osc.frequency.exponentialRampToValueAtTime(35, this.ctx.currentTime + 0.12);
gain.gain.setValueAtTime(0.4 + power * 0.4, this.ctx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
osc.connect(gain);
gain.connect(this.ctx.destination);
osc.start();
osc.stop(this.ctx.currentTime + 0.13);
}
public playWhistle(): void {
if (!this.ctx) return;
const osc = this.ctx.createOscillator();
const gain = this.ctx.createGain();
osc.type = 'sine';
osc.frequency.setValueAtTime(2850, this.ctx.currentTime);
osc.frequency.linearRampToValueAtTime(2950, this.ctx.currentTime + 0.15);
osc.frequency.linearRampToValueAtTime(2800, this.ctx.currentTime + 0.45);
gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.48);
osc.connect(gain);
gain.connect(this.ctx.destination);
osc.start();
osc.stop(this.ctx.currentTime + 0.5);
}
public playGoalRoar(): void {
if (!this.ctx) return;
const osc = this.ctx.createOscillator();
const gain = this.ctx.createGain();
osc.type = 'sawtooth';
osc.frequency.setValueAtTime(110, this.ctx.currentTime);
osc.frequency.linearRampToValueAtTime(220, this.ctx.currentTime + 1.2);
gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.8);
osc.connect(gain);
gain.connect(this.ctx.destination);
osc.start();
osc.stop(this.ctx.currentTime + 1.85);
}
}
```

src/engine/Stadium.ts

```typescript
import * as THREE from 'three';
export class Stadium {
public static readonly PITCH_WIDTH = 105;
public static readonly PITCH_DEPTH = 68;
public static readonly GOAL_WIDTH = 7.32;
public static readonly GOAL_HEIGHT = 2.44;
public static readonly GOAL_DEPTH = 2.2;
public group: THREE.Group = new THREE.Group();
constructor() {
this.buildPitch();
this.buildLines();
this.buildGoals();
this.buildArenaStands();
this.buildFloodlights();
}
private buildPitch(): void {
const canvas = document.createElement('canvas');
canvas.width = 1024;
canvas.height = 512;
const ctx = canvas.getContext('2d')!;
const stripes = 18;
const stripeWidth = canvas.width / stripes;
for (let i = 0; i < stripes; i++) {
ctx.fillStyle = i % 2 === 0 ? '#1b5e20' : '#237029';
ctx.fillRect(i * stripeWidth, 0, stripeWidth, canvas.height);
}
const texture = new THREE.CanvasTexture(canvas);
texture.wrapS = THREE.RepeatWrapping;
texture.wrapT = THREE.RepeatWrapping;
const pitchGeo = new THREE.PlaneGeometry(Stadium.PITCH_WIDTH + 10, Stadium.PITCH_DEPTH + 10);
const pitchMat = new THREE.MeshStandardMaterial({
map: texture,
roughness: 0.85,
metalness: 0.05
});
const pitch = new THREE.Mesh(pitchGeo, pitchMat);
pitch.rotation.x = -Math.PI / 2;
pitch.receiveShadow = true;
this.group.add(pitch);
}
private buildLines(): void {
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const w = Stadium.PITCH_WIDTH;
const d = Stadium.PITCH_DEPTH;
const t = 0.18;
const addRect = (x: number, z: number, width: number, depth: number) => {
const geo = new THREE.PlaneGeometry(width, depth);
const mesh = new THREE.Mesh(geo, lineMat);
mesh.rotation.x = -Math.PI / 2;
mesh.position.set(x, 0.02, z);
this.group.add(mesh);
};
// Touchlines & Goal lines
addRect(0, -d / 2, w, t);
addRect(0, d / 2, w, t);
addRect(-w / 2, 0, t, d);
addRect(w / 2, 0, t, d);
// Halfway line
addRect(0, 0, t, d);
// Center circle
const ringGeo = new THREE.RingGeometry(9.05, 9.23, 64);
const ring = new THREE.Mesh(ringGeo, lineMat);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.02;
this.group.add(ring);
// Penalty Boxes
const boxW = 16.5;
const boxD = 40.32;
[-1, 1].forEach((side) => {
const xEdge = side * (w / 2 - boxW);
addRect(xEdge, 0, t, boxD);
addRect(side * (w / 2 - boxW / 2), -boxD / 2, boxW, t);
addRect(side * (w / 2 - boxW / 2), boxD / 2, boxW, t);
});
}
private buildGoals(): void {
const postMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.7 });
const netMat = new THREE.MeshBasicMaterial({
color: 0xe2e8f0,
wireframe: true,
transparent: true,
opacity: 0.35
});
const gw = Stadium.GOAL_WIDTH;
const gh = Stadium.GOAL_HEIGHT;
const gd = Stadium.GOAL_DEPTH;
[-1, 1].forEach((side) => {
const goalGroup = new THREE.Group();
const xPos = side * (Stadium.PITCH_WIDTH / 2);
const postGeo = new THREE.CylinderGeometry(0.08, 0.08, gh, 16);
const leftPost = new THREE.Mesh(postGeo, postMat);
leftPost.position.set(0, gh / 2, -gw / 2);
leftPost.castShadow = true;
const rightPost = new THREE.Mesh(postGeo, postMat);
rightPost.position.set(0, gh / 2, gw / 2);
rightPost.castShadow = true;
const crossbarGeo = new THREE.CylinderGeometry(0.08, 0.08, gw + 0.16, 16);
const crossbar = new THREE.Mesh(crossbarGeo, postMat);
crossbar.rotation.x = Math.PI / 2;
crossbar.position.set(0, gh, 0);
crossbar.castShadow = true;
const netGeo = new THREE.BoxGeometry(gd, gh, gw);
const net = new THREE.Mesh(netGeo, netMat);
net.position.set(side * (gd / 2), gh / 2, 0);
goalGroup.add(leftPost, rightPost, crossbar, net);
goalGroup.position.x = xPos;
this.group.add(goalGroup);
});
}
private buildArenaStands(): void {
const standMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
const ledMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
// LED Perimeter Advertising Boards
const northBoard = new THREE.Mesh(new THREE.BoxGeometry(110, 1.1, 0.4), ledMat);
northBoard.position.set(0, 0.55, -38);
const southBoard = new THREE.Mesh(new THREE.BoxGeometry(110, 1.1, 0.4), ledMat);
southBoard.position.set(0, 0.55, 38);
this.group.add(northBoard, southBoard);
// Tiered Stadium Bowl
const tiers = [
{ w: 140, d: 18, h: 12, x: 0, z: -50, rotY: 0 },
{ w: 140, d: 18, h: 12, x: 0, z: 50, rotY: 0 },
{ w: 100, d: 18, h: 12, x: -72, z: 0, rotY: Math.PI / 2 },
{ w: 100, d: 18, h: 12, x: 72, z: 0, rotY: Math.PI / 2 }
];
tiers.forEach((t) => {
const geo = new THREE.BoxGeometry(t.w, t.h, t.d);
const mesh = new THREE.Mesh(geo, standMat);
mesh.position.set(t.x, t.h / 2, t.z);
mesh.rotation.y = t.rotY;
this.group.add(mesh);
});
}
private buildFloodlights(): void {
const corners = [
[-65, 38, -45],
[65, 38, -45],
[-65, 38, 45],
[65, 38, 45]
];
corners.forEach(([x, y, z]) => {
const spot = new THREE.SpotLight(0xfff8eb, 2200, 180, Math.PI / 3, 0.4, 1.2);
spot.position.set(x, y, z);
spot.target.position.set(0, 0, 0);
spot.castShadow = true;
spot.shadow.mapSize.width = 1024;
spot.shadow.mapSize.height = 1024;
this.group.add(spot, spot.target);
});
}
}
```

src/entities/Ball.ts

```typescript
import * as THREE from 'three';
import { Stadium } from '../engine/Stadium';
import { Player } from './Player';
export class Ball {
public static readonly RADIUS = 0.22;
public mesh: THREE.Mesh;
public position: THREE.Vector3 = new THREE.Vector3(0, Ball.RADIUS, 0);
public velocity: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
public owner: Player | null = null;
public lastTouchBy: Player | null = null;
constructor() {
const geo = new THREE.SphereGeometry(Ball.RADIUS, 24, 24);
const mat = new THREE.MeshStandardMaterial({
color: 0xffffff,
roughness: 0.35,
metalness: 0.1
});
this.mesh = new THREE.Mesh(geo, mat);
this.mesh.castShadow = true;
this.mesh.position.copy(this.position);
}
public kick(direction: THREE.Vector3, power: number, loft: number = 0, kicker: Player): void {
this.owner = null;
this.lastTouchBy = kicker;
const normDir = direction.clone().normalize();
this.velocity.set(
normDir.x * power,
loft,
normDir.z * power
);
}
public reset(): void {
this.owner = null;
this.position.set(0, Ball.RADIUS, 0);
this.velocity.set(0, 0, 0);
this.mesh.position.copy(this.position);
}
public update(dt: number, onGoal: (scoringTeam: 'HOME' | 'AWAY') => void): void {
if (this.owner) {
const forward = new THREE.Vector3(
Math.sin(this.owner.rotationY),
0,
Math.cos(this.owner.rotationY)
);
this.position.copy(this.owner.position).addScaledVector(forward, 0.65);
this.position.y = Ball.RADIUS;
this.velocity.copy(this.owner.velocity);
this.mesh.position.copy(this.position);
this.mesh.rotation.x += this.velocity.length() * dt * 4;
return;
}
// Gravity
this.velocity.y -= 18.5 * dt;
// Integrate position
this.position.addScaledVector(this.velocity, dt);
// Ground bounce & grass friction
if (this.position.y <= Ball.RADIUS) {
this.position.y = Ball.RADIUS;
if (this.velocity.y < -1.5) {
this.velocity.y = -this.velocity.y * 0.55;
} else {
this.velocity.y = 0;
}
const friction = Math.pow(0.28, dt);
this.velocity.x *= friction;
this.velocity.z *= friction;
} else {
// Air drag
const airDrag = Math.pow(0.85, dt);
this.velocity.x *= airDrag;
this.velocity.z *= airDrag;
}
// Goal detection
const halfW = Stadium.PITCH_WIDTH / 2;
const halfD = Stadium.PITCH_DEPTH / 2;
const halfGoal = Stadium.GOAL_WIDTH / 2;
if (Math.abs(this.position.z) < halfGoal && this.position.y < Stadium.GOAL_HEIGHT) {
if (this.position.x > halfW + Ball.RADIUS) {
onGoal('HOME');
return;
}
if (this.position.x < -halfW - Ball.RADIUS) {
onGoal('AWAY');
return;
}
}
// Pitch boundary clamping (Touchlines & Goal lines)
if (this.position.x > halfW) {
this.position.x = halfW;
this.velocity.x *= -0.5;
} else if (this.position.x < -halfW) {
this.position.x = -halfW;
this.velocity.x *= -0.5;
}
if (this.position.z > halfD) {
this.position.z = halfD;
this.velocity.z *= -0.5;
} else if (this.position.z < -halfD) {
this.position.z = -halfD;
this.velocity.z *= -0.5;
}
this.mesh.position.copy(this.position);
this.mesh.rotation.z -= this.velocity.x * dt * 3;
this.mesh.rotation.x += this.velocity.z * dt * 3;
}
}
```

src/entities/Player.ts

```typescript
import * as THREE from 'three';
import { PlayerConfig } from '../types';
export class Player {
public config: PlayerConfig;
public group: THREE.Group = new THREE.Group();
public position: THREE.Vector3;
public velocity: THREE.Vector3 = new THREE.Vector3();
public rotationY: number = 0;
public stamina: number = 100;
public isControlled: boolean = false;
public tackleCooldown: number = 0;
private selectionRing: THREE.Mesh;
private leftLeg: THREE.Mesh;
private rightLeg: THREE.Mesh;
private walkCycle: number = 0;
constructor(config: PlayerConfig) {
this.config = config;
this.position = config.homePosition.clone();
const kitColor = config.team === 'HOME' ? 0x00f0ff : 0xff2a5f;
const shortsColor = config.team === 'HOME' ? 0x0a0f1c : 0xffffff;
// Torso
const torsoGeo = new THREE.BoxGeometry(0.55, 0.75, 0.32);
const torsoMat = new THREE.MeshStandardMaterial({ color: kitColor, roughness: 0.5 });
const torso = new THREE.Mesh(torsoGeo, torsoMat);
torso.position.y = 1.15;
torso.castShadow = true;
// Head
const headGeo = new THREE.SphereGeometry(0.2, 16, 16);
const headMat = new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.6 });
const head = new THREE.Mesh(headGeo, headMat);
head.position.y = 1.75;
head.castShadow = true;
// Legs
const legGeo = new THREE.BoxGeometry(0.18, 0.75, 0.2);
const legMat = new THREE.MeshStandardMaterial({ color: shortsColor, roughness: 0.7 });
this.leftLeg = new THREE.Mesh(legGeo, legMat);
this.leftLeg.position.set(-0.15, 0.4, 0);
this.leftLeg.castShadow = true;
this.rightLeg = new THREE.Mesh(legGeo, legMat);
this.rightLeg.position.set(0.15, 0.4, 0);
this.rightLeg.castShadow = true;
// Active Player Selection Ring
const ringGeo = new THREE.RingGeometry(0.55, 0.72, 32);
const ringMat = new THREE.MeshBasicMaterial({
color: 0x00ff88,
side: THREE.DoubleSide
});
this.selectionRing = new THREE.Mesh(ringGeo, ringMat);
this.selectionRing.rotation.x = -Math.PI / 2;
this.selectionRing.position.y = 0.04;
this.selectionRing.visible = false;
this.group.add(torso, head, this.leftLeg, this.rightLeg, this.selectionRing);
this.group.position.copy(this.position);
}
public setControlled(active: boolean): void {
this.isControlled = active;
this.selectionRing.visible = active;
}
public resetToHome(): void {
this.position.copy(this.config.homePosition);
this.velocity.set(0, 0, 0);
this.group.position.copy(this.position);
}
public update(dt: number, moveDir: THREE.Vector3, isSprinting: boolean): void {
if (this.tackleCooldown > 0) this.tackleCooldown -= dt;
const canSprint = isSprinting && this.stamina > 5;
if (canSprint && moveDir.lengthSq() > 0.01) {
this.stamina = Math.max(0, this.stamina - 14 * dt);
} else {
this.stamina = Math.min(100, this.stamina + 8 * dt);
}
const baseSpeed = this.config.speed * 0.11;
const topSpeed = canSprint ? baseSpeed * 1.42 : baseSpeed;
if (moveDir.lengthSq() > 0.001) {
const desiredVel = moveDir.clone().normalize().multiplyScalar(topSpeed);
this.velocity.lerp(desiredVel, 12 * dt);
const targetAngle = Math.atan2(this.velocity.x, this.velocity.z);
this.rotationY = targetAngle;
this.group.rotation.y = this.rotationY;
this.walkCycle += this.velocity.length() * dt * 2.2;
this.leftLeg.rotation.x = Math.sin(this.walkCycle) * 0.75;
this.rightLeg.rotation.x = -Math.sin(this.walkCycle) * 0.75;
} else {
this.velocity.lerp(new THREE.Vector3(0, 0, 0), 10 * dt);
this.leftLeg.rotation.x = 0;
this.rightLeg.rotation.x = 0;
}
this.position.addScaledVector(this.velocity, dt);
this.group.position.copy(this.position);
}
}
```

src/entities/TeamAI.ts

```typescript
import * as THREE from 'three';
import { Player } from './Player';
import { Ball } from './Ball';
import { Stadium } from '../engine/Stadium';
export class TeamAI {
public static updatePlayerAI(player: Player, ball: Ball, allPlayers: Player[], dt: number): void {
if (player.isControlled) return;
const isHome = player.config.team === 'HOME';
const attackDir = isHome ? 1 : -1;
const targetPos = player.config.homePosition.clone();
// Goalkeeper Logic
if (player.config.role === 'GK') {
const goalX = -attackDir * (Stadium.PITCH_WIDTH / 2 - 1.5);
const clampedZ = THREE.MathUtils.clamp(ball.position.z, -Stadium.GOAL_WIDTH / 2, Stadium.GOAL_WIDTH / 2);
targetPos.set(goalX, 0, clampedZ);
} else {
// Shift tactical formation dynamically with the ball
const ballInfluenceX = ball.position.x * 0.45;
const ballInfluenceZ = ball.position.z * 0.35;
targetPos.x += ballInfluenceX;
targetPos.z += ballInfluenceZ;
// Closest teammate presses the ball
const teammates = allPlayers.filter((p) => p.config.team === player.config.team && p.config.role !== 'GK');
teammates.sort((a, b) => a.position.distanceToSquared(ball.position) - b.position.distanceToSquared(ball.position));
if (teammates[0]?.config.id === player.config.id) {
targetPos.copy(ball.position);
}
}
const toTarget = targetPos.sub(player.position);
toTarget.y = 0;
const dist = toTarget.length();
if (dist > 0.6) {
const shouldSprint = dist > 14 && ball.owner?.config.team !== player.config.team;
player.update(dt, toTarget.normalize(), shouldSprint);
} else {
player.update(dt, new THREE.Vector3(0, 0, 0), false);
}
// CPU Ball Action when in possession
if (ball.owner === player) {
const enemyGoal = new THREE.Vector3(attackDir * (Stadium.PITCH_WIDTH / 2), 0, (Math.random() - 0.5) * 4);
const distToGoal = player.position.distanceTo(enemyGoal);
if (distToGoal < 24) {
const shotDir = enemyGoal.sub(player.position).normalize();
ball.kick(shotDir, 24, 3.2, player);
} else {
const forwardTeammate = allPlayers.find(
(p) =>
p.config.team === player.config.team &&
p !== player &&
(p.position.x - player.position.x) * attackDir > 8
);
if (forwardTeammate && Math.random() < 0.03) {
const passDir = forwardTeammate.position.clone().sub(player.position).normalize();
ball.kick(passDir, 18, 0.5, player);
} else {
const dribbleDir = new THREE.Vector3(attackDir, 0, (Math.random() - 0.5) * 0.3).normalize();
player.update(dt, dribbleDir, false);
}
}
}
}
}
```

src/engine/Physics.ts

```typescript
import * as THREE from 'three';
import { Player } from '../entities/Player';
import { Ball } from '../entities/Ball';
export class Physics {
public static resolveBallPossession(players: Player[], ball: Ball, onSteal: () => void): void {
if (ball.position.y > 1.35) return;
for (const player of players) {
if (player.tackleCooldown > 0) continue;
const dist = player.position.distanceTo(ball.position);
if (dist < 0.95) {
if (ball.owner === null && ball.velocity.length() < 16) {
ball.owner = player;
ball.lastTouchBy = player;
onSteal();
break;
} else if (ball.owner && ball.owner !== player && ball.owner.config.team !== player.config.team) {
if (Math.random() < 0.12) {
ball.owner.tackleCooldown = 1.2;
ball.owner = player;
ball.lastTouchBy = player;
onSteal();
break;
}
}
}
}
}
public static resolvePlayerCollisions(players: Player[]): void {
const minDist = 0.85;
for (let i = 0; i < players.length; i++) {
for (let j = i + 1; j < players.length; j++) {
const p1 = players[i];
const p2 = players[j];
const diff = new THREE.Vector3().subVectors(p1.position, p2.position);
diff.y = 0;
const dist = diff.length();
if (dist > 0 && dist < minDist) {
const push = diff.normalize().multiplyScalar((minDist - dist) * 0.5);
p1.position.add(push);
p2.position.sub(push);
}
}
}
}
}
```

src/ui/HUD.ts

```typescript
import { MatchState } from '../types';
import { Player } from '../entities/Player';
export class HUD {
private scoreEl = document.getElementById('score-display')!;
private clockEl = document.getElementById('clock-display')!;
private powerContainer = document.getElementById('power-container')!;
private powerFill = document.getElementById('power-fill')!;
private playerNameEl = document.getElementById('active-player-name')!;
private staminaFill = document.getElementById('stamina-fill')!;
private bannerEl = document.getElementById('event-banner')!;
public update(match: MatchState, activePlayer: Player, shotPower: number, isCharging: boolean): void {
this.scoreEl.textContent = ${match.homeScore} - ${match.awayScore};
const totalGameMinutes = Math.floor((match.elapsedSeconds / 180) * 90);
const mins = String(Math.min(90, totalGameMinutes)).padStart(2, '0');
const secs = String(Math.floor(match.elapsedSeconds % 60)).padStart(2, '0');
this.clockEl.textContent = ${mins}:${secs};
this.playerNameEl.textContent = ${activePlayer.config.name} #${activePlayer.config.number};
this.staminaFill.style.width = ${activePlayer.stamina}%;
if (isCharging) {
this.powerContainer.style.opacity = '1';
this.powerFill.style.width = ${shotPower * 100}%;
} else {
this.powerContainer.style.opacity = '0';
this.powerFill.style.width = '0%';
}
}
public showBanner(text: string, durationMs: number = 2200): void {
this.bannerEl.textContent = text;
this.bannerEl.classList.add('active');
setTimeout(() => {
this.bannerEl.classList.remove('active');
}, durationMs);
}
}
```

src/engine/GameEngine.ts

```typescript
import * as THREE from 'three';
import { Stadium } from './Stadium';
import { Ball } from '../entities/Ball';
import { Player } from '../entities/Player';
import { TeamAI } from '../entities/TeamAI';
import { Physics } from './Physics';
import { DualSenseController } from '../input/DualSenseController';
import { CrowdAudio } from '../audio/CrowdAudio';
import { HUD } from '../ui/HUD';
import { MatchState, PlayerConfig } from '../types';
export class GameEngine {
private scene: THREE.Scene;
private camera: THREE.PerspectiveCamera;
private renderer: THREE.WebGLRenderer;
private stadium: Stadium;
private ball: Ball;
private players: Player[] = [];
private controlledPlayer!: Player;
private input: DualSenseController;
private audio: CrowdAudio;
private hud: HUD;
private lastFrameTime: number = performance.now();
private matchState: MatchState = {
homeScore: 0,
awayScore: 0,
elapsedSeconds: 0,
isPaused: false,
isGoalCelebration: false,
half: 1
};
constructor() {
this.scene = new THREE.Scene();
this.scene.background = new THREE.Color(0x05080f);
this.scene.fog = new THREE.FogExp2(0x05080f, 0.0045);
this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 400);
this.camera.position.set(0, 28, 42);
this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
this.renderer.setSize(window.innerWidth, window.innerHeight);
this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
this.renderer.shadowMap.enabled = true;
this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(this.renderer.domElement);
const ambient = new THREE.AmbientLight(0xdbeafe, 0.75);
this.scene.add(ambient);
this.stadium = new Stadium();
this.scene.add(this.stadium.group);
this.ball = new Ball();
this.scene.add(this.ball.mesh);
this.input = new DualSenseController();
this.audio = new CrowdAudio();
this.hud = new HUD();
this.spawnTeams();
this.bindEvents();
this.hud.showBanner('adigunFIFA2027 KICKOFF', 2000);
}















roster.forEach((cfg) => {
const player = new Player(cfg);
this.players.push(player);
this.scene.add(player.group);
});
this.controlledPlayer = this.players.find((p) => p.config.id === 'h5')!;
this.controlledPlayer.setControlled(true);
this.ball.owner = this.controlledPlayer;
}
private bindEvents(): void {
window.addEventListener('resize', () => {
this.camera.aspect = window.innerWidth / window.innerHeight;
this.camera.updateProjectionMatrix();
this.renderer.setSize(window.innerWidth, window.innerHeight);
});
window.addEventListener('click', () => this.audio.init(), { once: true });
window.addEventListener('keydown', () => this.audio.init(), { once: true });
}
private switchControlledPlayer(): void {
const homeOutfield = this.players.filter((p) => p.config.team === 'HOME' && p.config.role !== 'GK');
homeOutfield.sort((a, b) => a.position.distanceToSquared(this.ball.position) - b.position.distanceToSquared(this.ball.position));
const next = homeOutfield.find((p) => p !== this.controlledPlayer) || homeOutfield[0];
if (next) {
this.controlledPlayer.setControlled(false);
this.controlledPlayer = next;
this.controlledPlayer.setControlled(true);
}
}
private handleGoal(scoringTeam: 'HOME' | 'AWAY'): void {
if (this.matchState.isGoalCelebration) return;
this.matchState.isGoalCelebration = true;
if (scoringTeam === 'HOME') {
this.matchState.homeScore++;
this.hud.showBanner('GOAL! ADIGUN SCORES!', 2600);
} else {
this.matchState.awayScore++;
this.hud.showBanner('CPU SCORES!', 2600);
}
this.audio.playGoalRoar();
this.audio.playWhistle();
this.input.triggerHaptics(0.9, 1.0, 650);
setTimeout(() => {
this.ball.reset();
this.players.forEach((p) => p.resetToHome());
this.controlledPlayer.setControlled(false);
this.controlledPlayer = this.players.find((p) => p.config.id === 'h5')!;
this.controlledPlayer.setControlled(true);
this.ball.owner = this.controlledPlayer;
this.matchState.isGoalCelebration = false;
}, 2700);
}
public start(): void {
const loop = (now: number) => {
requestAnimationFrame(loop);
const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
this.lastFrameTime = now;
this.update(dt);
this.renderer.render(this.scene, this.camera);
};
requestAnimationFrame(loop);
}
private update(dt: number): void {
const ctrl = this.input.update();
if (!this.matchState.isGoalCelebration) {
this.matchState.elapsedSeconds += dt;
}
// Auto-switch to ball carrier if on HOME team
if (this.ball.owner && this.ball.owner.config.team === 'HOME' && this.ball.owner !== this.controlledPlayer) {
this.controlledPlayer.setControlled(false);
this.controlledPlayer = this.ball.owner;
this.controlledPlayer.setControlled(true);
} else if (ctrl.switchPlayerPressed && this.ball.owner?.config.team !== 'HOME') {
this.switchControlledPlayer();
}
// Controlled Player Movement
const moveVec = new THREE.Vector3(ctrl.moveX, 0, ctrl.moveZ);
this.controlledPlayer.update(dt, moveVec, ctrl.sprint);
// Controlled Player Ball Actions
if (this.ball.owner === this.controlledPlayer) {
const facing = new THREE.Vector3(
Math.sin(this.controlledPlayer.rotationY),
0,
Math.cos(this.controlledPlayer.rotationY)
);
if (ctrl.passPressed) { 
const target = this.findBestPassTarget(facing); 
const passDir = target 
? target.position.clone().sub(this.controlledPlayer.position).normalize() 
: facing; 
this.ball.kick(passDir, 21, 0.3, this.controlledPlayer); 
this.audio.playKick(0.4); 
this.input.triggerHaptics(0.2, 0.3, 90); 
} else if (ctrl.throughPressed) { 
const target = this.findBestPassTarget(facing); 
const passDir = target 
? target.position.clone().add(new THREE.Vector3(6, 0, 0)).sub(this.controlledPlayer.position).normalize() 
: facing; 
this.ball.kick(passDir, 24, 0.4, this.controlledPlayer); 
this.audio.playKick(0.5); 
this.input.triggerHaptics(0.25, 0.4, 100); 
} else if (ctrl.lobPressed) { 
this.ball.kick(facing, 20, 8.5, this.controlledPlayer); 
this.audio.playKick(0.65); 
this.input.triggerHaptics(0.4, 0.5, 120); 
} else if (ctrl.shootReleased) { 
const power = 18 + ctrl.shotPower * 22; 
const loft = 1.5 + ctrl.shotPower * 6.5; 
const goalCenter = new THREE.Vector3(Stadium.PITCH_WIDTH / 2, 0, 0); 
const toGoal = goalCenter.sub(this.controlledPlayer.position).normalize(); 
const blendedDir = facing.lerp(toGoal, 0.55).normalize();
this.ball.kick(blendedDir, power, loft, this.controlledPlayer); 
this.audio.playKick(ctrl.shotPower); 
this.input.triggerHaptics(0.5, 0.9, 180); 
} 
}
// Update AI Players
for (const player of this.players) {
TeamAI.updatePlayerAI(player, this.ball, this.players, dt);
}
// Physics & Ball Update
Physics.resolvePlayerCollisions(this.players);
Physics.resolveBallPossession(this.players, this.ball, () => {
this.input.triggerHaptics(0.15, 0.25, 60);
});
this.ball.update(dt, (team) => this.handleGoal(team));
// Dynamic Broadcast Camera Tracking
const targetCamPos = new THREE.Vector3(
THREE.MathUtils.clamp(this.ball.position.x * 0.72, -34, 34),
25,
THREE.MathUtils.clamp(this.ball.position.z * 0.65 + 34, 24, 48)
);
this.camera.position.lerp(targetCamPos, 4.5 * dt);
this.camera.lookAt(
THREE.MathUtils.clamp(this.ball.position.x * 0.85, -42, 42),
0,
THREE.MathUtils.clamp(this.ball.position.z * 0.75, -22, 22)
);
this.hud.update(this.matchState, this.controlledPlayer, ctrl.shotPower, ctrl.shootHeld);
}
private findBestPassTarget(facing: THREE.Vector3): Player | null {
let best: Player | null = null;
let bestScore = -Infinity;
for (const p of this.players) {
if (p.config.team !== 'HOME' || p === this.controlledPlayer) continue;
const toTeammate = p.position.clone().sub(this.controlledPlayer.position);
const dist = toTeammate.length();
if (dist < 2 || dist > 45) continue;
const alignment = facing.dot(toTeammate.normalize());
if (alignment > 0.35) {
const score = alignment * 30 - dist * 0.3;
if (score > bestScore) {
bestScore = score;
best = p;
}
}
}
return best;
}
}
```

src/main.ts

```typescript
import { GameEngine } from './engine/GameEngine';
window.addEventListener('DOMContentLoaded', () => {
const game = new GameEngine();
game.start();
});
```

Launch Command

bash npm run dev 



markdown
# adigunFIFA2027 - Expansion Pack (Full 11v11 Rosters, Skill Moves, Replay System, Referee/Set-Pieces, Radar Minimap & Career Hub)

## Updated Directory Structure & Codex Execution Commands

Add the following new modules to your existing `adigunFIFA2027` repository to unlock full **11v11 teams**, **Magnus-effect curve shots & free kicks**, **instant goal replay buffer**, **live 2D tactical radar**, **PS5 R3 Skill Moves (Stepovers, Roulette, Rainbow Flick)**, and **Career Mode Squad Management**.

```bash
mkdir -p src/modes src/replay src/rules
```

```text
adigunFIFA2027/
├── index.html                   # (Updated with Tactical Radar, Replay UI & Career Modal)
├── src/
│   ├── types.ts                 # (Extended with SetPiece, ReplayFrame, SkillMove & Career types)
│   ├── data/
│   │   └── Rosters.ts           # Full 22-Player 11v11 Lineups & Player Attributes
│   ├── engine/
│   │   ├── GameEngine.ts        # (Upgraded with 11v11, Skill Moves, Replay Playback & Set Pieces)
│   │   └── MagnusPhysics.ts     # Realistic Aerodynamic Spin/Curve, Goalkeeper Dives & Slide Tackles
│   ├── rules/
│   │   └── MatchRules.ts        # Out-of-Bounds, Throw-ins, Corners, Goal Kicks, Fouls & Cards
│   ├── replay/
│   │   └── ReplaySystem.ts      # 10-Second 60FPS Ring-Buffer Instant Goal Replay Camera
│   ├── modes/
│   │   └── CareerManager.ts     # LocalStorage Career Mode, Transfers, Squad Lineup & League Table
│   └── ui/
│       └── TacticalRadar.ts     # Live HTML5 Canvas 2D Pitch Radar & Stamina Overlay
```

---

## `index.html` (Updated with Radar, Replay Overlay & Career Hub)

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>adigunFIFA2027 | PS5 Next-Gen Edition</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; user-select: none; }
    body { overflow: hidden; background: #05080f; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #fff; }
    canvas#game-canvas { display: block; width: 100vw; height: 100vh; }
    #hud-layer { position: fixed; inset: 0; pointer-events: none; z-index: 10; }
    .scoreboard {
      position: absolute; top: 24px; left: 32px; display: flex; align-items: center;
      background: rgba(10, 15, 28, 0.9); border-left: 4px solid #00f0ff;
      backdrop-filter: blur(12px); border-radius: 6px; overflow: hidden;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.7);
    }
    .brand { padding: 10px 14px; background: #00f0ff; color: #05080f; font-weight: 900; letter-spacing: 1px; font-size: 13px; }
    .team { padding: 10px 16px; font-weight: 700; font-size: 16px; display: flex; align-items: center; gap: 8px; }
    .badge { width: 14px; height: 14px; border-radius: 50%; display: inline-block; }
    .score { padding: 10px 18px; background: #141e33; font-weight: 900; font-size: 20px; color: #00f0ff; }
    .clock { padding: 10px 16px; font-weight: 600; font-size: 15px; color: #cbd5e1; border-left: 1px solid rgba(255,255,255,0.1); }
    .top-actions {
      position: absolute; top: 24px; right: 32px; display: flex; gap: 12px; pointer-events: auto;
    }
    .btn-ps5 {
      background: rgba(10, 15, 28, 0.9); border: 1px solid #00f0ff; color: #00f0ff;
      padding: 8px 16px; border-radius: 20px; font-size: 12px; font-weight: 700; cursor: pointer;
      transition: all 0.2s;
    }
    .btn-ps5:hover { background: #00f0ff; color: #05080f; }
    .radar-wrapper {
      position: absolute; bottom: 20px; left: 50%; transform: translateX(-50%);
      background: rgba(8, 28, 16, 0.85); border: 2px solid rgba(255, 255, 255, 0.35);
      border-radius: 6px; padding: 4px; box-shadow: 0 8px 24px rgba(0,0,0,0.6);
    }
    #radar-canvas { display: block; width: 220px; height: 142px; }
    .power-bar-container {
      position: absolute; bottom: 180px; left: 50%; transform: translateX(-50%);
      width: 260px; height: 12px; background: rgba(0,0,0,0.75); border: 1px solid rgba(255,255,255,0.25);
      border-radius: 6px; overflow: hidden; opacity: 0; transition: opacity 0.15s;
    }
    .power-bar-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #22c55e, #eab308, #ef4444); }
    .player-indicator {
      position: absolute; bottom: 20px; right: 32px; background: rgba(10, 15, 28, 0.88);
      padding: 12px 20px; border-radius: 8px; border-bottom: 3px solid #00f0ff; text-align: right;
    }
    .player-name { font-size: 18px; font-weight: 800; letter-spacing: 0.5px; }
    .skill-badge { font-size: 11px; color: #00f0ff; font-weight: 700; margin-top: 2px; height: 14px; }
    .stamina-bar { width: 170px; height: 6px; background: #1e293b; border-radius: 3px; margin-top: 6px; overflow: hidden; }
    .stamina-fill { height: 100%; width: 100%; background: #00f0ff; }
    .banner {
      position: absolute; top: 38%; left: 50%; transform: translate(-50%, -50%) scale(0.9);
      font-size: 56px; font-weight: 900; letter-spacing: 4px; text-transform: uppercase;
      color: #fff; text-shadow: 0 0 40px #00f0ff; opacity: 0; pointer-events: none;
      transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); text-align: center;
    }
    .banner.active { opacity: 1; transform: translate(-50%, -50%) scale(1); }
    .replay-badge {
      position: absolute; top: 90px; left: 32px; background: #ef4444; color: #fff;
      padding: 6px 14px; border-radius: 4px; font-weight: 900; font-size: 13px;
      letter-spacing: 1.5px; display: none; animation: pulse 1s infinite;
    }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
    .controls-hint {
      position: absolute; bottom: 20px; left: 32px; font-size: 11px; color: #94a3b8;
      background: rgba(10, 15, 28, 0.82); padding: 10px 14px; border-radius: 6px; line-height: 1.55;
    }
    #career-modal {
      position: fixed; inset: 0; background: rgba(5, 8, 15, 0.94); z-index: 50;
      display: none; flex-direction: column; padding: 40px; pointer-events: auto;
    }
    .career-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #00f0ff; padding-bottom: 16px; }
    .career-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 24px; overflow-y: auto; }
    .card { background: #0f172a; border: 1px solid #1e293b; border-radius: 8px; padding: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #1e293b; }
    th { color: #00f0ff; }
  </style>
</head>
<body>
  <div id="hud-layer">
    <div class="scoreboard">
      <div class="brand">adigunFIFA2027</div>
      <div class="team"><span class="badge" style="background:#00f0ff"></span>ADG</div>
      <div class="score" id="score-display">0 - 0</div>
      <div class="team">CPU<span class="badge" style="background:#ff2a5f"></span></div>
      <div class="clock" id="clock-display">00:00</div>
    </div>

    <div class="replay-badge" id="replay-badge">● INSTANT REPLAY</div>

    <div class="top-actions">
      <div class="btn-ps5" id="ps5-status">PS5 DualSense: Ready</div>
      <button class="btn-ps5" id="btn-replay">Replay (R)</button>
      <button class="btn-ps5" id="btn-career">Career Hub (C)</button>
    </div>

    <div class="banner" id="event-banner">GOAL!</div>

    <div class="power-bar-container" id="power-container">
      <div class="power-bar-fill" id="power-fill"></div>
    </div>

    <div class="radar-wrapper">
      <canvas id="radar-canvas" width="220" height="142"></canvas>
    </div>

    <div class="controls-hint">
      <strong>PS5 DualSense:</strong> L-Stick Move | R2 Sprint | R1 Curve Shot | R3 Skill Move<br/>
      <strong>Actions:</strong> X Pass | Circle Shoot | Square Lob/Slide | Triangle Through | L1 Switch<br/>
      <strong>Keyboard:</strong> WASD Move | Shift Sprint | E Curve | F Skill | K Pass | L Shoot | J Lob | I Through
    </div>

    <div class="player-indicator">
      <div class="player-name" id="active-player-name">ADIGUN #10</div>
      <div class="skill-badge" id="skill-indicator"></div>
      <div class="stamina-bar"><div class="stamina-fill" id="stamina-fill"></div></div>
    </div>
  </div>

  <div id="career-modal">
    <div class="career-header">
      <h1>adigunFIFA2027 — MANAGER CAREER HUB</h1>
      <button class="btn-ps5" id="btn-close-career">RESUME MATCH</button>
    </div>
    <div class="career-grid">
      <div class="card">
        <h2>ADIGUN FC — STARTING XI (4-3-3)</h2>
        <div id="squad-list"></div>
      </div>
      <div class="card">
        <h2>PREMIER CHAMPIONSHIP STANDINGS</h2>
        <div id="league-table"></div>
      </div>
    </div>
  </div>

  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

---

## `src/types.ts` (Extended)

```typescript
import * as THREE from 'three';

export type TeamSide = 'HOME' | 'AWAY';
export type PlayerRole = 'GK' | 'DEF' | 'MID' | 'FWD';
export type SetPieceType = 'NONE' | 'THROW_IN' | 'CORNER' | 'GOAL_KICK' | 'FREE_KICK';
export type SkillMoveType = 'NONE' | 'STEPOVER' | 'ROULETTE' | 'RAINBOW_FLICK';

export interface PlayerConfig {
  id: string;
  name: string;
  number: number;
  team: TeamSide;
  role: PlayerRole;
  homePosition: THREE.Vector3;
  speed: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  rating: number;
}

export interface InputState {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  finesseCurve: boolean;
  skillMove: SkillMoveType;
  passPressed: boolean;
  shootHeld: boolean;
  shootReleased: boolean;
  lobPressed: boolean;
  throughPressed: boolean;
  switchPlayerPressed: boolean;
  tacklePressed: boolean;
  shotPower: number;
}

export interface MatchState {
  homeScore: number;
Use code with caution.
awayScore: number;
 elapsedSeconds: number; 
isPaused: boolean; 
isGoalCelebration: boolean; 
isReplaying: boolean; 
setPiece: SetPieceType; 
setPieceTeam: TeamSide; 
setPiecePosition: THREE.Vector3; 
helped: 1 | 2; 
}
export interface ReplayFrame {
ballPos: THREE.Vector3;
ballRot: THREE.Euler;
players: {
id: string;
pos: THREE.Vector3;
rotY: number;
}[];
}
export interface LeagueClub {
name: string;
played: number;
won: number;
drawn: number;
lost: number;
gf: number;
ga: number;
points: number;
}
```

src/data/Rosters.ts (Full 11v11 Lineups)

```typescript
import * as THREE from 'three';
import { PlayerConfig } from '../types';
export const FULL_MATCH_ROSTER: PlayerConfig[] = [
// ==================== HOME TEAM: ADIGUN FC (4-3-3) ====================
{ id: 'h1',  name: 'NWABALI',    number: 1,  team: 'HOME', role: 'GK',  homePosition: new THREE.Vector3(-50, 0, 0),    speed: 74, shooting: 42, passing: 78, dribbling: 65, defending: 86, rating: 86 },
{ id: 'h2',  name: 'AINA',       number: 2,  team: 'HOME', role: 'DEF', homePosition: new THREE.Vector3(-35, 0, 24),   speed: 89, shooting: 68, passing: 81, dribbling: 82, defending: 84, rating: 85 },
{ id: 'h3',  name: 'EKONG',      number: 5,  team: 'HOME', role: 'DEF', homePosition: new THREE.Vector3(-38, 0, 9),    speed: 81, shooting: 58, passing: 77, dribbling: 72, defending: 88, rating: 86 },
{ id: 'h4',  name: 'BASSEY',     number: 3,  team: 'HOME', role: 'DEF', homePosition: new THREE.Vector3(-38, 0, -9),   speed: 85, shooting: 60, passing: 79, dribbling: 76, defending: 87, rating: 86 },
{ id: 'h5',  name: 'ONYEMAECHI', number: 12, team: 'HOME', role: 'DEF', homePosition: new THREE.Vector3(-35, 0, -24),  speed: 87, shooting: 65, passing: 80, dribbling: 80, defending: 83, rating: 84 },
{ id: 'h6',  name: 'NDIDI',      number: 4,  team: 'HOME', role: 'MID', homePosition: new THREE.Vector3(-22, 0, 0),    speed: 83, shooting: 74, passing: 85, dribbling: 81, defending: 90, rating: 88 },
{ id: 'h7',  name: 'IWOBI',      number: 17, team: 'HOME', role: 'MID', homePosition: new THREE.Vector3(-14, 0, 14),   speed: 86, shooting: 81, passing: 89, dribbling: 88, defending: 74, rating: 87 },
{ id: 'h8',  name: 'ONYEKA',     number: 8,  team: 'HOME', role: 'MID', homePosition: new THREE.Vector3(-14, 0, -14),  speed: 88, shooting: 78, passing: 84, dribbling: 83, defending: 84, rating: 86 },
{ id: 'h9',  name: 'LOOKMAN',    number: 11, team: 'HOME', role: 'FWD', homePosition: new THREE.Vector3(-3,  0, -20),  speed: 93, shooting: 90, passing: 87, dribbling: 93, defending: 55, rating: 91 },
{ id: 'h10', name: 'ADIGUN',     number: 10, team: 'HOME', role: 'FWD', homePosition: new THREE.Vector3(-1,  0, 0),    speed: 96, shooting: 95, passing: 91, dribbling: 95, defending: 58, rating: 95 },
{ id: 'h11', name: 'OSIMHEN',    number: 9,  team: 'HOME', role: 'FWD', homePosition: new THREE.Vector3(-3,  0, 20),   speed: 95, shooting: 94, passing: 80, dribbling: 88, defending: 52, rating: 93 },














src/engine/MagnusPhysics.ts (Curve Spin, Keeper Dives & Slide Tackles)

```typescript
import * as THREE from 'three';
import { Ball } from '../entities/Ball';
import { Player } from '../entities/Player';
import { Stadium } from './Stadium';
export class MagnusPhysics {
public static applyAerodynamicSpin(ball: Ball, spinVector: THREE.Vector3, dt: number): void {
if (ball.owner || ball.velocity.lengthSq() < 4) return;
// Magnus Force: F_m = S * (omega x v)
const magnusForce = new THREE.Vector3().crossVectors(spinVector, ball.velocity).multiplyScalar(0.042);
ball.velocity.addScaledVector(magnusForce, dt);
// Decay spin gradually
spinVector.multiplyScalar(Math.pow(0.65, dt));
}
public static updateGoalkeeperDive(gk: Player, ball: Ball, dt: number): void {
if (gk.config.role !== 'GK' || ball.owner === gk) return;
const isHome = gk.config.team === 'HOME';
const goalX = isHome ? -Stadium.PITCH_WIDTH / 2 + 1.2 : Stadium.PITCH_WIDTH / 2 - 1.2;
const distToGoalLine = Math.abs(ball.position.x - goalX);
// Check if shot is heading toward this goalkeeper's goal
const movingTowardGoal = isHome ? ball.velocity.x < -8 : ball.velocity.x > 8;
if (movingTowardGoal && distToGoalLine < 18 && Math.abs(ball.position.z) < Stadium.GOAL_WIDTH * 0.85) {
const timeToLine = distToGoalLine / Math.max(1, Math.abs(ball.velocity.x));
const predictedZ = THREE.MathUtils.clamp(
ball.position.z + ball.velocity.z * timeToLine,
-Stadium.GOAL_WIDTH / 2 + 0.3,
Stadium.GOAL_WIDTH / 2 - 0.3
);
const diveDir = new THREE.Vector3(goalX - gk.position.x, 0, predictedZ - gk.position.z);
if (diveDir.length() > 0.25) {
gk.update(dt, diveDir.normalize(), true);
}
// Goalkeeper parry / catch check
if (gk.position.distanceTo(ball.position) < 1.35 && ball.position.y < Stadium.GOAL_HEIGHT) {
const saveRating = gk.config.defending / 100;
if (Math.random() < saveRating * 0.78) {
ball.owner = gk;
ball.velocity.set(0, 0, 0);
} else {
// Deflect ball wide
ball.velocity.x *= -0.45;
ball.velocity.z += (Math.random() > 0.5 ? 1 : -1) * 7;
}
}
}
}
public static executeSlideTackle(tackler: Player, ball: Ball, onSuccess: () => void): boolean {
if (tackler.tackleCooldown > 0 || ball.owner === tackler) return false;
tackler.tackleCooldown = 1.4;
const forward = new THREE.Vector3(Math.sin(tackler.rotationY), 0, Math.cos(tackler.rotationY));
tackler.velocity.copy(forward).multiplyScalar(15);
if (tackler.position.distanceTo(ball.position) < 2.1) {
if (ball.owner && ball.owner.config.team !== tackler.config.team) {
ball.owner.tackleCooldown = 1.6;
ball.owner = null;
ball.velocity.copy(forward).multiplyScalar(9);
ball.velocity.y = 2.2;
onSuccess();
return true;
}
}
return false;
}
}
```

src/rules/MatchRules.ts (Throw-ins, Corners, Goal Kicks & Out-of-Bounds)

```typescript
import * as THREE from 'three';
import { Ball } from '../entities/Ball';
import { Stadium } from '../engine/Stadium';
import { SetPieceType, TeamSide } from '../types';
export interface SetPieceDecision {
type: SetPieceType;
awardedTo: TeamSide;
spot: THREE.Vector3;
}
export class MatchRules {
public static checkOutOfBounds(ball: Ball): SetPieceDecision | null {
if (ball.owner) return null;
const halfW = Stadium.PITCH_WIDTH / 2;
const halfD = Stadium.PITCH_DEPTH / 2;
const halfGoal = Stadium.GOAL_WIDTH / 2;
const lastTeam: TeamSide = ball.lastTouchBy?.config.team ?? 'HOME';
const awardedTo: TeamSide = lastTeam === 'HOME' ? 'AWAY' : 'HOME';
// Sideline Touchlines -> Throw-in
if (Math.abs(ball.position.z) > halfD + 0.35) {
const clampedZ = Math.sign(ball.position.z) * (halfD - 0.5);
const clampedX = THREE.MathUtils.clamp(ball.position.x, -halfW + 1, halfW - 1);
return {
type: 'THROW_IN',
awardedTo,
spot: new THREE.Vector3(clampedX, Ball.RADIUS, clampedZ)
};
}
// Endlines (excluding inside goal net) -> Corner Kick or Goal Kick
if (Math.abs(ball.position.x) > halfW + 0.35) {
const isInsideGoalFrame = Math.abs(ball.position.z) < halfGoal && ball.position.y < Stadium.GOAL_HEIGHT;
if (isInsideGoalFrame) return null; // Handled by Goal Detection
const crossedRightEnd = ball.position.x > 0;
const defendingTeam: TeamSide = crossedRightEnd ? 'AWAY' : 'HOME';
if (lastTeam === defendingTeam) {
// Corner Kick
const cornerX = crossedRightEnd ? halfW - 0.6 : -halfW + 0.6;
const cornerZ = ball.position.z >= 0 ? halfD - 0.6 : -halfD + 0.6;
return {
type: 'CORNER',
awardedTo,
spot: new THREE.Vector3(cornerX, Ball.RADIUS, cornerZ)
};
} else {
// Goal Kick
const gkX = crossedRightEnd ? halfW - 5.5 : -halfW + 5.5;
return {
type: 'GOAL_KICK',
awardedTo: defendingTeam,
spot: new THREE.Vector3(gkX, Ball.RADIUS, 0)
};
}
}
return null;
}
}
```

src/replay/ReplaySystem.ts (Instant 60FPS Goal Replay Buffer)

```typescript
import * as THREE from 'three';
import { Ball } from '../entities/Ball';
import { Player } from '../entities/Player';
import { ReplayFrame } from '../types';
export class ReplaySystem {
private static readonly MAX_FRAMES = 420; // ~7 seconds at 60fps
private buffer: ReplayFrame[] = [];
private playbackIndex: number = 0;
public isPlaying: boolean = false;
private badgeEl = document.getElementById('replay-badge');
public recordFrame(ball: Ball, players: Player[]): void {
if (this.isPlaying) return;
const frame: ReplayFrame = {
ballPos: ball.position.clone(),
ballRot: ball.mesh.rotation.clone(),
players: players.map((p) => ({
id: p.config.id,
pos: p.position.clone(),
rotY: p.rotationY
}))
};
this.buffer.push(frame);
if (this.buffer.length > ReplaySystem.MAX_FRAMES) {
this.buffer.shift();
}
}
public startReplay(): boolean {
if (this.buffer.length < 60) return false;
this.isPlaying = true;
this.playbackIndex = 0;
if (this.badgeEl) this.badgeEl.style.display = 'block';
return true;
}
public stopReplay(): void {
this.isPlaying = false;
if (this.badgeEl) this.badgeEl.style.display = 'none';
}
public stepPlayback(ball: Ball, players: Player[], camera: THREE.PerspectiveCamera): boolean {
if (!this.isPlaying) return false;
const frame = this.buffer[Math.floor(this.playbackIndex)];
if (!frame) {
this.stopReplay();
return false;
}
ball.position.copy(frame.ballPos);
ball.mesh.position.copy(frame.ballPos);
ball.mesh.rotation.copy(frame.ballRot);
for (const snap of frame.players) {
const p = players.find((pl) => pl.config.id === snap.id);
if (p) {
p.position.copy(snap.pos);
p.group.position.copy(snap.pos);
p.group.rotation.y = snap.rotY;
}
}
// Cinematic Low-Angle Broadcast Replay Camera
const angle = this.playbackIndex * 0.012;
camera.position.set(
frame.ballPos.x + Math.cos(angle) * 14,
5.5,
frame.ballPos.z + Math.sin(angle) * 14
);
camera.lookAt(frame.ballPos.x, 1.0, frame.ballPos.z);
this.playbackIndex += 0.65; // Slow-motion 0.65x replay speed
if (this.playbackIndex >= this.buffer.length) {
this.stopReplay();
return false;
}
return true;
}
}
```

src/ui/TacticalRadar.ts (Live 2D Pitch Minimap)

```typescript
import { Player } from '../entities/Player';
import { Ball } from '../entities/Ball';
import { Stadium } from '../engine/Stadium';
export class TacticalRadar {
private canvas: HTMLCanvasElement;
private ctx: CanvasRenderingContext2D;
constructor() {
this.canvas = document.getElementById('radar-canvas') as HTMLCanvasElement;
this.ctx = this.canvas.getContext('2d')!;
}
public render(players: Player[], ball: Ball): void {
const w = this.canvas.width;
const h = this.canvas.height;
const ctx = this.ctx;
ctx.clearRect(0, 0, w, h);
// Pitch Lines
ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
ctx.lineWidth = 1.2;
ctx.strokeRect(4, 4, w - 8, h - 8);
// Halfway Line & Center Circle
ctx.beginPath();
ctx.moveTo(w / 2, 4);
ctx.lineTo(w / 2, h - 4);
ctx.stroke();
ctx.beginPath();
ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2);
ctx.stroke();
const mapX = (worldX: number) => ((worldX + Stadium.PITCH_WIDTH / 2) / Stadium.PITCH_WIDTH) * (w - 12) + 6;
const mapY = (worldZ: number) => ((worldZ + Stadium.PITCH_DEPTH / 2) / Stadium.PITCH_DEPTH) * (h - 12) + 6;
// Players
for (const p of players) {
const px = mapX(p.position.x);
const py = mapY(p.position.z);
ctx.beginPath();
ctx.arc(px, py, p.isControlled ? 4.5 : 3.3, 0, Math.PI * 2);
ctx.fillStyle = p.config.team === 'HOME' ? '#00f0ff' : '#ff2a5f';
ctx.fill();
if (p.isControlled) {
ctx.strokeStyle = '#00ff88';
ctx.lineWidth = 1.5;
ctx.stroke();
}
}
// Ball
ctx.beginPath();
ctx.arc(mapX(ball.position.x), mapY(ball.position.z), 3, 0, Math.PI * 2);
ctx.fillStyle = '#ffffff';
ctx.fill();
}
}
```

src/modes/CareerManager.ts (Persistent Career Mode & Standings)

```typescript
import { LeagueClub, PlayerConfig } from '../types';
import { FULL_MATCH_ROSTER } from '../data/Rosters';
export class CareerManager {
private static readonly STORAGE_KEY = 'adigunFIFA2027_career_v1';
private table: LeagueClub[] = [];
constructor() {
this.load();
this.bindUI();
}
private load(): void {
const raw = localStorage.getItem(CareerManager.STORAGE_KEY);
if (raw) {
this.table = JSON.parse(raw);
return;
}








this.save(); 
}
private save(): void { 
localStorage.setItem(CareerManager.STORAGE_KEY, JSON.stringify(this.table)); 
}
public recordMatchResult(homeGoals: number, awayGoals: number): void { 
const adg = this.table.find((c) =>c.name=== 'ADIGUN FC')!; 
const cpu = this.table.find((c) =>c.name=== 'CYBER ATHLETIC')!;
adg.played++;
cpu.played++;
adg.gf += homeGoals;
adg.ga += awayGoals;
cpu.gf += awayGoals;
cpu.ga += homeGoals;
if (homeGoals > awayGoals) {
adg.won++;
adg.points += 3;
cpu.lost++;
} else if (homeGoals < awayGoals) {
cpu.won++;
cpu.points += 3;
adg.lost++;
} else {
adg.drawn++;
cpu.drawn++;
adg.points += 1;
cpu.points += 1;
}
this.table.sort((a, b) => b.points - a.points || (b.gf - b.ga) - (a.gf - a.ga));
this.save();
}
private bindUI(): void {
const modal = document.getElementById('career-modal')!;
const openBtn = document.getElementById('btn-career')!;
const closeBtn = document.getElementById('btn-close-career')!;
openBtn.addEventListener('click', () => {
this.renderModal();
modal.style.display = 'flex';
});
closeBtn.addEventListener('click', () => {
modal.style.display = 'none';
});
window.addEventListener('keydown', (e) => {
if (e.code === 'KeyC') {
const isOpen = modal.style.display === 'flex';
if (!isOpen) this.renderModal();
modal.style.display = isOpen ? 'none' : 'flex';
}
});
}
private renderModal(): void {
const squadEl = document.getElementById('squad-list')!;
const tableEl = document.getElementById('league-table')!;
const homeSquad: PlayerConfig[] = FULL_MATCH_ROSTER.filter((p) => p.team === 'HOME');
squadEl.innerHTML = `
{homeSquad .map( (p) => `<tr><td>{p.number}\({p.name}</strong></td><td>\) p.role}\({p.rating}</td><td>\) p.speed}\({p.shooting}</td><td>\) {p.dribbling}`
)
.join('')}

	PLAYER	POS	OVR	PAC	SHO	DRI

`;
tableEl.innerHTML = `
{this.table .map( (c) => `<tr><td><strong>{c.name}\({c.played}</td><td>\) c.won}\({c.drawn}</td><td>\) c.lost}\({c.gf - c.ga}</td><td style="color:#00f0ff;font-weight:900">\) c.points}`
)
.join('')}

CLUB	P	W	D	L	GD	PTS

`; 
} 
} 
```

src/input/DualSenseController.ts(Upgraded with R1 Curve & R3 Skill Moves)

```typescript 
import { InputState, SkillMoveType } from '../types';
export class DualSenseController { 
private gamepadIndex: number | null = null; 
private keys: Set = new Set(); 
private prevButtons: boolean[] = []; 
private chargeStartTime: number | null = null; 
private statusEl: HTMLElement | zero;
public state: InputState = {
moveX: 0,
moveZ: 0,
sprint: false,
finesseCurve: false,
skillMove: 'NONE',
passPressed: false,
shootHeld: false,
shootReleased: false,
lobPressed: false,
throughPressed: false,
switchPlayerPressed: false,
tacklePressed: false,
shotPower: 0
};
constructor() { 
this.statusEl = document.getElementById('ps5-status'); 
window.addEventListener('gamepadconnected', (e: GamepadEvent) => { 
this.gamepadIndex = e.gamepad.index; 
if (this.statusEl) { 
this.statusEl.textContent = PS5 DualSense: ${e.gamepad.id.slice(0, 22)}; 
this.statusEl.style.color = '#00f0ff'; 
} 
this.triggerHaptics(0.4, 0.8, 250); 
});
window.addEventListener('gamepaddisconnected', () => { 
this.gamepadIndex = null; 
if (this.statusEl) { 
this.statusEl.textContent = 'PS5 DualSense: Keyboard Mode'; 
} 
});
window.addEventListener('keydown', (e) => this.keys.add(e.code)); 
window.addEventListener('keyup', (e) => this.keys.delete(e.code)); 
}
public triggerHaptics(weakMagnitude: number, strongMagnitude: number, durationMs: number): void {
if (this.gamepadIndex === null) return;
const gp = navigator.getGamepads()[this.gamepadIndex];
if (gp && gp.vibrationActuator) {
gp.vibrationActuator.playEffect('dual-rumble', {
startDelay: 0,
duration: durationMs,
weakMagnitude: Math.min(1, Math.max(0, weakMagnitude)),
strongMagnitude: Math.min(1, Math.max(0, strongMagnitude))
}).catch(() => {});
}
}
public update(): InputState {
this.state.passPressed = false;
this.state.shootReleased = false;
this.state.lobPressed = false;
this.state.throughPressed = false;
this.state.switchPlayerPressed = false;
this.state.tacklePressed = false;
this.state.skillMove = 'NONE';
const gp = this.gamepadIndex !== null ? navigator.getGamepads()[this.gamepadIndex] : null;
if (gp) {
const deadzone = 0.14;
this.state.moveX = Math.abs(gp.axes[0]) > deadzone ? gp.axes[0] : 0;
this.state.moveZ = Math.abs(gp.axes[1]) > deadzone ? gp.axes[1] : 0;
this.state.sprint = gp.buttons[7]?.value > 0.25;       // R2 Sprint
this.state.finesseCurve = gp.buttons[5]?.pressed ?? false; // R1 Finesse Curve Shot
// Right Stick (R3) Skill Moves
const rx = gp.axes[2] ?? 0;
const ry = gp.axes[3] ?? 0;
if (Math.hypot(rx, ry) > 0.75) {
if (Math.abs(rx) > Math.abs(ry)) this.state.skillMove = 'STEPOVER';
else if (ry < -0.75) this.state.skillMove = 'RAINBOW_FLICK';
else this.state.skillMove = 'ROULETTE';
}
const isJustPressed = (idx: number) => (gp.buttons[idx]?.pressed ?? false) && !(this.prevButtons[idx] ?? false);
if (isJustPressed(0)) this.state.passPressed = true;         // X
if (isJustPressed(3)) this.state.throughPressed = true;      // Triangle
if (isJustPressed(2)) {
this.state.lobPressed = true;
this.state.tacklePressed = true;                           // Square
}
if (isJustPressed(4)) this.state.switchPlayerPressed = true; // L1
this.handleShotCharging(gp.buttons[1]?.pressed ?? false);    // Circle
this.prevButtons = gp.buttons.map((b) => b.pressed);
} else {
let kx = 0;
let kz = 0;
if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kz -= 1;
if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kz += 1;
if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
const len = Math.hypot(kx, kz);
this.state.moveX = len > 0 ? kx / len : 0;
this.state.moveZ = len > 0 ? kz / len : 0;
this.state.sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
this.state.finesseCurve = this.keys.has('KeyE');
if (this.keys.has('KeyF')) { 
const skills: SkillMoveType[] = ['STEPOVER', 'ROULETTE', 'RAINBOW_FLICK']; 
this.state.skillMove = skills[Math.floor(Math.random() * skills.length)]; 
this.keys.delete('KeyF'); 
} 
if (this.keys.has('KeyK') || this.keys.has('Space')) { 
this.state.passPressed = true; 
this.keys.delete('KeyK'); 
this.keys.delete('Space'); 
} 
if (this.keys.has('KeyI')) { 
this.state.throughPressed = true; 
this.keys.delete('KeyI'); 
} 
if (this.keys.has('KeyJ')) { 
this.state.lobPressed = true; 
this.state.tacklePressed = true; 
this.keys.delete('KeyJ'); 
} 
if (this.keys.has('KeyQ')) { 
this.state.switchPlayerPressed = true; 
this.keys.delete('KeyQ'); 
}
this.handleShotCharging(this.keys.has('KeyL')); 
}
return this.state; 
}
private handleShotCharging(isHeld: boolean): void {
const now = performance.now();
if (isHeld) {
if (this.chargeStartTime === null) this.chargeStartTime = now;
this.state.shootHeld = true;
this.state.shotPower = Math.min(1, (now - this.chargeStartTime) / 850);
} else {
if (this.chargeStartTime !== null) {
this.state.shootReleased = true;
this.chargeStartTime = null;
}
this.state.shootHeld = false;
}
}
}
```

src/engine/GameEngine.ts (Complete 11v11 Next-Gen Engine Integration)

```typescript
import * as THREE from 'three';
import { Stadium } from './Stadium';
import { Ball } from '../entities/Ball';
import { Player } from '../entities/Player';
import { TeamAI } from '../entities/TeamAI';
import { Physics } from './Physics';
import { MagnusPhysics } from './MagnusPhysics';
import { MatchRules } from '../rules/MatchRules';
import { ReplaySystem } from '../replay/ReplaySystem';
import { TacticalRadar } from '../ui/TacticalRadar';
import { CareerManager } from '../modes/CareerManager';
import { DualSenseController } from '../input/DualSenseController';
import { CrowdAudio } from '../audio/CrowdAudio';
import { HUD } from '../ui/HUD';
import { FULL_MATCH_ROSTER } from '../data/Rosters';
import { MatchState } from '../types';
export class GameEngine {
private scene: THREE.Scene;
private camera: THREE.PerspectiveCamera;
private renderer: THREE.WebGLRenderer;
private stadium: Stadium;
private ball: Ball;
private players: Player[] = [];
private controlledPlayer!: Player;
private input: DualSenseController;
private audio: CrowdAudio;
private hud: HUD;
private radar: TacticalRadar;
private replay: ReplaySystem;
private career: CareerManager;
private ballSpin: THREE.Vector3 = new THREE.Vector3();
private skillCooldown: number = 0;
private lastFrameTime: number = performance.now();
private matchState: MatchState = {
homeScore: 0,
awayScore: 0,
elapsedSeconds: 0,
isPaused: false,
isGoalCelebration: false,
isReplaying: false,
setPiece: 'NONE',
setPieceTeam: 'HOME',
setPiecePosition: new THREE.Vector3(),
half: 1
};
constructor() { 
this.scene = new THREE.Scene(); 
this.scene.background = new THREE.Color(0x05080f); 
this.scene.fog = new THREE.FogExp2(0x05080f, 0.004);
this.camera= new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 450); 
this.camera.position.set(0, 28, 44);
this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
this.renderer.setSize(window.innerWidth, window.innerHeight);
this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
this.renderer.shadowMap.enabled = true;
this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
this.renderer.domElement.id = 'game-canvas';
document.body.appendChild(this.renderer.domElement);
this.scene.add(new THREE.AmbientLight(0xdbeafe, 0.78));
this.stadium = new Stadium();
this.scene.add(this.stadium.group);
this.ball = new Ball();
this.scene.add(this.ball.mesh);
this.input = new DualSenseController();
this.audio = new CrowdAudio();
this.hud = new HUD();
this.radar = new TacticalRadar();
this.replay = new ReplaySystem();
this.career = new CareerManager();
this.spawnFullTeams();
this.bindEvents();
this.hud.showBanner('adigunFIFA2027 — 11v11 KICKOFF', 2200);
}
private spawnFullTeams(): void {
FULL_MATCH_ROSTER.forEach((cfg) => {
const player = new Player(cfg);
this.players.push(player);
this.scene.add(player.group);
});
this.controlledPlayer = this.players.find((p) => p.config.id === 'h10')!;
this.controlledPlayer.setControlled(true);
this.ball.owner = this.controlledPlayer;
}
private bindEvents(): void {
window.addEventListener('resize', () => {
this.camera.aspect = window.innerWidth / window.innerHeight;
this.camera.updateProjectionMatrix();
this.renderer.setSize(window.innerWidth, window.innerHeight);
});
window.addEventListener('click', () => this.audio.init(), { once: true }); 
window.addEventListener('keydown', (e) => { 
this.audio.init(); 
if (e.code === 'KeyR') { 
if (this.replay.isPlaying) this.replay.stopReplay(); 
else this.replay.startReplay(); 
} 
});
document.getElementById('btn-replay')?.addEventListener('click', () => { 
if (this.replay.isPlaying) this.replay.stopReplay(); 
else this.replay.startReplay(); 
}); 
}
private switchControlledPlayer(): void { 
const homeOutfield = this.players.filter((p) =>p.config.team=== 'HOME' && p.config.role !== 'GK'); 
homeOutfield.sort((a, b) => a.position.distanceToSquared(this.ball.position) - b.position.distanceToSquared(this.ball.position));
const next = homeOutfield.find((p) => p !== this.controlledPlayer) || homeOutfield[0]; 
if (next) { 
this.controlledPlayer.setControlled(false); 
this.controlledPlayer = next; 
this.controlledPlayer.setControlled(true); 
} 
}
private executeSkillMove(skill: string): void {
if (this.skillCooldown > 0 || this.ball.owner !== this.controlledPlayer) return;
this.skillCooldown = 0.85;
const skillBadge = document.getElementById('skill-indicator'); 
if (skillBadge) { 
skillBadge.textContent = ★ ${skill.replace('_', ' ')}; 
setTimeout(() => (skillBadge.textContent = ''), 1200); 
}
const forward = new THREE.Vector3(Math.sin(this.controlledPlayer.rotationY), 0, Math.cos(this.controlledPlayer.rotationY)); 
if (skill === 'RAINBOW_FLICK') { 
this.ball.kick(forward, 11, 5.2, this.controlledPlayer); 
this.controlledPlayer.velocity.copy(forward).multiplyScalar(12); 
} else if (skill === 'ROULETTE') { 
this.controlledPlayer.rotationY += Math.PI * 2; 
this.controlledPlayer.velocity.copy(forward).multiplyScalar(13); 
} else { 
// Stepover burst 
this.controlledPlayer.velocity.copy(forward).multiplyScalar(14.5); 
} 
this.input.triggerHaptics(0.3, 0.4, 110); 
}
private handleGoal(scoringTeam: 'HOME' | 'AWAY'): void { 
if (this.matchState.isGoalCelebration) return; 
this.matchState.isGoalCelebration = true;
if (scoringTeam === 'HOME') { 
this.matchState.homeScore++; 
this.hud.showBanner('GOAL! ADIGUN FC SCORES!', 2500); 
} else { 
this.matchState.awayScore++; 
this.hud.showBanner('CPU SCORES!', 2500); 
}
this.audio.playGoalRoar(); 
this.audio.playWhistle(); 
this.input.triggerHaptics(0.95, 1.0, 700);
// Trigger Instant Goal Replay automatically after celebration 
setTimeout(() => { 
this.replay.startReplay(); 
}, 1800);
setTimeout(() => { 
this.replay.stopReplay(); 
this.ball.reset(); 
this.ballSpin.set(0, 0, 0); 
this.players.forEach((p) => p.resetToHome()); 
this.controlledPlayer.setControlled(false); 
this.controlledPlayer = this.players.find((p) =>p.config.id=== 'h10')!; 
this.controlledPlayer.setControlled(true); 
this.ball.owner = this.controlledPlayer; 
this.matchState.isGoalCelebration = false; 
}, 6800); 
}
public start(): void { 
const loop = (now: number) => { 
requestAnimationFrame(loop); 
const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000); 
this.lastFrameTime = now;
this.update(dt); 
this.renderer.render(this.scene,this camera); 
}; 
requestAnimationFrame(loop); 
}
private update(dt: number): void { 
if (this.replay.isPlaying) { 
this.replay.stepPlayback(this.ball, this.players,this camera); 
return; 
}
const ctrl = this.input.update(); 
if (this.skillCooldown > 0) this.skillCooldown -= dt;
if (!this.matchState.isGoalCelebration) { 
this.matchState.elapsedSeconds += dt; 
if (this.matchState.elapsedSeconds >= 180) { 
this.career.recordMatchResult(this.matchState.homeScore, this.matchState.awayScore); 
this.hud.showBanner( FULL TIME: ${this.matchState.homeScore} - ${this.matchState.awayScore}, 4000); 
this.matchState.elapsedSeconds = 0; 
this.matchState.homeScore = 0; 
this.matchState.awayScore = 0; 
} 
}
// Auto-switch to ball carrier if on HOME team 
if (this.ball.owner &&this.ball.owner.config.team=== 'HOME' && this.ball.owner !== this.controlledPlayer) { 
this.controlledPlayer.setControlled(false); 
this.controlledPlayer = this.ball.owner; 
this.controlledPlayer.setControlled(true); 
} else if (ctrl.switchPlayerPressed && this.ball.owner?.config.team !== 'HOME') { 
this.switchControlledPlayer(); 
}
const moveVec = new THREE.Vector3(ctrl.moveX, 0, ctrl.moveZ); 
this.controlledPlayer.update(dt, moveVec, ctrl.sprint);
// Skill Moves (R3 / F) 
if (ctrl.skillMove !== 'NONE') { 
this.executeSkillMove(ctrl.skillMove); 
}
// Defensive slide tackle when not in possession 
if (this.ball.owner !== this.controlledPlayer && ctrl.tacklePressed) { 
MagnusPhysics.executeSlideTackle(this.controlledPlayer, this.ball, () => { 
this.audio.playKick(0.6); 
this.input.triggerHaptics(0.6, 0.8, 150); 
}); 
}
// Ball Actions in Possession 
if (this.ball.owner === this.controlledPlayer) { 
const facing = new THREE.Vector3(Math.sin(this.controlledPlayer.rotationY), 0, Math.cos(this.controlledPlayer.rotationY));
if (ctrl.passPressed) { 
const target = this.findBestPassTarget(facing); 
const passDir = target ? target.position.clone().sub(this.controlledPlayer.position).normalize() : facing; 
this.ball.kick(passDir, 22, 0.25, this.controlledPlayer); 
this.ballSpin.set(0, 0, 0); 
this.audio.playKick(0.4); 
this.input.triggerHaptics(0.2, 0.3, 85); 
} else if (ctrl.throughPressed) { 
const target = this.findBestPassTarget(facing); 
const passDir = target 
? target.position.clone().add(new THREE.Vector3(7, 0, 0)).sub(this.controlledPlayer.position).normalize() 
: facing; 
this.ball.kick(passDir, 25, 0.35, this.controlledPlayer); 
this.ballSpin.set(0, 0, 0); 
this.audio.playKick(0.5); 
this.input.triggerHaptics(0.25, 0.4, 95); 
} else if (ctrl.lobPressed) { 
this.ball.kick(facing, 21, 9.2, this.controlledPlayer); 
this.ballSpin.set(0, ctrl.finesseCurve ? 6 : 0, 0); 
this.audio.playKick(0.65); 
this.input.triggerHaptics(0.4, 0.5, 120); 
} else if (ctrl.shootReleased) { 
const power = 19 + ctrl.shotPower * 24; 
const loft = 1.6 + ctrl.shotPower * 6.8; 
const goalCenter = new THREE.Vector3(Stadium.PITCH_WIDTH / 2, 0, 0); 
const toGoal = goalCenter.sub(this.controlledPlayer.position).normalize(); 
const blendedDir = facing.lerp(toGoal, 0.6).normalize();
this.ball.kick(blendedDir, power, loft, this.controlledPlayer); 
// Apply Magnus spin if R1 Finesse Curve is held 
this.ballSpin.set(0, ctrl.finesseCurve ? 9.5 : 0, 0); 
this.audio.playKick(ctrl.shotPower); 
this.input.triggerHaptics(0.55, 0.95, 190); 
} 
}
// Update AI & Goalkeeper Dives 
for (const player of this.players) { 
if (player.config.role === 'GK') { 
MagnusPhysics.updateGoalkeeperDive(player, this.ball, dt); 
} 
TeamAI.updatePlayerAI(player, this.ball, this.players, dt); 
}
// Physics, Magnus Spin & Set-Piece Checks 
Physics.resolvePlayerCollisions(this.players); 
Physics.resolveBallPossession(this.players, this.ball, () => { 
this.input.triggerHaptics(0.15, 0.25, 60); 
});
MagnusPhysics.applyAerodynamicSpin(this.ball, this.ballSpin, dt); 
this.ball.update(dt, (team) => this.handleGoal(team));
const setPiece = MatchRules.checkOutOfBounds(this.ball); 
if (setPiece && !this.matchState.isGoalCelebration) { 
this.audio.playWhistle(); 
this.hud.showBanner( ${setPiece.type.replace('_', ' ')} (${setPiece.awardedTo}), 1400); 
this.ball.velocity.set(0, 0, 0); 
this.ballSpin.set(0, 0, 0); 
this.ball.position.copy(setPiece.spot);
const taker = this.players.find((p) =>p.config.team=== setPiece.awardedTo && p.config.role !== 'GK')!; 
taker.position.copy(setPiece.spot); 
this.ball.owner = taker; 
}
// Record frame for 60FPS Instant Replay 
this.replay.recordFrame(this.ball, this.players);
// Dynamic PS5 Broadcast Camera 
const targetCamPos = new THREE.Vector3( 
THREE.MathUtils.clamp(this.ball.position.x * 0.72, -36, 36), 
26, 
THREE.MathUtils.clamp(this.ball.position.z * 0.65 + 36, 25, 50) 
); 
this.camera.position.lerp(targetCamPos, 4.5 * dt); 
this.camera.lookAt( 
THREE.MathUtils.clamp(this.ball.position.x * 0.85, -44, 44), 
0, 
THREE.MathUtils.clamp(this.ball.position.z * 0.75, -24, 24) 
);
this.hud.update(this.matchState, this.controlledPlayer, ctrl.shotPower, ctrl.shootHeld); 
this.radar.render(this.players, this.ball); 
}
private findBestPassTarget(facing: THREE.Vector3): Player | null { 
let best: Player | null = null; 
let bestScore = -Infinity;
for (const p of this.players) { 
if (p.config.team!== 'HOME' || p === this.controlledPlayer) continue; 
const toTeammate = p.position.clone().sub(this.controlledPlayer.position); 
const dist = toTeammate.length(); 
if (dist < 2 || dist > 48) continue;
const alignment =facing.dot(toTeammate.normalize()); 
if (alignment > 0.3) { 
const score = alignment * 32 - dist * 0.28; 
if (score > bestScore) { 
bestScore = score; 
best = p; 
} 
} 
} 
return best; 
} 
}

