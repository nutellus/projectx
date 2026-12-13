import { clamp } from "./model";
export class Camera {
  x = 0;
  y = 0;
  z = 1;
  tx = 0;
  ty = 0;
  tz = 1;
  keys = new Set<string>();
  constructor(
    public w: number,
    public h: number,
  ) {}
  get min() {
    return Math.min(innerWidth / this.w, innerHeight / this.h);
  }
  focus(x: number, y: number, z: number, now = false) {
    this.tz = clamp(z, this.min, 3.8);
    const dx = Math.min(this.w / 2, innerWidth / 2 / this.tz),
      dy = Math.min(this.h / 2, innerHeight / 2 / this.tz);
    this.tx = clamp(x, dx, this.w - dx);
    this.ty = clamp(y, dy, this.h - dy);
    if (now) {
      this.x = this.tx;
      this.y = this.ty;
      this.z = this.tz;
    }
  }
  zoom(f: number, x = innerWidth / 2, y = innerHeight / 2) {
    const z = clamp(this.tz * f, this.min, 3.8),
      d = 1 / this.tz - 1 / z;
    this.focus(
      this.tx + (x - innerWidth / 2) * d,
      this.ty + (y - innerHeight / 2) * d,
      z,
    );
  }
  point(x: number, y: number) {
    return {
      x: this.x + (x - innerWidth / 2) / this.z,
      y: this.y + (y - innerHeight / 2) / this.z,
    };
  }
  tick(dt: number) {
    const key = (s: string) => Number(this.keys.has("Key" + s)),
      d = (dt * 680) / this.z;
    this.focus(
      this.tx + (key("D") - key("A")) * d,
      this.ty + (key("S") - key("W")) * d,
      this.tz,
    );
    for (const [v, t] of [
      ["z", "tz"],
      ["x", "tx"],
      ["y", "ty"],
    ] as const) {
      const delta = this[t] - this[v];
      this[v] +=
        Math.abs(delta) < 0.0001 ? delta : delta * (1 - Math.exp(-13 * dt));
    }
  }
}
