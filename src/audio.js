export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.rainGain = null;
    this.enabled = true;
    this.lastBeep = 0;
    this.ambienceStarted = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      this.startAmbience();
    } catch (e) {
      console.warn('Audio unavailable', e);
    }
  }

  startAmbience() {
    if (!this.ctx || this.ambienceStarted) return;
    this.ambienceStarted = true;
    const ctx = this.ctx;

    // rain: filtered white noise
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.34;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 0.25;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0.055;
    noise.connect(filter).connect(this.rainGain).connect(this.master);
    noise.start();

    // low industrial hum
    const hum = ctx.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.value = 43;
    const hum2 = ctx.createOscillator();
    hum2.type = 'sine';
    hum2.frequency.value = 86.5;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 120;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.024;
    hum.connect(lp); hum2.connect(lp); lp.connect(humGain).connect(this.master);
    hum.start(); hum2.start();
  }

  tone(freq, dur = .08, type = 'sine', volume = .1, slide = 0) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + .008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + .02);
  }

  noiseBurst(dur = .08, volume = .07, freq = 900, q = .8) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = volume;
    src.connect(filter).connect(g).connect(this.master);
    src.start();
  }

  click() { this.tone(620, .05, 'square', .035, 40); }
  step(sprint = false) {
    this.noiseBurst(sprint ? .09 : .07, sprint ? .06 : .036, sprint ? 380 : 520, 1.1);
  }
  beep(level = .5) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBeep < .55) return;
    this.lastBeep = now;
    this.tone(level > .7 ? 1120 : 780, .07, 'square', .04, -40);
  }
  relayStart() { this.tone(280, .12, 'sawtooth', .035, 120); }
  relayDone() {
    this.tone(440, .12, 'sine', .09);
    setTimeout(() => this.tone(660, .16, 'sine', .08), 100);
    setTimeout(() => this.tone(990, .25, 'sine', .07), 210);
  }
  takedown() {
    this.noiseBurst(.18, .15, 240, .5);
    this.tone(82, .22, 'sine', .13, -30);
  }
  alert() {
    this.tone(880, .12, 'square', .08, -120);
    setTimeout(() => this.tone(660, .14, 'square', .07, -100), 140);
  }
  win() {
    [392, 523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, .4, 'sine', .075), i * 150));
  }
  fail() {
    this.tone(160, .5, 'sawtooth', .09, -70);
    setTimeout(() => this.tone(110, .7, 'sawtooth', .08, -40), 180);
  }
}
