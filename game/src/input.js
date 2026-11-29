// Hands on the puzzle: keyboard and mouse (and touch, through pointer events).
// Arrow keys turn the chosen ring one slow step at a time; clicking a ring chooses it
// and dragging it sideways turns it; the two soft arrows at the screen's edges turn it
// too. Nothing here is fast: one press is one gentle step.

import { CENTRE_X, CENTRE_Y, RING_RADII, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { PHASE_NIGHT, PHASE_PLAY } from './puzzle.js';

// Horizontal drag across this many pixels turns a ring one step.
const DRAG_STEP_PIXELS = 48;

export class LullockInput {
  constructor(canvas, world, hooks) {
    this.canvas = canvas;
    this.world = world;
    this.hooks = hooks;
    this.dragging = null;
    this.bind();
  }

  /** Canvas pixels under the pointer, in the 1280×800 layout space. */
  toLayout(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
    };
  }

  /** Which ring band, if any, the layout point falls on. */
  ringAt(x, y) {
    const distance = Math.hypot(x - CENTRE_X, y - CENTRE_Y);
    for (let index = 0; index < RING_RADII.length; index += 1) {
      if (Math.abs(distance - RING_RADII[index]) <= 34) return index;
    }
    return -1;
  }

  onKeyDown(event) {
    const world = this.world;
    const key = event.key;
    if (key === 'm' || key === 'M') {
      this.hooks.onToggleSound();
      return;
    }
    if (key === 'r' || key === 'R') {
      this.hooks.onRestart();
      return;
    }
    if (world.phase !== PHASE_PLAY) return;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      this.hooks.onFirstGesture();
      world.turnSelected(-1);
      this.hooks.onTurned();
      event.preventDefault();
    } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      this.hooks.onFirstGesture();
      world.turnSelected(1);
      this.hooks.onTurned();
      event.preventDefault();
    } else if (key === ' ' || key === 'Enter') {
      this.hooks.onFirstGesture();
      world.turnSelected(1);
      this.hooks.onTurned();
      event.preventDefault();
    } else if (key === 'ArrowUp' || key === 'w' || key === 'W') {
      world.selectNext(-1);
      event.preventDefault();
    } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
      world.selectNext(1);
      event.preventDefault();
    }
  }

  onPointerDown(event) {
    const { x, y } = this.toLayout(event);
    this.hooks.onFirstGesture();
    // The soft arrows at the screen's edges turn the chosen ring.
    if (this.world.phase === PHASE_PLAY) {
      if (Math.hypot(x - 96, y - CENTRE_Y) <= 34) {
        this.world.turnSelected(-1);
        this.hooks.onTurned();
        return;
      }
      if (Math.hypot(x - (VIEW_WIDTH - 96), y - CENTRE_Y) <= 34) {
        this.world.turnSelected(1);
        this.hooks.onTurned();
        return;
      }
    }
    const ring = this.ringAt(x, y);
    if (ring >= 0 && this.world.phase === PHASE_PLAY) {
      this.world.selectRing(ring);
      this.dragging = { ring, startX: x, carried: 0 };
    }
  }

  onPointerMove(event) {
    if (!this.dragging) return;
    const { x } = this.toLayout(event);
    const moved = x - this.dragging.startX - this.dragging.carried;
    const steps = Math.trunc(moved / DRAG_STEP_PIXELS);
    if (steps !== 0) {
      this.dragging.carried += steps * DRAG_STEP_PIXELS;
      for (let count = 0; count < Math.abs(steps); count += 1) {
        if (!this.world.turnRing(this.dragging.ring, Math.sign(steps))) break;
      }
      this.hooks.onTurned();
    }
  }

  onPointerUp() {
    this.dragging = null;
  }

  bind() {
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    this.canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    window.addEventListener('pointermove', (event) => this.onPointerMove(event));
    window.addEventListener('pointerup', () => this.onPointerUp());
  }
}
