import {
  fields,
  hash,
  noise,
  rand,
  clamp,
  type Settings,
  type World,
} from "./model.ts";

export const directions = (w: number) => [
  1,
  -1,
  w,
  -w,
  w + 1,
  w - 1,
  1 - w,
  -1 - w,
];
export function generate(cfg: Settings) {
  const key = hash(cfg.seed),
    w = cfg.size,
    h = Math.round(w * 0.72),
    n = w * h;
  const world: World = {
    cfg,
    key,
    w,
    h,
    ...fields(n),
    sites: [],
    realms: [],
    routes: [],
  };
  const { height, heat, moist, biome, shore, down, river } = world;
  const shape = cfg.shape === 3 ? Math.floor(rand(key) * 3) : cfg.shape;
  for (let i = 0; i < n; i++) {
    let x = i % w,
      y = Math.floor(i / w),
      u = (x / w) * 2 - 1,
      v = (y / h) * 2 - 1;
    const sample = (s: number, k = 0) =>
      noise(x / s, y / s, key + k * 92821) - 0.5;
    const edge = 1 - Math.max(Math.abs(u), Math.abs(v));
    const islands = sample(22) * 0.69 + sample(10) * 0.34;
    const coast = sample(5) * 0.11 + sample(2) * 0.054 + sample(1) * 0.025;
    const plate =
      shape === 0
        ? 0.37 - 0.5 * (u * u + v * v) + islands * 0.4
        : shape === 1
          ? 0.06 + sample(w * 0.24) * 0.88 + islands * 0.52
          : islands - 0.07;
    let z =
      plate + coast + (50 - cfg.sea) * 0.004 - Math.max(0, 0.15 - edge) * 5;
    const ridge =
      1 -
      Math.abs(sample(44, 4) + sample(17, 5) * 0.32 + sample(6, 4) * 0.13) * 2;
    const rock =
      Math.pow(Math.max(ridge, 0), 4) *
      (0.55 + sample(27, 8)) *
      (0.5 + cfg.mountains * 0.014);
    height[i] = Math.min(z, 0.95) + clamp(z * 7) * rock;
    heat[i] = clamp(
      0.85 -
        0.76 * Math.abs(v) +
        sample(28, 9) * 0.26 -
        Math.max(height[i], 0) * 0.39 +
        (cfg.temp - 50) * 0.013,
    );
    moist[i] = clamp(
      0.53 +
        sample(37, 13) * 0.75 +
        sample(11, 14) * 0.36 +
        (cfg.wet - 50) * 0.009,
    );
  }
  // Priority flood from the sea. Reverse visit order accumulates the watershed.
  const dirs = directions(w),
    seen = new Uint8Array(n),
    heap: number[] = [],
    order: number[] = [];
  const level = height.slice(),
    flow = moist.slice();
  function push(i: number) {
    let j = heap.length;
    while (j) {
      const p = (j - 1) >> 1;
      if (level[heap[p]] <= level[i]) break;
      heap[j] = heap[p];
      j = p;
    }
    heap[j] = i;
    seen[i] = 1;
  }
  for (let i = 0; i < n; i++)
    if (height[i] <= 0) {
      seen[i] = 1;
      if (dirs.some((d) => height[i + d] > 0)) push(i);
    }
  while (heap.length) {
    const i = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      let j = 0;
      while (j * 2 + 1 < heap.length) {
        let c = j * 2 + 1;
        if (level[heap[c + 1]] < level[heap[c]]) c++;
        if (level[heap[c]] >= level[last]) break;
        heap[j] = heap[c];
        j = c;
      }
      heap[j] = last;
    }
    for (const d of dirs) {
      const a = i + d;
      if (seen[a] || a < 0 || a >= n) continue;
      if (height[i] <= 0) shore[a] = 1;
      level[a] = Math.max(height[a], level[i] + 0.0001);
      down[a] = i;
      order.push(a);
      push(a);
    }
  }
  for (let j = order.length - 1; j >= 0; j--) {
    const i = order[j],
      p = down[i];
    flow[i] += 0.15;
    flow[p] += flow[i];
    if (level[i] - height[i] > 0.085) height[i] = -0.035;
    if (cfg.rivers && flow[i] > 1500 / (cfg.rivers + 1))
      river[i] = Math.min(27, 2 + Math.sqrt(flow[i]) * 0.82);
  }
  for (let i = 0; i < n; i++) {
    const z = height[i],
      t = heat[i],
      m = moist[i],
      x = i % w,
      y = Math.floor(i / w);
    if (z <= 0) continue;
    if (dirs.some((d) => height[i + d] <= 0)) shore[i] = 1;
    const magic =
      noise(x / 18, y / 18, key + 1987) + noise(x / 6, y / 6, key + 12) * 0.15;
    const grove = noise(x / 9, y / 9, key + 945);
    biome[i] =
      z > 0.61 - (cfg.mountains - 50) * 0.003
        ? 13
        : cfg.magic && magic > 1.085 - cfg.magic * 0.003
          ? 15 +
            Math.floor(
              rand(key + Math.round(x / 18) + Math.round(y / 18) * 7919) * 11,
            )
          : t < 0.105
            ? 12
            : t < 0.19
              ? 11
              : m < 0.29 && t > 0.49
                ? 9
                : m < 0.36
                  ? t > 0.61
                    ? 7
                    : 6
                  : z > 0.49
                    ? 14
                    : m > 0.77 && z < 0.16
                      ? 10
                      : t > 0.65 && m > 0.66
                        ? 8
                        : grove + m * 0.52 + cfg.forest * 0.004 < 0.93
                          ? 1
                          : t < 0.32
                            ? 3
                            : grove > 0.82
                              ? 4
                              : m > 0.61
                                ? 5
                                : 2;
  }
  return world;
}
