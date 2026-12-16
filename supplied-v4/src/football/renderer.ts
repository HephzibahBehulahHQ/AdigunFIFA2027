import { MatchEngine } from "./engine";
import { PITCH } from "./physics";
import { PlayerRuntime } from "./types";

const SCALE = 12; // px per meter

export function renderMatch(
  ctx: CanvasRenderingContext2D,
  e: MatchEngine,
  time: number,
) {
  const W = PITCH.W * SCALE;
  const H = PITCH.H * SCALE;
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Stadium background
  ctx.fillStyle = "#0a1628";
  ctx.fillRect(0, 0, W, H);

  // Pitch stripes
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#1e6b3a" : "#1a5f33";
    ctx.fillRect((i * W) / stripes, 0, W / stripes, H);
  }

  // Pitch lines
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, W - 4, H - 4);
  ctx.beginPath();
  ctx.moveTo(W / 2, 0);
  ctx.lineTo(W / 2, H);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, PITCH.CIRCLE_R * SCALE, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty areas
  const penW = PITCH.PENALTY_D * SCALE;
  const penH = PITCH.PENALTY_W * SCALE;
  ctx.strokeRect(0, (H - penH) / 2, penW, penH);
  ctx.strokeRect(W - penW, (H - penH) / 2, penW, penH);

  // Six-yard boxes
  const sixW = PITCH.SIX_D * SCALE;
  const sixH = PITCH.SIX_W * SCALE;
  ctx.strokeRect(0, (H - sixH) / 2, sixW, sixH);
  ctx.strokeRect(W - sixW, (H - sixH) / 2, sixW, sixH);

  // Goals
  const goalH = PITCH.GOAL_W * SCALE;
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillRect(0, (H - goalH) / 2, 4, goalH);
  ctx.fillRect(W - 4, (H - goalH) / 2, 4, goalH);

  // Draw players
  for (const p of [...e.homePlayers, ...e.awayPlayers]) {
    if (p.sentOff) continue;
    drawPlayer(ctx, p, e, time);
  }

  // Ball
  const bx = e.ball.x * SCALE;
  const by = e.ball.y * SCALE;
  const bz = e.ball.z * SCALE * 0.6;
  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.arc(bx, by, 5, 0, Math.PI * 2);
  ctx.fill();
  // ball
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(bx, by - bz, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: PlayerRuntime,
  e: MatchEngine,
  time: number,
) {
  const x = p.x * SCALE;
  const y = p.y * SCALE;
  const isHome = p.teamId === e.home.id;
  const team = isHome ? e.home : e.away;
  const kit = team.kit;
  const isGK = p.data.role === "GK";
  const shirt = isGK ? kit.gkPrimary : kit.primary;
  const shorts = isGK ? kit.gkSecondary : kit.shorts;
  const socks = isGK ? kit.gkPrimary : kit.socks;

  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // run bob
  const moving = p.state === "run" || p.state === "sprint";
  const bob = moving ? Math.sin(time * 0.02 + p.data.number) * 2 : 0;

  // legs
  ctx.fillStyle = socks;
  ctx.fillRect(x - 6, y + 2 + bob, 4, 10);
  ctx.fillRect(x + 2, y + 2 - bob, 4, 10);
  // boots
  ctx.fillStyle = p.data.boots;
  ctx.fillRect(x - 7, y + 11 + bob, 6, 3);
  ctx.fillRect(x + 2, y + 11 - bob, 6, 3);

  // shorts
  ctx.fillStyle = shorts;
  ctx.fillRect(x - 7, y - 4, 14, 8);

  // shirt
  ctx.fillStyle = shirt;
  ctx.fillRect(x - 8, y - 16, 16, 14);

  // arms
  ctx.fillStyle = p.data.skin;
  ctx.fillRect(x - 11, y - 14 + bob, 3, 9);
  ctx.fillRect(x + 8, y - 14 - bob, 3, 9);

  // head
  ctx.fillStyle = p.data.skin;
  ctx.beginPath();
  ctx.arc(x, y - 20, 6, 0, Math.PI * 2);
  ctx.fill();
  // hair
  ctx.fillStyle = p.data.hair;
  ctx.beginPath();
  ctx.arc(x, y - 23, 6, Math.PI, 0);
  ctx.fill();

  // number on shirt
  ctx.fillStyle = isGK ? "#000" : kit.secondary;
  ctx.font = "bold 8px monospace";
  ctx.textAlign = "center";
  ctx.fillText(String(p.data.number), x, y - 8);

  // facing indicator
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(p.facing) * 12, y + Math.sin(p.facing) * 12);
  ctx.stroke();

  // controlled marker
  if (p.data.id === e.state.controlledPlayerId) {
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 10, 18, 0, Math.PI * 2);
    ctx.stroke();
    // name tag
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    const label = `${p.data.name} · ${p.data.number}`;
    ctx.font = "bold 10px monospace";
    const tw = ctx.measureText(label).width;
    ctx.fillRect(x - tw / 2 - 4, y - 46, tw + 8, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, x, y - 36);
  }

  // stamina bar for controlled
  if (p.data.id === e.state.controlledPlayerId) {
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(x - 16, y + 18, 32, 3);
    ctx.fillStyle =
      p.stamina > 50 ? "#00e5ff" : p.stamina > 20 ? "#ffb300" : "#ef4444";
    ctx.fillRect(x - 16, y + 18, (32 * p.stamina) / 100, 3);
  }
}
