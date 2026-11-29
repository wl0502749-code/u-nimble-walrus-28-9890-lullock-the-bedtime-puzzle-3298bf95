// Lullock's fixed numbers: the rings, the tiles, the colours and the slow timings.
// Nothing here moves fast on purpose: one step turns in about two thirds of a second,
// one breath takes ten seconds, and the whole session is meant to take a few minutes.
export const SLOTS = 8;
export const RING_COUNT = 3;

// Radius of each ring in canvas pixels, outermost first.
export const RING_RADII = [252, 186, 120];
// The tile kind that must reach the top notch for each ring to rest.
export const WISP_KINDS = ['moon', 'star', 'cloud'];
// The eight dream tiles carried on every ring, in order around it.
export const TILE_KINDS = ['moon', 'star', 'cloud', 'drop', 'feather', 'leaf', 'bell', 'key'];

// One step is one slot around the ring.
export const STEP_ANGLE = (Math.PI * 2) / SLOTS;
// How quickly a ring eases toward where it was turned to (per second).
export const TURN_EASE = 4.5;
// A ring counts as settled when its angle is this close to its target.
export const SETTLE_EPSILON = 0.002;

// Night palette: deep indigo that stays readable as it darkens.
export const PALETTE = {
  skyTop: '#1b2247',
  skyBottom: '#0a0d1f',
  star: '#dfe6ff',
  moon: '#f4ead0',
  ringLine: '#4a5588',
  ringRest: '#c9a86a',
  tile: '#8fa0d8',
  tileDim: '#5a6390',
  wisp: '#f2d492',
  text: '#d8ddf2',
  textSoft: '#9aa5cc',
  breath: '#cdd7ff',
};

// The scene's brightness at each stage of the wind-down.
export const BRIGHTNESS_START = 1;
export const BRIGHTNESS_END = 0.42;
// The pad's volume at each stage; it quiets as the scene dims.
export const VOLUME_START = 0.5;
export const VOLUME_END = 0.16;

// Breathing cue: seconds for one breath in, one breath out, and how many breaths close a session.
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATHS_PER_SESSION = 3;

// Canvas size the layout is drawn for; the page scales it to the window.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const CENTRE_X = 640;
export const CENTRE_Y = 430;
