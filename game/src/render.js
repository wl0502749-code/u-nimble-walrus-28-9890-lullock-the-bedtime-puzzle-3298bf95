// Everything Lullock shows, drawn on one canvas: a deep indigo sky with slow stars,
// three rings of dream tiles turning around a soft moon, and, at the end, a breathing
// circle that swells and settles. The picture dims as rings come to rest, so the frame
// at the start of a session is bright and the frame at its end is dark and quiet.

import {
  BREATHS_PER_SESSION,
  CENTRE_X,
  CENTRE_Y,
  PALETTE,
  RING_RADII,
  SLOTS,
  STEP_ANGLE,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './config.js';
import { PHASE_BREATHING, PHASE_NIGHT, PHASE_PLAY } from './puzzle.js';
import { mulberry32 } from './random.js';

const STAR_COUNT = 110;
const STAR_SEED = 20261129;

// Star field positions, fixed for the life of the page so nothing jumps between frames.
const starRand = mulberry32(STAR_SEED);
const STARS = Array.from({ length: STAR_COUNT }, () => ({
  x: starRand() * VIEW_WIDTH,
  y: starRand() * VIEW_HEIGHT,
  size: 0.6 + starRand() * 1.5,
  speed: 0.2 + starRand() * 0.5,
  phase: starRand() * Math.PI * 2,
}));

/** A five-pointed star path centred at (x, y) with the given outer radius. */
function starPath(ctx, x, y, radius) {
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const angle = -Math.PI / 2 + (point * Math.PI) / 5;
    const r = point % 2 === 0 ? radius : radius * 0.45;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (point === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** One dream tile's glyph, drawn in the tile's own colour. All art is drawn, never loaded. */
function drawGlyph(ctx, kind, x, y, size, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = Math.max(1.5, size * 0.09);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size;
  if (kind === 'moon') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.62, Math.PI * 0.35, Math.PI * 1.65);
    ctx.arc(s * 0.28, -s * 0.12, s * 0.52, Math.PI * 1.55, Math.PI * 0.45, true);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'star') {
    starPath(ctx, 0, 0, s * 0.66);
    ctx.fill();
  } else if (kind === 'cloud') {
    ctx.beginPath();
    ctx.arc(-s * 0.34, s * 0.1, s * 0.3, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(-s * 0.05, -s * 0.22, s * 0.36, Math.PI, Math.PI * 2);
    ctx.arc(s * 0.32, -s * 0.05, s * 0.3, Math.PI * 1.5, Math.PI * 0.5);
    ctx.arc(s * 0.18, s * 0.22, s * 0.26, 0, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'drop') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.66);
    ctx.bezierCurveTo(s * 0.52, -s * 0.05, s * 0.48, s * 0.5, 0, s * 0.52);
    ctx.bezierCurveTo(-s * 0.48, s * 0.5, -s * 0.52, -s * 0.05, 0, -s * 0.66);
    ctx.fill();
  } else if (kind === 'feather') {
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.28, s * 0.62, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * 0.1, -s * 0.55);
    ctx.lineTo(-s * 0.42, s * 0.62);
    ctx.stroke();
  } else if (kind === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.62);
    ctx.bezierCurveTo(s * 0.55, -s * 0.2, s * 0.42, s * 0.5, 0, s * 0.6);
    ctx.bezierCurveTo(-s * 0.42, s * 0.5, -s * 0.55, -s * 0.2, 0, -s * 0.62);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(0, s * 0.5);
    ctx.stroke();
  } else if (kind === 'bell') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, s * 0.28);
    ctx.bezierCurveTo(-s * 0.5, -s * 0.35, s * 0.5, -s * 0.35, s * 0.5, s * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, s * 0.48, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.14, -s * 0.4);
    ctx.lineTo(s * 0.14, -s * 0.4);
    ctx.stroke();
  } else {
    // key
    ctx.beginPath();
    ctx.arc(-s * 0.22, 0, s * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.05, 0);
    ctx.lineTo(s * 0.62, 0);
    ctx.moveTo(s * 0.42, 0);
    ctx.lineTo(s * 0.42, s * 0.22);
    ctx.moveTo(s * 0.58, 0);
    ctx.lineTo(s * 0.58, s * 0.22);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSky(ctx, time, brightness) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (const star of STARS) {
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * star.speed + star.phase));
    ctx.globalAlpha = twinkle * brightness;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A soft moon glow behind the rings.
  const glow = ctx.createRadialGradient(CENTRE_X, CENTRE_Y, 40, CENTRE_X, CENTRE_Y, 330);
  glow.addColorStop(0, `rgba(244, 234, 208, ${0.14 * brightness})`);
  glow.addColorStop(1, 'rgba(244, 234, 208, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(CENTRE_X - 340, CENTRE_Y - 340, 680, 680);
}

function drawRings(ctx, world, time) {
  for (let ringIndex = 0; ringIndex < world.rings.length; ringIndex += 1) {
    const ring = world.rings[ringIndex];
    const radius = RING_RADII[ringIndex];
    const isSelected = world.selected === ringIndex && world.phase === PHASE_PLAY;
    ctx.save();
    // The ring's own circle.
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = ring.resting ? PALETTE.ringRest : PALETTE.ringLine;
    ctx.lineWidth = isSelected ? 3 : 1.5;
    ctx.globalAlpha = ring.resting ? 0.95 : 0.75;
    ctx.stroke();
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(CENTRE_X, CENTRE_Y, radius + 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(201, 168, 106, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // The top notch the wisp must reach.
    const notchX = CENTRE_X;
    const notchY = CENTRE_Y - radius;
    ctx.fillStyle = ring.resting ? PALETTE.ringRest : 'rgba(216, 221, 242, 0.8)';
    ctx.beginPath();
    ctx.moveTo(notchX, notchY - 14);
    ctx.lineTo(notchX - 8, notchY - 26);
    ctx.lineTo(notchX + 8, notchY - 26);
    ctx.closePath();
    ctx.fill();
    // The tiles, turning with the ring. Slot `ring.top` is the tile at the top when
    // the ring has settled; while it eases, the leftover turn (target minus angle)
    // keeps every tile moving with the ring instead of jumping.
    for (let slot = 0; slot < SLOTS; slot += 1) {
      const kind = ring.tiles[slot];
      const angle = -Math.PI / 2 + (slot - ring.top) * STEP_ANGLE + (ring.targetAngle - ring.angle);
      const x = CENTRE_X + Math.cos(angle) * radius;
      const y = CENTRE_Y + Math.sin(angle) * radius;
      const isWisp = kind === ring.wisp;
      const atTop = slot === ring.top;
      const tileRadius = 24;
      ctx.beginPath();
      ctx.arc(x, y, tileRadius, 0, Math.PI * 2);
      ctx.fillStyle = atTop && ring.resting
        ? 'rgba(242, 212, 146, 0.28)'
        : 'rgba(20, 26, 51, 0.85)';
      ctx.fill();
      ctx.strokeStyle = isWisp ? PALETTE.wisp : PALETTE.tileDim;
      ctx.lineWidth = isWisp ? 2 : 1;
      ctx.globalAlpha = isWisp ? 0.95 : 0.55;
      ctx.stroke();
      ctx.globalAlpha = 1;
      const pulse = isWisp && !ring.resting ? 0.75 + 0.25 * Math.sin(time * 1.6 + ringIndex) : 1;
      ctx.globalAlpha = pulse;
      drawGlyph(ctx, kind, x, y, 15, isWisp ? PALETTE.wisp : PALETTE.tile);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  // The moon at the centre, brightening as the rings rest.
  const rest = world.restedCount;
  ctx.save();
  ctx.globalAlpha = 0.55 + rest * 0.15;
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(CENTRE_X, CENTRE_Y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(CENTRE_X, CENTRE_Y, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Two closed eyes on the moon: it is falling asleep with the player.
  ctx.save();
  ctx.strokeStyle = '#2a2f4a';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const dx of [-12, 12]) {
    ctx.beginPath();
    ctx.arc(CENTRE_X + dx, CENTRE_Y - 2, 6, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTurnButtons(ctx, world) {
  if (world.phase !== PHASE_PLAY) return;
  for (const [x, pointingLeft] of [[96, true], [VIEW_WIDTH - 96, false]]) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, CENTRE_Y, 30, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 26, 51, 0.8)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.textSoft;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.beginPath();
    if (pointingLeft) {
      ctx.moveTo(x - 10, CENTRE_Y);
      ctx.lineTo(x + 8, CENTRE_Y - 11);
      ctx.lineTo(x + 8, CENTRE_Y + 11);
    } else {
      ctx.moveTo(x + 10, CENTRE_Y);
      ctx.lineTo(x - 8, CENTRE_Y - 11);
      ctx.lineTo(x - 8, CENTRE_Y + 11);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawHud(ctx, world, muted) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 34px Georgia, "Times New Roman", serif';
  ctx.fillText('Lullock', 48, 64);
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = '16px Georgia, "Times New Roman", serif';
  ctx.fillText('a bedtime puzzle that dims you to sleep', 48, 92);

  ctx.textAlign = 'right';
  ctx.font = '15px Georgia, "Times New Roman", serif';
  ctx.fillStyle = PALETTE.textSoft;
  ctx.fillText(muted ? 'sound off  (M)' : 'sound on  (M)', VIEW_WIDTH - 48, 64);

  // Three small moons fill in as the rings rest.
  for (let index = 0; index < 3; index += 1) {
    const x = VIEW_WIDTH - 48 - index * 34;
    const y = 100;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = index < world.restedCount ? PALETTE.wisp : 'rgba(154, 165, 204, 0.3)';
    ctx.fill();
  }

  // The line underneath, telling the player what to do next.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = '17px Georgia, "Times New Roman", serif';
  let line = world.statusLine();
  if (world.phase === PHASE_PLAY && world.moves === 0) {
    line = 'Click a ring, or use ↑ ↓ to choose one — then turn it gently with ← →.';
  }
  ctx.fillText(line, VIEW_WIDTH / 2, VIEW_HEIGHT - 56);
  ctx.font = '14px Georgia, "Times New Roman", serif';
  ctx.fillText('← → turn · ↑ ↓ choose a ring · drag a ring to turn it · R drift again', VIEW_WIDTH / 2, VIEW_HEIGHT - 28);
  ctx.restore();
}

function drawBreathing(ctx, world) {
  const progress = world.breathProgress;
  const inhaling = world.breathPhase === 0;
  // The circle swells as the breath comes in and settles as it goes out.
  const radius = inhaling ? 84 + progress * 78 : 162 - progress * 78;
  const alpha = 0.28 + 0.22 * (inhaling ? progress : 1 - progress);
  ctx.save();
  ctx.beginPath();
  ctx.arc(CENTRE_X, CENTRE_Y, radius, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(205, 215, 255, ${alpha})`;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(CENTRE_X, CENTRE_Y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(205, 215, 255, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.breath;
  ctx.textAlign = 'center';
  ctx.font = '600 40px Georgia, "Times New Roman", serif';
  ctx.fillText(inhaling ? 'breathe in…' : 'breathe out…', CENTRE_X, CENTRE_Y - radius - 34);
  ctx.font = '17px Georgia, "Times New Roman", serif';
  ctx.fillStyle = PALETTE.textSoft;
  ctx.fillText(
    `breath ${Math.min(world.breathCount + 1, BREATHS_PER_SESSION)} of ${BREATHS_PER_SESSION}`,
    CENTRE_X,
    CENTRE_Y + radius + 44,
  );
  ctx.restore();
}

function drawNight(ctx) {
  ctx.save();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.font = '600 46px Georgia, "Times New Roman", serif';
  ctx.fillText('Good night.', CENTRE_X, CENTRE_Y - 30);
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = '19px Georgia, "Times New Roman", serif';
  ctx.fillText('The puzzle is done. The room is dark, the hum is low.', CENTRE_X, CENTRE_Y + 12);
  ctx.fillText('Sleep well — press R to drift again whenever you like.', CENTRE_X, CENTRE_Y + 44);
  ctx.restore();
}

/** Draw one frame of the world at `time` seconds. The canvas is already scaled to 1280×800. */
export function drawScene(ctx, world, time, muted) {
  drawSky(ctx, time, world.brightness);
  drawRings(ctx, world, time);
  if (world.phase === PHASE_BREATHING) drawBreathing(ctx, world);
  if (world.phase === PHASE_NIGHT) drawNight(ctx);
  // The dimming veil, before the controls and text so they stay readable as the room darkens.
  const veil = (1 - world.brightness) * 0.55;
  if (veil > 0.005) {
    ctx.fillStyle = `rgba(4, 5, 14, ${veil})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  drawTurnButtons(ctx, world);
  drawHud(ctx, world, muted);
}
