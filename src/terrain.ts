import { clamp, colors, noise, palette, rand, type World } from "./model.ts";
export const rgb = (s: string) =>
  [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
const ground =
  "064668 a6b744 7b9f38 58733e 9eb74b 779630 c7ae50 d1a43b 53913b ebbe73 628653 9b9973 cddce0 79745e 92ae46 866493 9bb8a4 af8653 659789 655459 594445 407865 867959 51792b c7e7fc 68a278"
    .split(" ")
    .map(rgb);
const water = "032442 034364 006683 0495a0 39c6bc 85e1cc f9ffff"
  .split(" ")
  .map(rgb);
const gradient = "324694 80dce5 8ac16b fbd262 c14a3b".split(" ").map(rgb);
const ramps = [palette.map(rgb), colors.map(rgb)];
export function terrain(world: World, mode: number, scale: number) {
  const { w, h, key, height: z, biome, owner, heat, moist, realms } = world;
  const width = w * scale,
    img = new ImageData(width, h * scale),
    out = img.data;
  const col = Array.from(biome, (b, i) => {
    if (!b) return water[2];
    if (mode === 1 || mode === 3)
      return ramps[1][mode === 1 ? owner[i] : realms[owner[i]].race];
    if (mode === 2) return ramps[0][b];
    if (mode >= 4) {
      const v = clamp([z[i], heat[i], moist[i]][mode - 4]) * 0.999 * 4,
        f = v % 1,
        j = Math.floor(v);
      return gradient[mode === 6 ? 4 - j : j].map(
        (c, k) => c * (1 - f) + gradient[mode === 6 ? 3 - j : j + 1][k] * f,
      );
    }
    return ground[b];
  });
  for (let y = 0, p = 0; y < img.height; y++)
    for (let x = 0; x < width; x++, p += 4) {
      const a = rand(p + key) - 0.5,
        b = rand(p + 12345) - 0.5;
      const X = clamp(
        x / scale - 0.5 + a * 0.21 + noise(x / 4, y / 4, key) * 0.32 - 0.16,
        0,
        w - 1.001,
      );
      const Y = clamp(
        y / scale -
          0.5 +
          b * 0.21 +
          noise(x / 6, y / 5, key + 3) * 0.33 -
          0.165,
        0,
        h - 1.001,
      );
      const i = Math.floor(Y) * w + Math.floor(X),
        j = i + w,
        u = X % 1,
        v = Y % 1;
      const A = (1 - u) * (1 - v),
        B = u * (1 - v),
        C = (1 - u) * v,
        D = u * v;
      const t = z[i] * A + z[i + 1] * B + z[j] * C + z[j + 1] * D;
      let shade = 1 + a * 0.092 + b * 0.05;
      if (t <= 0) {
        const depth = clamp(4.85 + t * 18 + a * 0.42, 0, 5.99),
          g = Math.floor(depth),
          f = depth - g;
        if (t > -0.016 + a * 0.018) shade += 0.54;
        for (let k = 0; k < 3; k++)
          out[p + k] = shade * (water[g][k] * (1 - f) + water[g + 1][k] * f);
      } else {
        const relief =
          (z[i + 1] - z[i]) * (1 - v) +
          (z[j + 1] - z[j]) * v +
          (z[i] - z[j]) * 0.55;
        shade +=
          clamp(relief * 1.95, -0.31, 0.27) +
          noise(x / 14, y / 11, key) * 0.14 -
          0.07;
        const sand = mode ? 0 : clamp((0.033 - t + a * 0.014) * 60);
        for (let k = 0; k < 3; k++) {
          const land =
            col[i][k] * A +
            col[i + 1][k] * B +
            col[j][k] * C +
            col[j + 1][k] * D;
          out[p + k] = shade * (land * (1 - sand) + [244, 206, 142][k] * sand);
        }
      }
      out[p + 3] = 255;
    }
  return img;
}
