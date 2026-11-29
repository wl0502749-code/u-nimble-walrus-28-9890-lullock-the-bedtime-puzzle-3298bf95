// Lullock's boot: read the seed and the staged scene from the URL, wire the puzzle to
// the canvas, the keyboard and the mouse, and keep one slow frame loop going. The page
// needs no network and no build step: open game/index.html from any static server and
// play. ?shot=start|play|end stages a screenshot scene; ?seed=N reshuffles the rings.
import { LullockAudio } from './audio.js';
import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { LullockInput } from './input.js';
import { LullockWorld } from './puzzle.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shot = params.get('shot') ?? '';

const world = new LullockWorld(seed);
const audio = new LullockAudio();
let muted = false;
let lastStatus = '';

if (shot) stageShot(shot, world, seed);

const input = new LullockInput(canvas, world, {
  onFirstGesture() {
    audio.ensure();
  },
  onTurned() {
    if (world.justRested >= 0) {
      audio.chime(world.justRested);
      world.justRested = -1;
    }
  },
  onToggleSound() {
    audio.ensure();
    muted = audio.toggleMuted();
  },
  onRestart() {
    world.reset(world.seed + 1);
    audio.lastBreathPhase = 0;
  },
});
void input;

// The canvas keeps the 1280×800 layout and scales to the window, staying sharp.
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / VIEW_WIDTH, canvas.height / VIEW_HEIGHT);
  const offsetX = (canvas.width - VIEW_WIDTH * scale) / 2;
  const offsetY = (canvas.height - VIEW_HEIGHT * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  world.update(dt);
  audio.setVolume(world.volume);
  audio.breathSwell(world.breathPhase);
  drawScene(ctx, world, now / 1000, muted);
  const line = world.statusLine();
  if (line !== lastStatus) {
    statusLine.textContent = line;
    lastStatus = line;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// For the curious, and for automated play: the live world, on the window.
window.LULLOCK = { world, audio };
