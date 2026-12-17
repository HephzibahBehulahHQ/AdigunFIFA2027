Let's look at whyCodex
1. .glb.gltf
2. Real Club & Player Licensing : Real club names, official crests, authentic jerseys, and full player databases are protected intellectual property—we cannot generate or distribute copyrighted club assets or full licensed databases directly. However, we can build the full multi-league architecture, competition brackets (Premier League, La Liga, Bundesliga, NPFL, UEFA Champions League, AFCON, World Cup), team/kit selector, animated 3D articulated players with jersey numbers, an on-pitch referee, and WebXR VR mode using clean, customizable data structures where you can load your own rosters and textures.
Below is the upgraded README.mdspecification and code for Codex that adds:
• Articulated 3D Players & Official Referee (Jersey colors, shorts, socks, dynamic canvas-rendered back numbers & names, running/kicking limb animations, and a referee tracking play).
• WebXR VR Stadium Mode (Switch between Broadcast TV Cam, Pro-Player Cam, and VR Headset View).
markdown
# adigunFIFA2027 — Multi-League, World Cup, Articulated 3D Players, Referee & WebXR VR Upgrade

## Codex Execution Instructions

Run the following commands to add the Competition Hub, Club/National Team Database, Articulated Jersey/Player Renderer, On-Pitch Referee, and WebXR VR Camera support.

```bash
mkdir -p src/competitions src/vr
```

---

## `src/competitions/WorldDatabase.ts` (Leagues, National Teams, Kits & Custom Roster Loader)

```typescript
import * as THREE from 'three';
import { PlayerConfig, PlayerRole } from '../types';

export interface ClubDefinition {
  id: string;
  name: string;
  shortName: string;
  competition: 'PREMIER_LEAGUE' | 'LA_LIGA' | 'BUNDESLIGA' | 'NPFL_AFRICA' | 'UEFA_CHAMPIONS' | 'WORLD_CUP' | 'AFCON';
  country: string;
  primaryColor: string;
  secondaryColor: string;
  shortsColor: string;
  rating: number;
  players: { name: string; number: number; role: PlayerRole; rating: number }[];
}

export const WORLD_CLUBS: ClubDefinition[] = [
  {
    id: 'adigun_fc',
    name: 'Adigun FC',
    shortName: 'ADG',
    competition: 'UEFA_CHAMPIONS',
    country: 'Nigeria',
    primaryColor: '#00f0ff',
    secondaryColor: '#0a0f1c',
    shortsColor: '#0a0f1c',
    rating: 91,
    players: [
      { name: 'NWABALI', number: 1, role: 'GK', rating: 86 },
      { name: 'AINA', number: 2, role: 'DEF', rating: 85 },
      { name: 'EKONG', number: 5, role: 'DEF', rating: 86 },
      { name: 'BASSEY', number: 3, role: 'DEF', rating: 86 },
      { name: 'ONYEMAECHI', number: 12, role: 'DEF', rating: 84 },
      { name: 'NDIDI', number: 4, role: 'MID', rating: 88 },
      { name: 'IWOBI', number: 17, role: 'MID', rating: 87 },
      { name: 'ONYEKA', number: 8, role: 'MID', rating: 86 },
      { name: 'LOOKMAN', number: 11, role: 'FWD', rating: 91 },
      { name: 'ADIGUN', number: 10, role: 'FWD', rating: 95 },
      { name: 'OSIMHEN', number: 9, role: 'FWD', rating: 93 }
    ]
  },
  {
    id: 'england_lon',
    name: 'London Reds',
    shortName: 'LON',
    competition: 'PREMIER_LEAGUE',
    country: 'England',
    primaryColor: '#ef0107',
    secondaryColor: '#ffffff',
    shortsColor: '#ffffff',
    rating: 90,
    players: [
      { name: 'RAYA', number: 22, role: 'GK', rating: 88 },
      { name: 'WHITE', number: 4, role: 'DEF', rating: 87 },
      { name: 'SALIBA', number: 2, role: 'DEF', rating: 90 },
      { name: 'GABRIEL', number: 6, role: 'DEF', rating: 89 },
      { name: 'TIMBER', number: 12, role: 'DEF', rating: 86 },
      { name: 'RICE', number: 41, role: 'MID', rating: 90 },
      { name: 'ODEGAARD', number: 8, role: 'MID', rating: 91 },
      { name: 'MERINO', number: 23, role: 'MID', rating: 86 },
      { name: 'SAKA', number: 7, role: 'FWD', rating: 92 },
      { name: 'HAVERTZ', number: 29, role: 'FWD', rating: 87 },
      { name: 'MARTINELLI', number: 11, role: 'FWD', rating: 87 }
    ]
  },
  {
    id: 'spain_mad',
    name: 'Madrid Blancos',
    shortName: 'MAD',
    competition: 'LA_LIGA',
    country: 'Spain',
    primaryColor: '#ffffff',
    secondaryColor: '#d4af37',
    shortsColor: '#ffffff',
    rating: 93,
    players: [
      { name: 'COURTOIS', number: 1, role: 'GK', rating: 90 },
      { name: 'CARVAJAL', number: 2, role: 'DEF', rating: 88 },
      { name: 'MILITAO', number: 3, role: 'DEF', rating: 88 },
      { name: 'RUDIGER', number: 22, role: 'DEF', rating: 89 },
      { name: 'MENDY', number: 23, role: 'DEF', rating: 85 },
      { name: 'VALVERDE', number: 8, role: 'MID', rating: 90 },
      { name: 'TCHOUAMENI', number: 14, role: 'MID', rating: 87 },
      { name: 'BELLINGHAM', number: 5, role: 'MID', rating: 92 },
      { name: 'RODRYGO', number: 11, role: 'FWD', rating: 89 },
      { name: 'MBAPPE', number: 9, role: 'FWD', rating: 94 },
      { name: 'VINICIUS JR', number: 7, role: 'FWD', rating: 94 }
    ]
  },
  {
    id: 'germany_mun',
    name: 'Munich Red',
    shortName: 'MUN',
    competition: 'BUNDESLIGA',
    country: 'Germany',
    primaryColor: '#dc052d',
    secondaryColor: '#ffffff',
    shortsColor: '#dc052d',
    rating: 91,
    players: [
      { name: 'NEUER', number: 1, role: 'GK', rating: 88 },
      { name: 'KIMMICH', number: 6, role: 'DEF', rating: 89 },
      { name: 'UPAMECANO', number: 2, role: 'DEF', rating: 86 },
      { name: 'KIM MIN-JAE', number: 3, role: 'DEF', rating: 87 },
      { name: 'DAVIES', number: 19, role: 'DEF', rating: 88 },
      { name: 'PALHINHA', number: 16, role: 'MID', rating: 86 },
      { name: 'PAVLOVIC', number: 45, role: 'MID', rating: 84 },
      { name: 'MUSIALA', number: 42, role: 'MID', rating: 91 },
      { name: 'OLISE', number: 17, role: 'FWD', rating: 87 },
      { name: 'KANE', number: 9, role: 'FWD', rating: 93 },
      { name: 'SANE', number: 10, role: 'FWD', rating: 87 }
    ]
  },
  {
    id: 'nigeria_nt',
    name: 'Nigeria Super Eagles',
    shortName: 'NGA',
    competition: 'AFCON',
    country: 'Nigeria',
    primaryColor: '#008751',
    secondaryColor: '#ffffff',
    shortsColor: '#ffffff',
    rating: 88,
    players: [
      { name: 'NWABALI', number: 1, role: 'GK', rating: 85 },
      { name: 'AINA', number: 2, role: 'DEF', rating: 85 },
      { name: 'EKONG', number: 5, role: 'DEF', rating: 86 },
      { name: 'BASSEY', number: 3, role: 'DEF', rating: 86 },
      { name: 'ZAIDU', number: 12, role: 'DEF', rating: 82 },
      { name: 'NDIDI', number: 4, role: 'MID', rating: 87 },
      { name: 'IWOBI', number: 17, role: 'MID', rating: 86 },
      { name: 'DELE-BASHIRU', number: 10, role: 'MID', rating: 83 },
      { name: 'CHUKWUEZE', number: 11, role: 'FWD', rating: 85 },
      { name: 'OSIMHEN', number: 9, role: 'FWD', rating: 93 },
      { name: 'LOOKMAN', number: 18, role: 'FWD', rating: 91 }
    ]
  },
  {
    id: 'brazil_nt',
    name: 'Brazil Selecao',
    shortName: 'BRA',
    competition: 'WORLD_CUP',
    country: 'Brazil',
    primaryColor: '#ffdf00',
    secondaryColor: '#009c3b',
    shortsColor: '#002776',
    rating: 92,
    players: [
      { name: 'ALISSON', number: 1, role: 'GK', rating: 90 },
      { name: 'DANILO', number: 2, role: 'DEF', rating: 84 },
      { name: 'MARQUINHOS', number: 4, role: 'DEF', rating: 89 },
      { name: 'GABRIEL', number: 14, role: 'DEF', rating: 88 },
      { name: 'ARANA', number: 6, role: 'DEF', rating: 83 },
      { name: 'GUIMARAES', number: 5, role: 'MID', rating: 88 },
      { name: 'PAQUETA', number: 8, role: 'MID', rating: 87 },
      { name: 'RAPHINHA', number: 11, role: 'MID', rating: 89 },
      { name: 'SAVINHO', number: 20, role: 'FWD', rating: 86 },
      { name: 'RODRYGO', number: 10, role: 'FWD', rating: 89 },
      { name: 'VINICIUS JR', number: 7, role: 'FWD', rating: 94 }
    ]
  }
];

const FORMATION_433: THREE.Vector3[] = [
  new THREE.Vector3(-50, 0, 0),
  new THREE.Vector3(-35, 0, 24),
  new THREE.Vector3(-38, 0, 9),
  new THREE.Vector3(-38, 0, -9),
  new THREE.Vector3(-35, 0, -24),
  new THREE.Vector3(-22, 0, 0),
  new THREE.Vector3(-14, 0, 14),
  new THREE.Vector3(-14, 0, -14),
  new THREE.Vector3(-3, 0, -20),
  new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(-3, 0, 20)
];

export function buildMatchRoster(homeClub: ClubDefinition, awayClub: ClubDefinition): PlayerConfig[] {
  const roster: PlayerConfig[] = [];

  homeClub.players.forEach((p, idx) => {
    const pos = FORMATION_433[idx].clone();
    roster.push({
      id: `home_${idx}`,
      name: p.name,
      number: p.number,
      team: 'HOME',
      role: p.role,
      homePosition: pos,
      speed: Math.min(99, p.rating + 2),
      shooting: p.role === 'FWD' ? p.rating : p.rating - 12,
      passing: p.rating - 2,
      dribbling: p.rating,
      defending: p.role === 'DEF' || p.role === 'GK' ? p.rating : p.rating - 25,
      rating: p.rating
    });
  });

  awayClub.players.forEach((p, idx) => {
    const pos = FORMATION_433[idx].clone();
    pos.x = -pos.x;
    pos.z = -pos.z;
    roster.push({
      id: `away_${idx}`,
      name: p.name,
      number: p.number,
      team: 'AWAY',
      role: p.role,
      homePosition: pos,
      speed: Math.min(99, p.rating + 2),
      shooting: p.role === 'FWD' ? p.rating : p.rating - 12,
      passing: p.rating - 2,
      dribbling: p.rating,
      defending: p.role === 'DEF' || p.role === 'GK' ? p.rating : p.rating - 25,
      rating: p.rating
    });
  });

  return roster;
}
```

---

## `src/entities/ArticulatedPlayer.ts` (Realistic Proportions, Jersey Numbers, Arms & Referee)

```typescript
import * as THREE from 'three';
import { PlayerConfig } from '../types';

export interface KitColors {
  primary: string;
  secondary: string;
  shorts: string;
}

export class ArticulatedPlayer {
  public config: PlayerConfig;
  public group: THREE.Group = new THREE.Group();
  public position: THREE.Vector3;
  public velocity: THREE.Vector3 = new THREE.Vector3();
  public rotationY: number = 0;
  public stamina: number = 100;
  public isControlled: boolean = false;
  public tackleCooldown: number = 0;

  private leftLegPivot: THREE.Group = new THREE.Group();
  private rightLegPivot: THREE.Group = new THREE.Group();
  private leftArmPivot: THREE.Group = new THREE.Group();
  private rightArmPivot: THREE.Group = new THREE.Group();
  private selectionRing: THREE.Mesh;
  private walkCycle: number = 0;

  constructor(config: PlayerConfig, kit: KitColors, isReferee: boolean = false) {
    this.config = config;
    this.position = config.homePosition.clone();

    const jerseyTex = this.createJerseyTexture(
      isReferee ? '#facc15' : kit.primary,
      isReferee ? '#111827' : kit.secondary,
      isReferee ? 'REF' : String(config.number),
      isReferee ? 'OFFICIAL' : config.name
    );

    const jerseyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.45 });
Use code with caution.


// Sculpted Torso with Jersey Back Name & Number
const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.68, 16), jerseyMat);
torso.position.y = 1.18;
torso.scale.set(1.25, 1, 0.78);
torso.castShadow = true;
// Head + Hair 
const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 20), skinMat); 
head.position.y = 1.68; 
head.castShadow = true;
const hair = new THREE.Mesh( 
new THREE.SphereGeometry(0.165, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), 
new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 }) 
); 
hair.position.y = 1.69;
// Pelvis / Shorts
const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.24, 16), shortsMat);
pelvis.position.y = 0.78;
pelvis.scale.set(1.2, 1, 0.8);
// Articulated Legs + Socks + Boots 
const buildLeg = (xOffset: number, pivot:THREE.Group) => { 
pivot.position.set(xOffset, 0.75, 0); 
const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.36, 12), shortsMat); 
thigh.position.y = -0.18; 
const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.36, 12), jerseyMat); 
shin.position.y = -0.52; 
const boot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.26), bootMat); 
boot.position.set(0, -0.71, 0.05); 
pivot.add(thigh, shin, boot); 
this.group.add(pivot); 
};
buildLeg(-0.13, this.leftLegPivot); 
buildLeg(0.13, this.rightLegPivot);
// Articulated Arms 
const buildArm = (xOffset: number, pivot:THREE.Group) => { 
pivot.position.set(xOffset, 1.45, 0); 
const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.22, 12), jerseyMat); 
sleeve.position.y = -0.11; 
const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.32, 12), skinMat); 
forearm.position.y = -0.36; 
pivot.add(sleeve, forearm); 
this.group.add(pivot); 
};
buildArm(-0.33, this.leftArmPivot); 
buildArm(0.33, this.rightArmPivot);
// Selection Ring 
const ringGeo = new THREE.RingGeometry(0.55, 0.72, 32); 
const ringMat = new THREE.MeshBasicMaterial({ color: 0x00ff88, side: THREE.DoubleSide }); 
this.selectionRing = new THREE.Mesh(ringGeo, ringMat); 
this.selectionRing.rotation.x = -Math.PI / 2; 
this.selectionRing.position.y = 0.03; 
this.selectionRing.visible = false;
this.group.add(torso, head, hair, pelvis, this.selectionRing); 
this.group.position.copy(this.position); 
}
private createJerseyTexture(bg: string, accent: string, numberText: string, playerName: string): THREE.CanvasTexture { 
const canvas = document.createElement('canvas'); 
canvas.width = 256; 
canvas.height = 256; 
const ctx = canvas.getContext('2d')!;
ctx.fillStyle = bg; 
ctx.fillRect(0, 0, 256, 256);
// Collar & Stripe Accent 
ctx.fillStyle = accent; 
ctx.fillRect(0, 0, 256, 22); 
ctx.fillRect(0, 234, 256, 22);
// Back Name & Number (mapped to rear cylinder UV) 
ctx.fillStyle = accent; 
ctx.font = 'bold 22px Arial'; 
ctx.textAlign = 'center'; 
ctx.fillText(playerName.slice(0, 11), 192, 78);
ctx.font = '900 74px Arial'; 
ctx.fillText(numberText, 192, 152);
return new THREE.CanvasTexture(canvas); 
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
const baseSpeed ​​= this.config.speed * 0.11; 
const topSpeed ​​= canSprint ? baseSpeed ​​* 1.42 : baseSpeed;
if (moveDir.lengthSq() > 0.001) { 
const desiredVel = moveDir.clone().normalize().multiplyScalar(topSpeed); 
this.velocity.lerp(desiredVel, 12 * dt);
this.rotationY = Math.atan2(this.velocity.x, this.velocity.z); 
this.group.rotation.y = this.rotationY;
this.walkCycle += this.velocity.length() * dt * 2.4; 
const swing = Math.sin(this.walkCycle) * 0.85; 
this.leftLegPivot.rotation.x = swing; 
this.rightLegPivot.rotation.x = -swing; 
this.leftArmPivot.rotation.x = -swing * 0.65; 
this.rightArmPivot.rotation.x = swing * 0.65; 
} else { 
this.velocity.lerp(new THREE.Vector3(0, 0, 0), 10 * dt); 
this.leftLegPivot.rotation.x = 0; 
this.rightLegPivot.rotation.x = 0; 
this.leftArmPivot.rotation.x = 0; 
this.rightArmPivot.rotation.x = 0; 
}
this.position.addScaledVector(this.velocity, dt); 
this.group.position.copy(this.position); 
} 
} 
```

src/vr/VRModeManager.ts(WebXR VR Headset & Pro Camera Toggle)

```typescript 
import * as THREE from 'three';
export class VRModeManager { 
public isVRActive: boolean = false;
constructor(renderer: THREE.WebGLRenderer) { 
renderer.xr.enabled = true;
const vrBtn = document.createElement('button'); 
vrBtn.className = 'btn-ps5'; 
vrBtn.textContent = 'ENTER VR STADIUM'; 
vrBtn.style.position = 'fixed';
vrBtn.style.top= '68px'; 
vrBtn.style.right = '32px'; 
vrBtn.style.zIndex = '30';
vrBtn.addEventListener('click', async () => { 
if ('xr' in navigator && navigator.xr) { 
const supported = await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); 
if (supported) { 
const session = await navigator.xr.requestSession('immersive-vr'); 
await renderer.xr.setSession(session); 
this.isVRActive = true; 
return; 
} 
} 
// Fallback: Toggle Pitch-Side VR Spectator View 
this.isVRActive 
= ! 
this.isVRActive;
document.body.appendChild(vrBtn); 
} 
} 
```

Codex Integration Notes forGameEngine.ts

1. Replace Playerimports in GameEngine.tswith ArticulatedPlayerpassing homeCluband awayClub KitColorsfrom WORLD_CLUBS.
2. Instantiate an on-pitch referee ( new ArticulatedPlayer(refConfig, { primary: '#facc15', secondary: '#111827', shorts: '#111827' }, true)) that dynamically maintains a 12m offset from ball.position.
3. <select>WORLD_CLUBSPREMIER_LEAGUELA_LIGABUNDESLIGANPFL_AFRICAUEFA_CHAMPIONSAFCONWORLD_CUP
4. Initialize new VRModeManager(this.renderer)in GameEngineand use this.renderer.setAnimationLoop(...)instead of requestAnimationFramefor WebXR compatibility.
