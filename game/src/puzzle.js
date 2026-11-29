// The puzzle itself, with no drawing and no sound: three rings that turn, one at a time,
// until each ring's wisp tile rests at the top notch. There is no score, no timer and no
// fail state; a ring that rests stays resting, and when all three rest the session moves
// on to its breathing cue. Pure logic, so a session can be played through in a test.

import {
  BREATHS_PER_SESSION,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  BRIGHTNESS_END,
  BRIGHTNESS_START,
  RING_COUNT,
  SLOTS,
  STEP_ANGLE,
  TILE_KINDS,
  TURN_EASE,
  VOLUME_END,
  VOLUME_START,
  WISP_KINDS,
} from './config.js';
import { mulberry32, pickInt } from './random.js';

export const PHASE_PLAY = 'play';
export const PHASE_BREATHING = 'breathing';
export const PHASE_NIGHT = 'night';

/** A fresh ring: its tiles, which tile is at the top, and where it is turning to. */
function freshRing(rand, ringIndex) {
  const wisp = WISP_KINDS[ringIndex];
  // Start with the wisp somewhere that is not already the top, so every ring needs turning.
  let top = pickInt(rand, SLOTS);
  while (TILE_KINDS[top] === wisp) top = pickInt(rand, SLOTS);
  return {
    tiles: [...TILE_KINDS],
    top,
    angle: 0,
    targetAngle: 0,
    resting: false,
    wisp,
  };
}

export class LullockWorld {
  constructor(seed = 1) {
    this.seed = seed;
    this.reset(seed);
  }

  reset(seed = this.seed) {
    this.seed = seed;
    const rand = mulberry32(seed);
    this.rings = Array.from({ length: RING_COUNT }, (_, index) => freshRing(rand, index));
    this.selected = 0;
    this.phase = PHASE_PLAY;
    this.breathCount = 0;
    this.breathTime = 0;
    this.moves = 0;
    this.justRested = -1;
    this.started = false;
  }

  /** The tile currently sitting at the top notch of `ringIndex`. */
  topTile(ringIndex) {
    const ring = this.rings[ringIndex];
    return ring.tiles[ring.top];
  }

  /** How many rings have come to rest, from 0 to 3. */
  get restedCount() {
    return this.rings.filter((ring) => ring.resting).length;
  }

  /** The scene's brightness: full at the start, dimmed when every ring rests. */
  get brightness() {
    const progress = this.restedCount / RING_COUNT;
    return BRIGHTNESS_START + (BRIGHTNESS_END - BRIGHTNESS_START) * progress;
  }

  /** The pad's volume: it quiets as the scene dims. */
  get volume() {
    const progress = this.restedCount / RING_COUNT;
    return VOLUME_START + (VOLUME_END - VOLUME_START) * progress;
  }

  /** Turn the selected ring one step: +1 clockwise, -1 the other way. */
  turnSelected(direction) {
    return this.turnRing(this.selected, direction);
  }

  /** Turn one ring one step; a resting ring stays where it is. Returns true if it moved. */
  turnRing(ringIndex, direction) {
    const ring = this.rings[ringIndex];
    if (this.phase !== PHASE_PLAY || ring.resting) return false;
    const step = direction >= 0 ? 1 : -1;
    ring.top = (ring.top + step + SLOTS) % SLOTS;
    ring.targetAngle += step * STEP_ANGLE;
    this.moves += 1;
    this.started = true;
    this.justRested = -1;
    if (this.topTile(ringIndex) === ring.wisp) this.restRing(ringIndex);
    return true;
  }

  /** Choose which ring the keys and the arrows turn; resting rings are skipped. */
  selectRing(ringIndex) {
    if (ringIndex < 0 || ringIndex >= RING_COUNT) return;
    if (this.rings[ringIndex].resting) return;
    this.selected = ringIndex;
  }

  /** Move the selection to the next ring that still needs turning. */
  selectNext(direction) {
    for (let hop = 1; hop <= RING_COUNT; hop += 1) {
      const candidate = (this.selected + direction * hop + RING_COUNT * 2) % RING_COUNT;
      if (!this.rings[candidate].resting) {
        this.selected = candidate;
        return;
      }
    }
  }

  /** Lay a ring to rest: it locks, and the session dims one step further. */
  restRing(ringIndex) {
    const ring = this.rings[ringIndex];
    ring.resting = true;
    this.justRested = ringIndex;
    if (this.selected === ringIndex) this.selectNext(1);
    if (this.restedCount === RING_COUNT) {
      this.phase = PHASE_BREATHING;
      this.breathCount = 0;
      this.breathTime = 0;
    }
  }

  /** For staged scenes and tests: put a ring's wisp at the top at once, resting it. */
  settleRing(ringIndex) {
    const ring = this.rings[ringIndex];
    ring.top = ring.tiles.indexOf(ring.wisp);
    ring.angle = 0;
    ring.targetAngle = 0;
    this.restRing(ringIndex);
  }

  /** One breath lasts this long; the cue counts `breathCount` whole breaths. */
  get breathCycleSeconds() {
    return BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  }

  /** 0 while breathing in, 1 while breathing out; only meaningful while breathing. */
  get breathPhase() {
    return this.breathTime < BREATH_IN_SECONDS ? 0 : 1;
  }

  /** How far through the current inhale or exhale, from 0 to 1. */
  get breathProgress() {
    if (this.breathTime < BREATH_IN_SECONDS) return this.breathTime / BREATH_IN_SECONDS;
    return (this.breathTime - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  }

  /** Advance the world by `dt` seconds: ease the rings, run the breathing cue. */
  update(dt) {
    for (const ring of this.rings) {
      const gap = ring.targetAngle - ring.angle;
      ring.angle += gap * Math.min(1, TURN_EASE * dt);
      if (Math.abs(ring.targetAngle - ring.angle) < 0.0005) ring.angle = ring.targetAngle;
    }
    if (this.phase === PHASE_BREATHING) {
      this.breathTime += dt;
      if (this.breathTime >= this.breathCycleSeconds) {
        this.breathTime -= this.breathCycleSeconds;
        this.breathCount += 1;
        if (this.breathCount >= BREATHS_PER_SESSION) this.phase = PHASE_NIGHT;
      }
    }
  }

  /** A short line describing where the session stands, for the screen-reader status. */
  statusLine() {
    if (this.phase === PHASE_NIGHT) return 'Good night. The puzzle is done; press R to drift again.';
    if (this.phase === PHASE_BREATHING) {
      const word = this.breathPhase === 0 ? 'Breathe in' : 'Breathe out';
      return `${word} — breath ${Math.min(this.breathCount + 1, BREATHS_PER_SESSION)} of ${BREATHS_PER_SESSION}.`;
    }
    const rested = this.restedCount;
    if (rested === 0) return 'Turn the rings until each glowing wisp rests at the top.';
    return `${rested} of ${RING_COUNT} rings resting. Turn the remaining rings to the top.`;
  }
}
