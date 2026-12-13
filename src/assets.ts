import cities from "./art/b99.webp";
import nature from "./art/e64.webp";
import places from "./art/ec2.webp";
import life from "./art/616.webp";
import { rand } from "./model";
export const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
export const sprites: HTMLCanvasElement[] = [];
export async function load() {
  await Promise.all(
    [cities, nature, places, life].map(async (file, s) => {
      const img = new Image();
      img.src = file;
      await img.decode();
      for (let i = 0; i < 16; i++) {
        const c = canvas(288, 288),
          ctx = c.getContext("2d")!;
        const row = i >> 2,
          col = i % 4;
        const bounds =
          s === 0 && row === 3
            ? [0, 132, 245, 385, 512]
            : [0, 128, 256, 384, 512];
        const ys = s === 0 ? [0, 124, 249, 374, 512] : [0, 126, 252, 381, 512];
        const f = img.width / 512;
        ctx.drawImage(
          img,
          bounds[col] * f,
          ys[row] * f,
          (bounds[col + 1] - bounds[col]) * f,
          (ys[row + 1] - ys[row]) * f,
          0,
          0,
          288,
          288,
        );
        // Keep the main connected silhouette and remove stray pixels from adjacent cells.
        const pixels = ctx.getImageData(0, 0, 288, 288),
          data = pixels.data;
        const seen = new Uint8Array(288 ** 2);
        let largest: number[] = [];
        for (let j = 0; j < seen.length; j++) {
          if (seen[j] || data[j * 4 + 3] < 80) continue;
          let group = [j];
          seen[j] = 1;
          for (let a = 0; a < group.length; a++)
            for (const d of [1, -1, 288, -288, 289, -289, 287, -287]) {
              const p = group[a] + d;
              if (!seen[p] && data[p * 4 + 3] >= 80) {
                seen[p] = 1;
                group.push(p);
              }
            }
          if (group.length > largest.length) largest = group;
        }
        seen.fill(0);
        for (const j of largest) seen[j] = 1;
        for (let j = 0; j < seen.length; j++) if (!seen[j]) data[j * 4 + 3] = 0;
        ctx.putImageData(pixels, 0, 0);
        sprites[s * 16 + i] = c;
      }
    }),
  );
}
export function texture() {
  const c = canvas(512, 512),
    g = c.getContext("2d")!;
  for (let i = 0; i < 26000; i++) {
    const x = rand(i) * 512,
      y = rand(i + 30500) * 512;
    g.fillStyle = i % 3 ? "#1e163b22" : "#fff6ab28";
    g.fillRect(x | 0, y | 0, 1 + Math.floor(rand(i + 60000) * 5), 1 + (i % 2));
    if (i % 6 === 0) g.fillRect(x | 0, (y | 0) + 2, 2, 1);
  }
  return c;
}
