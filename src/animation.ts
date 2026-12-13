import { coords, rand } from "./model";
import { sprite, line, type Scene } from "./render";
import { lighting } from "./weather";
import { audio } from "./sound";
import type { Camera } from "./camera";
type G = CanvasRenderingContext2D;
const sin = Math.sin;
function glow(g: G, x: number, y: number, r: number, color: string) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, color.slice(0, 7) + "00");
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function person(g: G, x: number, y: number, t: number) {
  g.fillStyle = "#32233b";
  g.fillRect(x - 2, y - 6, 5, 6);
  g.fillRect(x + (sin(t * 12) > 0 ? 2 : -2), y, 2, 2);
  g.fillStyle = "#be4931";
  g.fillRect(x - 2, y - 7, 4, 4);
  g.fillStyle = "#ffdc96";
  g.fillRect(x - 2, y - 10, 4, 3);
}
function dragon(g: G, x: number, y: number, t: number) {
  g.save();
  g.translate(x, y);
  const flap = sin(t * 3);
  function wing(scale: number) {
    g.save();
    g.scale(1, scale);
    g.fillStyle = "#d96123";
    g.strokeStyle = "#531d16";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-2, 1);
    g.lineTo(14, -31);
    g.quadraticCurveTo(35, -40, 63, -29);
    g.quadraticCurveTo(43, -28, 43, -17);
    g.quadraticCurveTo(25, -21, 23, -7);
    g.quadraticCurveTo(15, -13, 8, 2);
    g.closePath();
    g.fill();
    g.stroke();
    line(
      g,
      [
        [1, -1],
        [15, -30],
        [33, -32],
        [50, -30],
      ],
      "#ffba45",
      2,
    );
    line(
      g,
      [
        [23, -7],
        [15, -30],
        [43, -17],
      ],
      "#792e1a",
      1.6,
    );
    g.restore();
  }
  wing(-0.44 + 0.32 * flap);
  const body = [
    [-40, -6],
    [-33, -10],
    [-24, -8],
    [-17, -2],
    [-7, 1],
    [6, 0],
    [22, 4],
    [32, 10],
    [43, 11 + 4 * sin(t)],
    [54, 7 + 6 * sin(t)],
  ];
  line(g, body, "#351523", 5);
  line(g, body, "#da561b", 2.6);
  line(g, body.slice(2, 6), "#792416", 8);
  line(g, body.slice(2, 6), "#ec8a29", 4);
  for (const j of [-7, 6])
    line(
      g,
      [
        [j, 2],
        [j + 3, 10],
        [j, 15],
        [j + 4, 16],
      ],
      "#591a16",
      3,
    );
  line(
    g,
    [
      [-36, -10],
      [-26, -17],
      [-31, -8],
      [-20, -12],
    ],
    "#572216",
    2,
  );
  g.fillStyle = "#fff099";
  g.fillRect(-36, -10, 3, 2);
  wing(0.65 + 0.53 * flap);
  g.restore();
}
export function animate(g: G, scene: Scene, c: Camera, t: number) {
  const w = scene.world;
  audio.tick(c, w);
  if (scene.mode || c.z < 0.29 || c.z <= c.min * 1.04) return;
  const near = (x: number, y: number) =>
    Math.abs(x - c.x) < innerWidth / 2 / c.z + 100 &&
    Math.abs(y - c.y) < innerHeight / 2 / c.z + 100;
  for (const i of scene.water) {
    const { x, y } = coords(i, w.w);
    if (!near(x, y)) continue;
    const v = sin(t * 1.7 + i);
    g.fillStyle = v > 0.7 ? "#d8ffffc9" : "#baffff55";
    g.fillRect(x + 6 * v, y + rand(i) * 12, 3 + v * 3, 1.4);
    if (w.height[i] > -0.024) {
      for (let j = 0; j < 4; j++)
        g.fillRect(x - 6 * v + j * 6, y + 3 * v + sin(j + t) * 3, 5, 1.8);
    }
    if (w.height[i] < -0.08 && i % 23 === 0) {
      g.fillStyle = "#0738579a";
      g.fillRect(x + 8 * sin(t + i), y + 3 * v, 8, 2);
      g.fillRect(x + 8 * sin(t + i) - 2, y + 3 * v + sin(t * 12), 2, 3);
    }
    if (w.height[i] < -0.3 && i % 137 === 0 && t % 110 > 99) {
      for (let j = 0; j < 4; j++) {
        g.fillStyle = "#0c2434";
        g.beginPath();
        g.ellipse(
          x + j * 11,
          y,
          6,
          6 + sin(t * 2 + j) * 4,
          0,
          Math.PI,
          2 * Math.PI,
        );
        g.fill();
      }
    }
  }
  for (const i of scene.streams) {
    const a = coords(i, w.w),
      b = coords(w.down[i], w.w),
      p = (t * 0.66 + rand(i)) % 1;
    g.fillStyle = "#b9ffffb8";
    g.fillRect(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p, 3, 1.3);
  }
  for (const route of w.routes) {
    const { path, boat } = route;
    if (path.length < 2) continue;
    const v =
      (t * (boat ? 0.39 : 0.54) + rand(path[0]) * path.length) %
      (path.length * 2 - 2);
    const pos = Math.min(v, path.length * 2 - 2 - v),
      i = Math.floor(pos),
      f = pos - i;
    const a = coords(path[i], w.w),
      b = coords(path[Math.min(path.length - 1, i + 1)], w.w);
    const x = a.x + (b.x - a.x) * f,
      y = a.y + (b.y - a.y) * f;
    if (!near(x, y)) continue;
    if (boat) {
      const flip = b.x > a.x !== v > path.length - 1;
      g.save();
      g.translate(x, y + sin(t * 2) * 2);
      g.rotate(sin(t) * 0.04);
      g.fillStyle = "#fff8";
      g.fillRect(-30, 0, 60, 2);
      sprite(g, 14, 0, 7, 78, flip);
      g.restore();
    } else if (path.length > 13 && path[0] % 3 === 1) {
      sprite(g, 49, x, y + 7 + sin(t * 9), 32, b.x < a.x);
    } else if (c.z > 1.05) person(g, x, y, t + i);
  }
  for (const { x, y, a, size, site } of scene.items) {
    if (!near(x, y)) continue;
    const phase = t + rand(Math.floor(x)) * 20;
    if (a === 20 || a === 23 || a === 24 || a === 27 || a === 53) {
      if (c.z > 1 && x % 3 === 0) {
        g.fillStyle = a === 24 ? "#ed98ea" : "#ffce67";
        g.fillRect(
          x + sin(phase) * 11,
          y - size + (size * (phase % 5)) / 5,
          3,
          2,
        );
      }
    }
    if (a === 0) {
      for (let j = 0; j < 3; j++) {
        const px = x - size * 0.17 + j * size * 0.14,
          py = y - size * (j === 1 ? 0.94 : 0.8);
        g.fillStyle = "#875022";
        g.fillRect(px, py, 1, 20);
        for (let k = 0; k < 15; k++) {
          g.fillStyle = k % 2 ? "#ffcd42" : "#e99520";
          g.fillRect(
            px + k,
            py + sin(t * 5 + k * 0.33 + j) * 1.6,
            1.3,
            6 - k * 0.28,
          );
        }
      }
    }
    if (a === 56) {
      g.save();
      g.translate(x, y - size * 0.64);
      g.rotate(t * 0.7 + x);
      for (let j = 0; j < 4; j++) {
        g.rotate(Math.PI / 2);
        g.fillStyle = "#653724";
        g.fillRect(-1, -33, 2, 34);
        g.fillStyle = "#ffecbf";
        g.fillRect(1, -32, 7, 23);
        for (let k = 0; k < 5; k++) {
          g.fillStyle = "#8c5534";
          g.fillRect(1, -32 + k * 5, 7, 1);
        }
      }
      g.restore();
    }
    if (a === 31) {
      g.fillStyle = "#ecffffb0";
      for (let i = 0; i < 8; i++)
        g.fillRect(
          x - 10 + i * 2.7,
          y - 31 + ((phase * 40 + i * 9) % 21),
          1,
          6,
        );
    }
    if (site?.pop) {
      if (c.z > 0.7) {
        for (let i = 0; i < 3; i++)
          person(
            g,
            x + sin(phase * 0.6 + i) * size * 0.38,
            y + sin(i + phase) * 4,
            t + i,
          );
        if (a === 6 || a === 8 || a === 9)
          for (let j = 0; j < 6; j++) {
            const v = (phase * 9 + j * 6) % 36;
            g.fillStyle = "rgba(236,230,221," + (0.48 - v / 80) + ")";
            g.fillRect(
              x + sin(v * 0.16 + t) * 4,
              y - size * 0.8 - v,
              4 + v * 0.16,
              4 + v * 0.15,
            );
          }
      }
    } else if (a === 29 || a === 38 || a === 24 || a === 19) {
      g.fillStyle = a === 19 ? "#ffa54d" : "#fff4de";
      for (let j = 0; j < 5; j++)
        g.fillRect(
          x + sin(j * 3 + phase) * size * 0.39,
          y - (size * ((phase + j * 3) % 10)) / 10,
          2,
          2,
        );
    }
  }
  const cap = coords(w.sites[0].i, w.w);
  const X = cap.x + 360 * Math.cos(0.09 * t),
    Y = cap.y - 280 + sin(t * 0.18) * 67;
  if (near(X, Y)) {
    g.fillStyle = "#13232266";
    g.beginPath();
    g.ellipse(X - 44, Y + 128, 44, 10, -0.1, 0, 7);
    g.fill();
    dragon(g, X, Y, t);
  }
  for (let i = 0; i < 6; i++) {
    const x = cap.x - 540 + ((t * 28 + i * 26) % 900),
      y = cap.y - 219 + sin(i + t * 0.6) * 26;
    line(
      g,
      [
        [x - 6, y + sin(t * 6 + i) * 4],
        [x, y + 1],
        [x + 6, y + sin(t * 6 + i) * 4],
      ],
      "#202937",
      1.6,
    );
  }
  const night = lighting(g, t);
  if (night > 0.3 && c.y < c.h * 0.21) {
    g.save();
    g.resetTransform();
    for (let x = 0; x < innerWidth; x += 5) {
      const y =
        120 + 50 * sin(t * 0.4 + x * 0.009) + 34 * sin(x * 0.02 - t * 0.21);
      const shade = g.createLinearGradient(x, y - 180, x, y);
      shade.addColorStop(0, "#705dc000");
      shade.addColorStop(1, "#44ffd94d");
      g.fillStyle = shade;
      g.fillRect(x, y - 180, 5, 180);
    }
    g.restore();
  }
  if (night > 0.08)
    for (const { x, y, size, site } of scene.items)
      if (site?.pop) {
        glow(g, x, y - size * 0.28, size * 0.65, "#ff912a59");
        for (let j = 0; j < size / 7; j++) {
          const X = x + size * (rand(site.i + j) - 0.5) * 0.67,
            Y = y - size * (0.13 + rand(j) * 0.34);
          g.fillStyle = "#ffde77";
          g.fillRect(X, Y, 2, 4);
          glow(g, X, Y, 8 + sin(t * 3 + j), "#ffb32699");
        }
      }
}
