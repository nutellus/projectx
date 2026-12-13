import { canvas, sprites, texture } from "./assets";
import { coords, rand, colors, type Site, type World } from "./model";
import { Camera } from "./camera";
import { terrain } from "./terrain";
type G = CanvasRenderingContext2D;
export type Item = {
  x: number;
  y: number;
  a: number;
  size: number;
  site?: Site;
  flip?: boolean;
};
export function line(g: G, points: number[][], color: string, width: number) {
  g.beginPath();
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const [x, y] of points) g.lineTo(x, y);
  g.stroke();
}
export function sprite(
  g: G,
  a: number,
  x: number,
  y: number,
  size: number,
  flip = false,
) {
  if (flip) {
    g.save();
    g.translate(x, 0);
    g.scale(-1, 1);
    x = 0;
  }
  g.drawImage(
    sprites[a],
    Math.round(x - size / 2),
    Math.round(y - size),
    Math.round(size),
    Math.round(size),
  );
  if (flip) g.restore();
}
const trees = [
  0, 20, 20, 21, 22, 23, 27, 26, 26, 26, 22, 21, 21, 21, 21, 24, 25, 28, 29, 25,
  19, 29, 17, 23, 25, 43,
];
const density = [
  0, 0.14, 0.82, 0.96, 0.6, 0.87, 0.055, 0.12, 0.98, 0.018, 0.29, 0.12, 0.07, 0,
  0.25, 0.82, 0.75, 0.6, 0.5, 0.21, 0.03, 0.35, 0.33, 0.62, 0.48, 0.12,
];
export const siteSize = (s: Site) =>
  s.art < 6
    ? 255
    : s.art === 6
      ? 105
      : s.art === 8
        ? 44
        : s.art === 9
          ? 58
          : s.art === 10
            ? 69
            : s.art === 11
              ? 88
              : s.art === 15
                ? 153
                : 100;
export class Scene {
  base = canvas(1, 1);
  atlas = canvas(1, 1);
  mini = canvas(1, 1);
  tex = texture();
  items: Item[] = [];
  water: number[] = [];
  flowers: number[] = [];
  streams: number[] = [];
  mode = 0;
  stamp = "";
  detail = true;
  constructor(
    public world: World,
    img: ImageData,
  ) {
    this.put(img);
    this.mini = this.atlas;
  }
  put(img: ImageData) {
    this.atlas = canvas(img.width, img.height);
    this.atlas.getContext("2d")!.putImageData(img, 0, 0);
    this.stamp = "";
  }
  layer(mode: number) {
    this.mode = mode;
    if (!mode) {
      this.atlas = this.mini;
      this.stamp = "";
    } else this.put(terrain(this.world, mode, 4));
  }
  origin = { x: 0, y: 0, z: 1 };
  render(c: Camera, g: G, hour: number, season: number) {
    const W = g.canvas.width,
      H = g.canvas.height;
    const id = [
      W,
      H,
      c.z < 0.29 || c.z <= c.min * 1.04,
      this.detail,
      Math.floor(hour),
      Math.floor(season * 8),
    ].join();
    const cache = this.base;
    const ratio = c.z / this.origin.z;
    const offsetX = (c.x - this.origin.x) * c.z,
      offsetY = (c.y - this.origin.y) * c.z;
    const outside =
      cache.width * ratio < W + 2 * Math.abs(offsetX) ||
      cache.height * ratio < H + 2 * Math.abs(offsetY);
    const settled = c.z === c.tz;
    if (
      this.stamp !== id ||
      outside ||
      ratio > 1.8 ||
      (settled && Math.abs(ratio - 1) > 0.02)
    ) {
      this.stamp = id;
      this.origin = { x: c.x, y: c.y, z: c.z };
      const margin = c.z === c.min ? 0 : c.z < 0.51 ? 240 : 512;
      const width = W + 2 * margin,
        height = H + margin;
      if (cache.width !== width || cache.height !== height) {
        cache.width = width;
        cache.height = height;
      }
      const bg = cache.getContext("2d", { alpha: false })!;
      bg.fillStyle = "#061d2a";
      bg.fillRect(0, 0, width, height);
      bg.save();
      bg.translate(width / 2, height / 2);
      bg.scale(c.z, c.z);
      bg.translate(-c.x, -c.y);
      this.paint(bg, c, width, height, hour, season);
      bg.restore();
    }
    const scale = this.origin.z / c.z;
    g.drawImage(
      cache,
      Math.round(
        (cache.width - W * scale) / 2 + (c.x - this.origin.x) * this.origin.z,
      ),
      Math.round(
        (cache.height - H * scale) / 2 + (c.y - this.origin.y) * this.origin.z,
      ),
      W * scale,
      H * scale,
      0,
      0,
      W,
      H,
    );
  }
  paint(g: G, c: Camera, W: number, H: number, hour: number, season: number) {
    const { world: t, mode } = this,
      { w, h, sites, river, down, road, biome, height, shore, key, cfg } = t;
    const q = c.z,
      far = q < 0.29 || q <= c.min * 1.04 || mode !== 0;
    const dx = W / 2 / q + 330,
      dy = H / 2 / q + 330;
    const visible = (x: number, y: number) =>
      Math.abs(c.x - x) < dx && Math.abs(c.y - y) < dy;
    const items: Item[] = (this.items = []),
      water: number[] = (this.water = []),
      flowers: number[] = (this.flowers = []),
      streams: number[] = (this.streams = []);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.atlas, 0, 0, w * 32, h * 24);
    if (!far) {
      g.fillStyle = g.createPattern(this.tex, "repeat")!;
      g.fillRect(0, 0, w * 32, h * 24);
    }
    const clear = new Set<number>();
    const add = (
      a: number,
      x: number,
      y: number,
      size: number,
      flip = false,
      site?: Site,
    ) => items.push({ x, y, a, size, flip, site });
    for (const s of sites) {
      const { x, y } = coords(s.i, w);
      if (!visible(x, y)) continue;
      const size = siteSize(s);
      for (let j = -Math.ceil(size / 37); j <= Math.floor(size / 88); j++)
        for (let l = -Math.ceil(size / 60); l <= Math.ceil(size / 60); l++)
          clear.add(s.i + j * w + l);
      if (far) {
        if (s.art < 6 || (!mode && s.pop > 3000))
          add(s.art, x, y, (s.art < 6 ? 36 : 14) / q, false, s);
        continue;
      }
      add(
        s.art === 10 ? 56 : s.art === 6 && s.i % 2 ? 59 : s.art,
        x,
        y + size * 0.14,
        size,
        false,
        s,
      );
      if (s.kind === "Порт") {
        const d = [w, w + 1, w - 1, 1, -1, -w].find(
          (d) => height[s.i + d] <= 0,
        );
        if (d) {
          const loc = coords(s.i + d, w);
          add(48, loc.x, loc.y + 34, 75);
        }
      }
      if (!s.pop) continue;
      for (let n = 0; n < (s.art < 6 ? 17 : s.art === 6 ? 8 : 4); n++) {
        const p =
          s.i +
          Math.floor(rand(n + s.i) * 10 - 5) +
          Math.floor(rand(s.i - n) * 8 - 4) * w;
        if (height[p] <= 0 || road[p] || river[p] || clear.has(p)) continue;
        const pos = coords(p, w);
        if (s.art < 6 || s.art === 6 || n === 0) {
          add(
            s.art === 5 ? 5 : s.art === 4 ? 4 : [8, 9, 57, 58][n % 4],
            pos.x,
            pos.y,
            29 + rand(p) * 19,
            n % 2 === 1,
          );
        } else {
          g.save();
          g.translate(pos.x, pos.y);
          g.transform(0.92, 0.23, -0.64, 0.52, 0, 0);
          g.fillStyle = "#754320";
          g.fillRect(-28, -20, 56, 40);
          for (let j = -27; j < 28; j += 4) {
            g.fillStyle = n % 2 ? "#eea631" : "#b99a35";
            g.fillRect(j, -20, 3, 38);
            g.fillStyle = "#ffe272";
            g.fillRect(j, -20, 1, 38);
          }
          g.restore();
        }
        clear.add(p);
      }
    }
    for (
      let y = Math.max(0, Math.floor((c.y - dy) / 24));
      y < Math.min(h, (c.y + dy) / 24);
      y++
    )
      for (
        let x = Math.max(0, Math.floor((c.x - dx) / 32));
        x < Math.min(w, (c.x + dx) / 32);
        x++
      ) {
        const i = x + y * w,
          b = biome[i],
          r = rand(key + i),
          u = rand(i * 7 + key),
          v = rand(i * 13 + key),
          X = x * 32 + 4 + u * 24,
          Y = y * 24 + 4 + v * 16;
        if (!b) {
          if (!far && r < 0.48) water.push(i);
          if (!far && t.heat[i] < 0.08 && r < 0.026) add(55, X, Y, 42 + u * 50);
          if (!far && r < 0.005 && height[i] > -0.08) add(60, X, Y, 51);
          if (!far && height[i] > -0.035 && r < 0.084)
            add(30, X, Y, 15 + 25 * v, u < 0.5);
          continue;
        }
        if (river[i] && down[i] >= 0) {
          streams.push(i);
          continue;
        }
        if (far || road[i] || clear.has(i)) continue;
        if (season > 2.42 && season < 3.96 && t.heat[i] < 0.58) {
          const snow = Math.sin((season - 2.42) * 2.04);
          g.fillStyle = "rgba(235,245,250," + snow * (0.2 + 0.65 * r) + ")";
          g.beginPath();
          g.ellipse(X, Y, 23, 17, 0, 0, Math.PI * 2);
          g.fill();
        }
        if (b === 13) {
          if (r < 0.17)
            add(
              height[i] > 0.75 || t.heat[i] < 0.17 ? 16 : u < 0.5 ? 17 : 45,
              X,
              Y,
              95 + 110 * v,
              u < 0.4,
            );
          else if (u < 0.16) add(v > 0.6 ? 21 : 30, X, Y, 35 + v * 34);
          continue;
        }
        if (shore[i] && r < 0.25) {
          add(v < 0.7 ? 30 : 18, X, Y, 26 + u * 53, u < 0.35);
          continue;
        }
        if (r < (density[b] * cfg.forest) / 70) {
          let a = trees[b];
          if (b === 5) a = u < 0.3 ? 21 : 23;
          if (a === 20 && v < 0.35) a = 23;
          if (a === 21 && u < 0.48) a = u < 0.21 ? 46 : 52;
          if (b === 19 || b === 22) a = 54;
          if (a === 20 && v > 0.88) a = 53;
          if (a === 20 && r < 0.09) a = 47;
          if (
            (a === 20 || a === 23) &&
            season > 1 &&
            season < 3 &&
            r < Math.sin((season - 1) * Math.PI * 0.5) * 0.8
          )
            a = 27;
          if (season > 2.6 && season < 3.6 && a === 20) a = 25;
          add(
            a,
            X,
            Y,
            (b === 23 || a === 19 || a === 43 ? 92 : a === 21 ? 51 : 31) +
              v * 33,
            u < 0.46,
          );
        } else if (u < 0.045) add(30, X, Y, 10 + v * 19);
        else if (this.detail) {
          flowers.push(i);
          if (u > 0.978 && b === 1) add(50, X, Y, 29 + v * 9);
          if (u > 0.98 && b === 2) add(51, X, Y, 35);
        }
      }
    if (!far) {
      for (const i of flowers) {
        const { x, y } = coords(i, w);
        for (let j = 0; j < (q > 1.3 ? 15 : 6); j++) {
          const X = Math.floor(x + rand(i + j * 421) * 32 - 16),
            Y = Math.floor(y + rand(i - j * 47) * 24 - 12);
          g.fillStyle = "#36411377";
          g.fillRect(X, Y, 4, 2);
          g.fillStyle = j % 4 ? "#dce75799" : i % 3 ? "#ffe784" : "#fff4dd";
          g.fillRect(X + 1, Y - 2, 2, 3);
        }
      }
      for (const route of t.routes) {
        if (route.boat) continue;
        const points = route.path.map((i) => {
          const { x, y } = coords(i, w);
          return [x + rand(i) * 10 - 5, y + rand(-i) * 8 - 4];
        });
        if (points.some(([x, y]) => visible(x, y))) {
          g.beginPath();
          g.moveTo(points[0][0], points[0][1]);
          points.slice(1).forEach(([x, y], j) => {
            const [a, b] = points[j + 2] || [x, y];
            g.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2);
          });
          g.lineCap = "round";
          for (const [color, width] of [
            ["#68432280", 11],
            ["#dbb26b", 8],
            ["#f5d399", 5],
          ] as const) {
            g.strokeStyle = color;
            g.lineWidth = width;
            g.stroke();
          }
        }
      }
    }
    if (!mode || mode === 1) {
      const bend = (i: number) => {
        const a = coords(i, w);
        if (!road[i]) {
          a.x += rand(i + 16) * 17 - 8;
          a.y += rand(i + 38) * 15 - 7;
        }
        return a;
      };
      for (const [col, extra] of [
        ["#70533d8c", 9],
        ["#d8c18e", 5],
        ["#9ce0d4", 2],
        ["#00829a", 0],
        ["#005f80", -4],
      ] as const) {
        for (const i of streams) {
          const a = bend(i),
            b = bend(down[i]),
            d = down[down[i]];
          if (d < 0) continue;
          const e = bend(d);
          g.lineCap = "round";
          g.strokeStyle = col;
          g.lineWidth = river[i] + extra;
          g.beginPath();
          g.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
          g.quadraticCurveTo(b.x, b.y, (b.x + e.x) / 2, (b.y + e.y) / 2);
          g.stroke();
          if (!far && extra === 9) {
            sprite(g, 30, b.x + river[i] * 0.52, b.y + 8, 15 + rand(i) * 16);
            if (rand(i) < 0.56)
              sprite(
                g,
                30,
                b.x - river[i] * 0.6,
                b.y + 6,
                13 + rand(-i) * 14,
                true,
              );
          }
        }
      }
      if (!far)
        for (const i of streams) {
          const { x, y } = coords(i, w);
          if (height[down[i]] <= 0) {
            const b = coords(down[i], w);
            const grad = g.createRadialGradient(x, y, 0, x, y, river[i] + 14);
            grad.addColorStop(0, "#006d86");
            grad.addColorStop(1, "#08c4b500");
            g.fillStyle = grad;
            g.fillRect(x - 42, y - 42, 84, 84);
            sprite(
              g,
              30,
              (x + b.x) / 2 - river[i] * 0.63,
              (y + b.y) / 2 + 7,
              17,
            );
          }
          if (road[i] && !road[down[i]]) {
            g.save();
            g.translate(x, y);
            if (road[i + w] || road[i - w]) g.rotate(Math.PI / 2);
            const l = river[i] + 20;
            g.fillStyle = "#532f22";
            g.fillRect(-l / 2, -7, l, 14);
            for (let j = -l / 2; j < l / 2; j += 4) {
              g.fillStyle = "#c08754";
              g.fillRect(j, -6, 3, 12);
              g.fillStyle = "#ffe6a2";
              g.fillRect(j, -7, 4, 2);
            }
            g.restore();
          } else if (height[i] - height[down[i]] > 0.095 && river[i] > 7)
            add(31, x, y + 9, 60);
        }
    }
    if (!far) {
      g.fillStyle = g.createPattern(this.tex, "repeat")!;
      g.globalAlpha = 0.6;
      g.fillRect(0, 0, w * 32, h * 24);
      g.globalAlpha = 1;
    }
    items.sort((a, b) => a.y - b.y);
    g.imageSmoothingEnabled = false;
    const shadow = Math.cos((hour / 24) * Math.PI * 2 + Math.PI * 0.5);
    for (const { x, y, size, a, flip, site } of items) {
      if (!far) {
        g.save();
        g.translate(x, y - size * 0.04);
        g.transform(1, 0, shadow * 0.96, 1, 0, 0);
        g.fillStyle = "#16202a66";
        g.beginPath();
        g.ellipse(
          0,
          -size * 0.09,
          size * 0.42,
          size * (0.13 + 0.14 * Math.abs(shadow)),
          0,
          0,
          Math.PI * 2,
        );
        g.fill();
        g.restore();
      }
      sprite(g, a, x, y, size, flip);
      if (far && site && a < 6) {
        const n = t.realms[site.nation];
        g.font = "bold " + 15 / q + "px Alegreya,serif";
        g.textAlign = "center";
        g.fillStyle = "#ffedbd";
        g.strokeStyle = "#132230";
        g.lineWidth = 4 / q;
        g.strokeText(n.name, x, y + 12 / q);
        g.fillText(n.name, x, y + 12 / q);
        g.fillStyle = "#" + colors[site.nation];
        g.fillRect(x - 9 / q, y + 16 / q, 18 / q, 2 / q);
      }
    }
  }
}
