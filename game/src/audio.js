// The sound of Lullock, made on the spot with the Web Audio API: a soft two-note pad
// that hums underneath the puzzle, a gentle chime when a ring comes to rest, and a low
// swell on each breath of the closing cue. No sound files, nothing fetched; the pad
// starts only after the player's first gesture, as browsers require, and its volume
// follows the world's dimming so the session quiets as it darkens.
export class LullockAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.padOscillators = [];
    this.muted = false;
    this.volume = 0.5;
    this.lastBreathPhase = 0;
  }

  /** Create the audio graph on the player's first gesture; safe to call more than once. */
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    this.context = context;
    this.master = context.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(context.destination);

    // Two slow sines a fifth apart, with a slow swell, for a warm bedtime hum.
    const padGain = context.createGain();
    padGain.gain.value = 0.5;
    padGain.connect(this.master);
    for (const [frequency, detune] of [[110, -4], [164.81, 3], [220, 0]]) {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = detune;
      oscillator.connect(padGain);
      oscillator.start();
      this.padOscillators.push(oscillator);
    }
    const swell = context.createOscillator();
    swell.type = 'sine';
    swell.frequency.value = 0.07;
    const swellGain = context.createGain();
    swellGain.gain.value = 0.18;
    swell.connect(swellGain);
    swellGain.connect(padGain.gain);
    swell.start();
    this.padOscillators.push(swell);
  }

  /** Follow the world's dimming: the pad quiets as the scene darkens. */
  setVolume(volume) {
    this.volume = volume;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : volume, this.context.currentTime, 0.8);
    }
  }

  toggleMuted() {
    this.muted = !this.muted;
    this.setVolume(this.volume);
    return this.muted;
  }

  /** One soft chime, higher for each ring that rests, in turn. */
  chime(ringIndex) {
    if (!this.context || !this.master || this.muted) return;
    const frequencies = [523.25, 587.33, 659.25];
    const oscillator = this.context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequencies[ringIndex] ?? 523.25;
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + 2.6);
  }

  /** A low swell when a breath turns from in to out, and back again. */
  breathSwell(phase) {
    if (!this.context || !this.master || this.muted || phase === this.lastBreathPhase) return;
    this.lastBreathPhase = phase;
    const oscillator = this.context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = phase === 0 ? 196 : 146.83;
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 1.2);
    gain.gain.linearRampToValueAtTime(0.0001, now + 3.2);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + 3.4);
  }
}
