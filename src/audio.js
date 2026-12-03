export class Ambience {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.started = false;
    this.danceTimer = null;
    this.danceStep = 0;
    this.shakerBuffer = null;
  }

  async init() {
    if (this.started) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.ctx.destination);

    this.buildRain(this.ctx, this.master);
    this.buildPad(this.ctx, this.master);
    this.buildCrackle(this.ctx, this.master);
    this.shakerBuffer = this.makeNoiseBurst(this.ctx, 0.09);

    this.started = true;
    this.master.gain.setTargetAtTime(this.enabled ? 0.7 : 0, this.ctx.currentTime, 1.2);
  }

  buildRain(ctx, destination) {
    const seconds = 4;
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = last * 0.16 + white * 0.84;
        data[i] = last;
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 1250;
    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 220;
    const gain = ctx.createGain();
    gain.gain.value = 0.065;
    const pan = ctx.createStereoPanner();
    pan.pan.value = -0.25;
    source.connect(high).connect(low).connect(gain).connect(pan).connect(destination);
    source.start();
  }

  buildPad(ctx, destination) {
    const notes = [110, 164.81, 220, 277.18];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.Q.value = 0.4;
    const gain = ctx.createGain();
    gain.gain.value = 0.017;
    const pan = ctx.createStereoPanner();
    pan.pan.value = 0.15;
    filter.connect(gain).connect(pan).connect(destination);

    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      osc.type = index % 2 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (index - 1.5) * 3;
      const g = ctx.createGain();
      g.gain.value = index === 0 ? 0.7 : 0.35;
      osc.connect(g).connect(filter);
      osc.start();

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.05 + index * 0.017;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.12;
      lfo.connect(lfoGain).connect(g.gain);
      lfo.start();
    });

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.027;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 170;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
  }

  buildCrackle(ctx, destination) {
    const seconds = 6;
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      if (Math.random() < 0.00022) {
        const amp = 0.15 + Math.random() * 0.5;
        for (let j = 0; j < 22 && i + j < length; j += 1) {
          data[i + j] += (Math.random() * 2 - 1) * amp * Math.exp(-j / 5);
        }
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 3800;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = 0.08;
    source.connect(filter).connect(gain).connect(destination);
    source.start();
  }

  tone(freq, duration = 0.18, { type = 'sine', volume = 0.05, delay = 0 } = {}) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  click() {
    this.tone(520, 0.1, { type: 'triangle', volume: 0.025 });
    this.tone(780, 0.08, { type: 'sine', volume: 0.012, delay: 0.04 });
  }

  spark() {
    this.tone(659.25, 0.35, { type: 'sine', volume: 0.045 });
    this.tone(987.77, 0.45, { type: 'sine', volume: 0.03, delay: 0.08 });
    this.tone(1318.5, 0.5, { type: 'sine', volume: 0.018, delay: 0.16 });
  }

  laugh() {
    this.tone(392, 0.16, { type: 'triangle', volume: 0.02 });
    this.tone(523.25, 0.18, { type: 'triangle', volume: 0.018, delay: 0.1 });
    this.tone(659.25, 0.22, { type: 'triangle', volume: 0.016, delay: 0.2 });
  }

  soft() {
    this.tone(329.63, 0.7, { type: 'sine', volume: 0.025 });
    this.tone(493.88, 0.8, { type: 'sine', volume: 0.016, delay: 0.06 });
  }

  makeNoiseBurst(ctx, seconds) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const env = Math.pow(1 - i / length, 3);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    return buffer;
  }

  kick(volume = 0.04) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, t0);
    osc.frequency.exponentialRampToValueAtTime(46, t0 + 0.16);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.23);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.27);
  }

  brush(volume = 0.006) {
    if (!this.ctx || !this.enabled || !this.shakerBuffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.shakerBuffer;
    const high = this.ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 5200;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.connect(high).connect(gain).connect(this.master);
    source.start();
  }

  danceTick() {
    if (!this.ctx || !this.enabled) return;
    const step = this.danceStep % 16;
    if (step === 0) this.kick(0.05);
    if (step === 6 || step === 14) this.kick(0.026);
    if (step % 2 === 1) this.brush(0.005);
    if (step % 4 === 2) this.brush(0.009);
    if (step === 0 || step === 8) this.tone(110, 0.7, { type: 'sine', volume: 0.011 });
    if (step === 5) this.tone(164.81, 0.45, { type: 'sine', volume: 0.008 });
    if (step === 11) this.tone(146.83, 0.45, { type: 'sine', volume: 0.008 });
    this.danceStep += 1;
  }

  startDance() {
    if (!this.ctx || !this.enabled || this.danceTimer) return;
    this.danceStep = 0;
    const interval = (60 / 84 / 2) * 1000;
    this.danceTimer = setInterval(() => this.danceTick(), interval);
    this.danceTick();
  }

  stopDance() {
    if (this.danceTimer) clearInterval(this.danceTimer);
    this.danceTimer = null;
  }

  setEnabled(value) {
    this.enabled = value;
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(value ? 0.7 : 0, this.ctx.currentTime, 0.3);
  }
}
