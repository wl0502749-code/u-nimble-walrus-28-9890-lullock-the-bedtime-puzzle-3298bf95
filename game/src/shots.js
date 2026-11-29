// The staged scenes behind ?shot=start|play|end, for the screenshots. Each one plays
// the real rules forward from a fresh world, so the frame is what a real session looks
// like at that point — the puzzle near its start, the scene dimmed and quieted later on,
// and the closing breathing cue — and the same seed always gives the same frame.
import { STEP_ANGLE } from './config.js';
import { PHASE_BREATHING } from './puzzle.js';

/**
 * Set `world` to the named scene and return the seed it was staged with.
 * start: a fresh puzzle, nothing turned yet.
 * play: two rings resting, the third still turning, the room already dimmed.
 * end: every ring resting, the breathing cue halfway through its first breath in.
 */
export function stageShot(name, world, seed = 1) {
  world.reset(seed);
  if (name === 'play') {
    world.settleRing(0);
    world.settleRing(1);
    // Put the last ring three steps from rest, mid-puzzle: its wisp three slots
    // from the top, the ring still easing toward where it was turned to.
    const ring = world.rings[2];
    const wispSlot = ring.tiles.indexOf(ring.wisp);
    ring.top = (wispSlot + 3) % ring.tiles.length;
    ring.targetAngle = 3 * STEP_ANGLE;
    ring.angle = 0;
    world.moves = 9;
    world.started = true;
    // Let the ring ease most of the way to its target.
    for (let step = 0; step < 40; step += 1) world.update(1 / 30);
    return { phase: world.phase, seed };
  }
  if (name === 'end') {
    world.settleRing(0);
    world.settleRing(1);
    world.settleRing(2);
    // Halfway through the first breath in, so the circle is swelling.
    world.breathTime = 2;
    return { phase: PHASE_BREATHING, seed };
  }
  return { phase: world.phase, seed };
}
