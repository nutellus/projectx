import WorldWorker from "./worker?worker&inline";
import "./style.css";
import {
  defaults,
  index,
  peoples,
  coords,
  biomes,
  clamp,
  type World,
  type Settings,
  type Site,
} from "./model";
import { load } from "./assets";
import { Camera } from "./camera";
import { Scene } from "./render";
import { clock, interfaceFor } from "./ui";
import { state } from "./state";
import { animate } from "./animation";
const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
const map = $("#map") as HTMLCanvasElement,
  g = map.getContext("2d", { alpha: false })!;
const mini = $("#mini") as HTMLCanvasElement,
  m = mini.getContext("2d")!;
const assets = load(),
  worker = new WorldWorker();
worker.onerror = () => {
  $("#loading").textContent =
    "Не удалось запустить генератор. Обновите страницу.";
};
let scene: Scene,
  c: Camera,
  world: World,
  start = 0,
  ms = 0,
  openSite: (s: Site) => void;
function generate(cfg: Settings) {
  $("aside").hidden = true;
  $("#loading").hidden = false;
  start = performance.now();
  worker.postMessage(cfg);
}
worker.onmessage = async (e) => {
  $("#loading").hidden = !!e.data.error;
  if (e.data.error) return alert(e.data.error);
  await assets;
  $("#loading").hidden = true;
  world = e.data.world;
  scene = new Scene(world, e.data.map);
  c = new Camera(world.w * 32, world.h * 24);
  const { x, y } = coords(world.realms[0].capital.i, world.w);
  c.focus(x - 135, y + 42, clamp(innerWidth / 1580, 0.65, 1.35), true);
  $("strong").textContent = world.cfg.name;
  document.title = world.cfg.name + " · Атлас миров";
  openSite = interfaceFor(scene, c, generate, map);
  ms = Math.round(performance.now() - start);
};
generate(defaults);
let frames = 0,
  fps = 0,
  last = 0,
  prev = 0,
  time = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = clamp((now - prev) / 1000, 0, 0.1);
  prev = now;
  if (!scene || !$("#loading").hidden) return;
  if (map.width !== innerWidth || map.height !== innerHeight) {
    map.width = innerWidth;
    map.height = innerHeight;
  }
  clock();
  c.tick(dt);
  if (state.animate) time += dt;
  if (!state.paused) {
    state.hour = (state.hour + (dt * state.speed) / 32) % 24;
    state.season = (state.season + (dt * state.speed) / 3000) % 4;
  }
  scene.render(c, g, state.hour, state.season);
  g.save();
  g.translate(innerWidth / 2, innerHeight / 2);
  g.scale(c.z, c.z);
  g.translate(-c.x, -c.y);
  animate(g, scene, c, time);
  g.restore();
  if (!mini.hidden) {
    m.drawImage(scene.mini, 0, 0, 216, 156);
    const a = 216 / c.w,
      b = 156 / c.h;
    m.strokeStyle = "#fff4ae";
    m.lineWidth = 2;
    m.strokeRect(
      (c.x - innerWidth / 2 / c.z) * a,
      (c.y - innerHeight / 2 / c.z) * b,
      (innerWidth / c.z) * a,
      (innerHeight / c.z) * b,
    );
  }
  frames++;
  if (now - last >= 1000) {
    fps = Math.round((frames * 1000) / (now - last));
    frames = 0;
    last = now;
    $("output").hidden = !state.debug;
    $("output").textContent =
      fps +
      " кадр/с · " +
      scene.items.length +
      " объектов · " +
      ms +
      " мс генерация";
  }
}
requestAnimationFrame(frame);
mini.onclick = (e) =>
  c.focus(
    (e.offsetX / mini.clientWidth) * c.w,
    (e.offsetY / mini.clientHeight) * c.h,
    c.z,
  );
let drag: number[] | undefined;
function hit(e: PointerEvent) {
  const p = c.point(e.clientX, e.clientY);
  return scene.items.findLast(
    (o) =>
      o.site &&
      Math.abs(o.x - p.x) < o.size * 0.47 &&
      p.y > o.y - o.size &&
      p.y < o.y + 4,
  )?.site;
}
map.onpointerdown = (e) => {
  if (c) {
    map.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, c.x, c.y];
    $("#tip").hidden = true;
  }
};
map.onpointermove = (e) => {
  if (!c) return;
  if (drag) {
    c.focus(
      drag[2] - (e.clientX - drag[0]) / c.z,
      drag[3] - (e.clientY - drag[1]) / c.z,
      c.z,
      true,
    );
    return;
  }
  const s = hit(e),
    tip = $("#tip"),
    p = c.point(e.clientX, e.clientY);
  map.style.cursor = s ? "pointer" : "grab";
  tip.hidden = !s && !scene.mode;
  const i = index(p.x, p.y, world.w);
  const biome = world.biome[i];
  if (p.x < 0 || p.y < 0 || p.x >= c.w || p.y >= c.h) tip.hidden = true;
  const realm = world.realms[world.owner[i]];
  tip.textContent = s
    ? s.kind + " · " + s.name
    : !biome
      ? "Вода"
      : [
          biomes[biome],
          realm.name,
          biomes[biome],
          peoples[realm.race],
          Math.round(world.height[i] * 3300) + " м",
          Math.round(world.heat[i] * 55 - 17) + " °C",
          Math.round(world.moist[i] * 100) + " %",
        ][scene.mode];
  tip.style.left = Math.min(e.clientX + 18, innerWidth - 210) + "px";
  tip.style.top = Math.min(e.clientY + 18, innerHeight - 50) + "px";
};
map.onpointerleave = () => ($("#tip").hidden = true);
map.onpointercancel = () => (drag = undefined);
map.onpointerup = (e) => {
  if (drag && Math.hypot(drag[0] - e.clientX, drag[1] - e.clientY) < 5) {
    const s = hit(e);
    if (s) openSite(s);
    else $("aside").hidden = true;
  }
  drag = undefined;
};
map.onwheel = (e) => {
  e.preventDefault();
  c?.zoom(Math.exp(-e.deltaY * 0.0017), e.clientX, e.clientY);
};
window.onkeydown = (e) => {
  if (e.key === "Escape") {
    $("aside").hidden = true;
    $("main").hidden = false;
    $("#show").hidden = true;
  }
  if (/INPUT|SELECT/.test((e.target as HTMLElement).tagName) || !c) return;
  c.keys.add(e.code);
  if (e.code === "Home") c.focus(0, 0, c.min);
  if (e.code === "KeyH") {
    $("main").hidden = !$("main").hidden;
    $("#show").hidden = !$("main").hidden;
  }
};
window.onkeyup = (e) => c?.keys.delete(e.code);
window.onblur = () => c?.keys.clear();
