import { state } from "./state";
import { index, rand, type World } from "./model";
import type { Camera } from "./camera";
class Ambience {
  ctx?: AudioContext;
  gain?: GainNode;
  filter?: BiquadFilterNode;
  last = -5;
  enable() {
    if (this.ctx) {
      this.ctx.resume();
      return;
    }
    const ctx = (this.ctx = new AudioContext()),
      buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const a = buffer.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = rand(i) * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    this.filter = ctx.createBiquadFilter();
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    src.connect(this.filter).connect(this.gain).connect(ctx.destination);
    src.start();
  }
  tick(c: Camera, w: World) {
    const ctx = this.ctx;
    if (!ctx || !this.gain || !this.filter) return;
    const t = ctx.currentTime;
    if (t - this.last < 0.25) return;
    const i = index(c.x, c.y, w.w),
      b = w.biome[i],
      rain = [2, 3].includes(state.weather);
    this.filter.frequency.setTargetAtTime(
      rain ? 1800 : w.river[i] ? 1000 : !b ? 420 : b === 13 ? 160 : 650,
      t,
      0.4,
    );
    this.gain.gain.setTargetAtTime(
      state.volume *
        (rain ? 0.002 : !b ? 0.002 * (1 + 0.35 * Math.sin(t)) : 0.00075),
      t,
      0.18,
    );
    if (
      !rain &&
      Math.floor(this.last / 6) !== Math.floor(t / 6) &&
      b &&
      b < 6 &&
      state.hour > 5 &&
      state.hour < 19
    ) {
      const bird = ctx.createOscillator(),
        v = ctx.createGain();
      bird.frequency.value = 1780;
      bird.frequency.linearRampToValueAtTime(2640, t + 0.17);
      v.gain.value = 0.00017 * state.volume;
      v.gain.setTargetAtTime(0, t + 0.09, 0.035);
      bird.connect(v).connect(ctx.destination);
      bird.start();
      bird.stop(t + 0.32);
    }
    this.last = t;
  }
}
export const audio = new Ambience();
