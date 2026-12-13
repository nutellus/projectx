import {
  palette,
  defaults,
  modes,
  peoples,
  biomes,
  coords,
  presets,
  colors,
} from "./model";
import { fresh, save, restore, params } from "./state";
import { faith, governments } from "./history";
import { sprites } from "./assets";
import { audio } from "./sound";
import { compass, crest, icon } from "./icons";
import { state } from "./state";
import { type Scene } from "./render";
import { type Camera } from "./camera";
import { type Settings, type Site } from "./model";
export function interfaceFor(
  scene: Scene,
  c: Camera,
  generate: (cfg: Settings) => void,
  map: HTMLCanvasElement,
) {
  const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
  $("#crest").innerHTML = crest;
  $("#compass").innerHTML = compass;
  clock();
  const menu = {
    layers: "Слои карты",
    book: "Энциклопедия",
    search: "Поиск",
    mapToggle: "Мини-карта",
    save: "Архив",
    gear: "Настройки",
  };
  $("nav").innerHTML = Object.entries(menu)
    .map(
      ([id, title]) =>
        '<button id="' +
        id +
        '" aria-label="' +
        title +
        '">' +
        icon(id === "mapToggle" ? "map" : id) +
        "</button>",
    )
    .join("");
  $("#plus").onclick = () => c.zoom(1.4);
  $("#minus").onclick = () => c.zoom(1 / 1.4);
  $("#compass").onclick = () => c.focus(0, 0, c.min);
  const { world: t } = scene,
    aside = $("aside");
  function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    text = "",
    parent: HTMLElement = aside,
  ) {
    const e = document.createElement(tag);
    e.textContent = text;
    parent.append(e);
    return e;
  }
  function button(title: string, fn: () => void, parent = aside) {
    const b = el("button", title, parent);
    b.onclick = fn;
    return b;
  }
  function panel(title: string) {
    aside.hidden = false;
    aside.replaceChildren();
    el("h1", title);
    button("×", () => (aside.hidden = true)).className = "close";
    aside.scrollTop = 0;
  }
  function input(label: string, value: string) {
    el("label", label);
    const i = el("input");
    i.value = value;
    i.ariaLabel = label;
    return i;
  }
  function select(
    label: string,
    options: string[],
    index: number,
    onChange: (v: number) => void,
  ) {
    el("label", label);
    const s = el("select");
    s.ariaLabel = label;
    for (const opt of options) el("option", opt, s);
    s.selectedIndex = index;
    s.onchange = () => onChange(s.selectedIndex);
    return s;
  }
  function range(
    label: string,
    v: number,
    min: number,
    max: number,
    onChange: (v: number) => void,
    step = 1,
  ) {
    const l = el("label", label);
    const b = el("b", String(v), l);
    const i = el("input");
    i.ariaLabel = label;
    i.type = "range";
    i.min = String(min);
    i.max = String(max);
    i.step = String(step);
    i.value = String(v);
    i.oninput = () => {
      b.textContent = i.value;
      onChange(+i.value);
    };
    return i;
  }
  function toggle(label: string, v: boolean, onChange: (v: boolean) => void) {
    const l = el("label"),
      i = el("input", "", l);
    i.type = "checkbox";
    i.checked = v;
    l.append(" " + label);
    i.onchange = () => onChange(i.checked);
  }
  function generator(cfg: Settings, preset = -1) {
    panel("Новый мир");
    select("Образ мира", Object.keys(presets), preset, (i) =>
      generator(fresh(Object.keys(presets)[i]), i),
    );
    const name = input("Название мира", cfg.name);
    name.maxLength = 40;
    const seed = input("Ключ генерации", cfg.seed);
    seed.maxLength = 128;
    button(
      "Случайный ключ",
      () =>
        (seed.value = crypto
          .getRandomValues(new Uint32Array(1))[0]
          .toString(36)),
    );
    const sizes = [224, 320, 416];
    select(
      "Размер",
      ["Малый", "Средний", "Огромный"],
      sizes.indexOf(cfg.size),
      (i) => (cfg.size = sizes[i]),
    );
    select(
      "География",
      ["Единый материк", "Несколько материков", "Архипелаг", "Случайная"],
      cfg.shape,
      (i) => (cfg.shape = i),
    );
    for (const k of Object.keys(params) as (keyof typeof params)[]) {
      const [label, min, max] = params[k]!;
      range(label, Number(cfg[k]), min, max, (v) =>
        Object.assign(cfg, { [k]: v }),
      );
    }
    button("Создать мир", () =>
      generate({
        ...cfg,
        name: name.value.trim() || defaults.name,
        seed: seed.value || defaults.seed,
      }),
    ).className = "primary";
  }
  $("#title").onclick = () => generator({ ...t.cfg });
  $("#layers").onclick = () => {
    panel("Слои карты");
    modes.forEach((mode, i) => {
      const b = button(mode, () => {
        scene.layer(i);
        $("#layers").click();
      });
      if (i === scene.mode) b.className = "active";
    });
    const n = scene.mode;
    if (n === 1 || n === 2 || n === 3) {
      const list =
        n === 2
          ? biomes.slice(1)
          : n === 3
            ? peoples
            : t.realms.map((r) => r.name);
      list.forEach((label, i) => {
        const p = el("p", label);
        p.style.borderLeft =
          "12px solid #" + (n === 2 ? palette[i + 1] : colors[i]);
        p.style.paddingLeft = "10px";
      });
    }
    if (n >= 4)
      el(
        "p",
        [
          "От синего низовья до красных вершин",
          "От синего холода до красного зноя",
          "От красной засухи до синей сырости",
        ][n - 4],
      );
  };
  $("#mapToggle").onclick = () => ($("#mini").hidden = !$("#mini").hidden);
  function show(s: Site) {
    const r = t.realms[s.nation],
      a = r.race,
      cap = r.capital === s;
    panel(s.name);
    const pic = el("canvas");
    pic.width = pic.height = 156;
    pic.getContext("2d")!.drawImage(sprites[s.art], 0, 0, 156, 156);
    el("h2", s.kind + " · " + biomes[t.biome[s.i]]);
    if (s.pop)
      el(
        "p",
        "Основание — " +
          s.year +
          " г. · " +
          s.pop.toLocaleString("ru") +
          " жителей",
      );
    else el("p", "Первое упоминание — " + s.year + " г.");
    el("p", s.lore);
    if (cap) {
      el("h2", governments[a] + " " + r.name);
      const sum = t.sites.reduce(
        (v, o) => v + (o.nation === s.nation ? o.pop : 0),
        0,
      );
      el(
        "p",
        peoples[a] +
          " · " +
          (t.cfg.age - r.year) +
          " лет · " +
          sum.toLocaleString("ru") +
          " жителей",
      );
      el("p", "Правитель — " + r.ruler + ". Вера — " + faith[a] + ".");
    } else
      button("Земли " + r.name + " · " + r.capital.name, () => show(r.capital));
    button("Приблизить", () => {
      const { x, y } = coords(s.i, t.w);
      aside.hidden = true;
      if (scene.mode) scene.layer(0);
      c.focus(x, y - (cap ? 76 : 24), cap ? 1.8 : 2.6);
    });
  }
  function directory(find: boolean) {
    panel(find ? "Поиск" : "Энциклопедия");
    const q = input("Название объекта или страны", "");
    let type = 0;
    select(
      "Раздел",
      ["Весь атлас", "Государства", "Поселения", "Достопримечательности"],
      0,
      (i) => {
        type = i;
        update();
      },
    );
    if (!find) {
      const r = t.realms.reduce((a, b) => (a.year < b.year ? a : b));
      el("h2", "Летопись · " + t.cfg.age + " год");
      el(
        "p",
        "Эпоха империи завершилась в " +
          Math.floor(t.cfg.age * 0.32) +
          " году. Век союзов открыл город " +
          r.capital.name +
          " в " +
          r.year +
          " году.",
      );
    }
    const list = el("div");
    function update() {
      list.replaceChildren();
      for (const s of t.sites) {
        const r = t.realms[s.nation],
          cap = s === r.capital;
        if (
          (type === 1 && !cap) ||
          (type === 2 && !s.pop) ||
          (type === 3 && s.pop)
        )
          continue;
        if (
          !(s.name + " " + r.name + " " + s.kind + " " + peoples[r.race])
            .toLowerCase()
            .includes(q.value.toLowerCase().trim())
        )
          continue;
        const b = button(
          cap ? r.name + " · " + s.name : s.name,
          () => show(s),
          list,
        );
        if (cap) {
          const shield = el("span", ["♛", "⚒", "✧", "◆", "☼", "❄"][r.race], b);
          shield.className = "shield";
          shield.style.background = "#" + colors[s.nation];
          b.prepend(shield);
        }
        el("small", cap ? peoples[r.race] : s.kind, b);
      }
      if (!list.children.length) el("p", "Ничего не найдено", list);
    }
    q.oninput = update;
    update();
    if (find) q.focus();
  }
  $("#book").onclick = () => directory(false);
  $("#search").onclick = () => directory(true);
  $("#clock").onclick = () => {
    panel("Время и погода");
    toggle("Остановить ход времени", state.paused, (v) => (state.paused = v));
    range("Час суток", Math.floor(state.hour), 0, 23, (v) => {
      state.hour = v;
      state.paused = true;
      aside.querySelector("input")!.checked = true;
    });
    select("Время года", seasons, Math.floor(state.season), (v) => {
      state.season = v;
      scene.stamp = "";
    });
    select(
      "Погода",
      ["Ясно", "Облачно", "Дождь", "Гроза", "Снег", "Туман"],
      state.weather,
      (v) => (state.weather = v),
    );
    select(
      "Ход времени",
      ["Обычный", "В 5 раз быстрее", "В 20 раз быстрее"],
      [1, 5, 20].indexOf(state.speed),
      (v) => (state.speed = [1, 5, 20][v]),
    );
  };
  $("#save").onclick = () => {
    panel("Архив мира");
    el("p", "Одна ячейка в этом браузере. Новая запись заменяет предыдущую.");
    const msg = el("p");
    button("Сохранить мир", () => {
      try {
        save(t.cfg);
        msg.textContent = "Сохранено — " + t.cfg.name;
      } catch {
        msg.textContent = "Хранилище недоступно";
      }
    });
    button("Загрузить мир", () => {
      try {
        const cfg = restore();
        if (cfg) generate(cfg);
        else msg.textContent = "Нет сохранений";
      } catch {
        msg.textContent = "Не удалось прочитать запись";
      }
    });
    function download(source: HTMLCanvasElement) {
      const link = document.createElement("a");
      link.download = t.cfg.name + ".png";
      link.href = source.toDataURL();
      link.click();
    }
    button("Снимок без интерфейса · PNG", () => download(map));
    button("Весь мир · PNG", () => {
      const out = document.createElement("canvas");
      out.width = t.w * 8;
      out.height = t.h * 6;
      const ctx = out.getContext("2d")!;
      ctx.scale(0.25, 0.25);
      const overview = Object.assign(Object.create(c), {
        x: c.w / 2,
        y: c.h / 2,
        z: 0.25,
      });
      scene.paint(
        ctx,
        overview,
        out.width,
        out.height,
        state.hour,
        state.season,
      );
      scene.stamp = "";
      download(out);
    });
  };
  $("#gear").onclick = () => {
    panel("Настройки");
    range("Громкость", state.volume, 0, 100, (v) => {
      state.volume = v;
      audio.enable();
    });
    toggle("Анимации", state.animate, (v) => (state.animate = v));
    toggle("Детали ландшафта", scene.detail, (v) => (scene.detail = v));
    toggle("Диагностика", state.debug, (v) => (state.debug = v));
    button("Полноэкранный режим", async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        el("p", "Браузер ограничил полноэкранный режим");
      }
    });
    button("Скрыть интерфейс", () => {
      $("main").hidden = true;
      $("#show").hidden = false;
    });
    el(
      "p",
      "Перетаскивайте карту или используйте WASD. Колесо меняет масштаб. Компас и Home открывают весь мир. H скрывает меню, Esc возвращает его.",
    );
  };
  $("#show").onclick = () => {
    $("main").hidden = false;
    $("#show").hidden = true;
    aside.hidden = true;
  };
  return show;
}
export const seasons = ["Весна", "Лето", "Осень", "Зима"];
let last = "";
export function clock() {
  const h = Math.floor(state.hour),
    m = Math.floor((state.hour % 1) * 60);
  const text =
    seasons[Math.floor(state.season)] +
    " · " +
    String(h).padStart(2, "0") +
    ":" +
    String(m).padStart(2, "0");
  if (text !== last) {
    document.querySelector("#clock")!.innerHTML =
      icon(h < 6 || h >= 19 ? "moon" : "sun") + text;
    last = text;
  }
}
