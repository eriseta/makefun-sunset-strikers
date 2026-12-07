// Synthesised sound with WebAudio: no audio files, nothing to load. A short
// thump for a kick, a two-tone whistle for kickoff and full time, and a wash
// of filtered noise for the crowd when a goal goes in. Sound starts only
// after the player's first key or click, as browsers require; in screenshot
// scenes it stays silent.

export class SoundBox {
  constructor() {
    this.context = null;
    this.master = null;
  }

  /** Create the context on a user gesture; safe to call again and again. */
  unlock() {
    if (this.context !== null) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (Ctor === undefined) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.context.destination);
    } catch {
      this.context = null;
    }
  }

  tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
    if (this.context === null || this.master === null) return;
    const at = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), at + seconds);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(at);
    osc.stop(at + seconds + 0.02);
  }

  noise(seconds, volume, delay = 0) {
    if (this.context === null || this.master === null) return;
    const at = this.context.currentTime + delay;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(at);
  }

  kick(power) {
    this.tone(120, 45, 0.09, 'sine', 0.25 + 0.4 * power);
  }

  bounce() {
    this.tone(210, 120, 0.05, 'triangle', 0.08);
  }

  whistle(times = 1) {
    for (let i = 0; i < times; i += 1) {
      this.tone(2350, 2250, 0.16, 'square', 0.05, i * 0.22);
      this.tone(2480, 2380, 0.16, 'square', 0.04, i * 0.22);
    }
  }

  cheer() {
    this.noise(1.6, 0.5);
    this.noise(2.4, 0.3, 0.25);
    this.tone(523, 523, 0.14, 'triangle', 0.12, 0.05);
    this.tone(659, 659, 0.14, 'triangle', 0.12, 0.2);
    this.tone(784, 784, 0.3, 'triangle', 0.14, 0.35);
  }
}
