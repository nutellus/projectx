import { rand, noise, type World, type Site } from "./model.ts";
import { directions } from "./geography.ts";
import { chronicles, wonders } from "./history.ts";

export function settle(world: World) {
  const {
    key,
    w,
    height: z,
    heat,
    moist,
    biome,
    shore,
    river,
    owner,
    realms,
    sites,
    cfg,
    road,
    routes,
  } = world;
  let k = key + 4535;
  const random = () => rand(k++),
    log = chronicles(world),
    dirs = directions(w);
  const dist = (i: number, j: number) =>
    Math.hypot((i % w) - (j % w), Math.floor(i / w) - Math.floor(j / w));
  const available = Array.from(z.keys()).filter(
    (i) => z[i] > 0.014 && !river[i],
  );
  const separation = new Float32Array(z.length).fill(w);
  function add(
    i: number,
    art: number,
    kind: string,
    pop: number,
    nation: number,
    year: number,
  ) {
    const s: Site = {
      i,
      art,
      kind,
      pop,
      nation,
      year,
      name: log.name(),
      lore: "",
    };
    sites.push(s);
    for (const j of available)
      separation[j] = Math.min(separation[j], dist(i, j));
    return s;
  }
  function near(i: number, fn: (j: number) => boolean, r: number) {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) if (fn(i + x + y * w)) return true;
    return false;
  }
  for (let n = 0; n < cfg.states; n++) {
    const race = n % 6;
    let best = -Infinity,
      at = -1;
    for (const i of available) {
      if (separation[i] < 6) continue;
      let score = random() + Math.min(separation[i] / (w * 0.21), 1) * 6;
      if (race === 0) {
        if (z[i] > 0.45 || biome[i] !== 1 || heat[i] < 0.3) score -= 4;
        if (score + 6 < best) continue;
        if (near(i, (j) => river[j] > 9, 6)) score += 2;
        if (near(i + w * 6, (j) => z[j] < 0, 5)) score += 2;
        if (near(i - w * 8, (j) => z[j] > 0.54, 6)) score += 2;
      } else
        score += [
          0,
          biome[i] === 13 ? 3 : 0,
          moist[i] * 3,
          2 * z[i],
          heat[i] * 3 - moist[i],
          (1 - heat[i]) * 2 + shore[i],
        ][race];
      if (score > best) {
        best = score;
        at = i;
      }
    }
    if (at < 0) break;
    const year = log.fall + 1 + Math.floor(random() * cfg.age * 0.28);
    const capital = add(
      at,
      race,
      "Столица",
      Math.floor(23000 + random() * 120000),
      n,
      year,
    );
    realms.push({
      race,
      name: log.name("ия ария ения ория антия ион ея ания ирия ор"),
      capital,
      year,
      ruler: log.name("ион иль еон ан иар орин а ана"),
    });
  }
  if (!realms.length) throw Error("На карте нет суши. Понизьте уровень моря.");
  for (const i of available.concat(
    Array.from(z.keys()).filter((i) => z[i] > 0 && (river[i] || z[i] <= 0.014)),
  )) {
    let best = Infinity;
    for (let n = 0; n < realms.length; n++) {
      const d =
        dist(i, realms[n].capital.i) +
        noise((i % w) / 14, Math.floor(i / w) / 14, n + key) * 11;
      if (d < best) {
        owner[i] = n;
        best = d;
      }
    }
  }
  function town(i: number) {
    const n = owner[i],
      port = shore[i],
      a = Math.floor(random() * 6);
    const year =
      realms[n].year + Math.floor(random() * (cfg.age - realms[n].year));
    const art = port ? 6 : [8, 9, 10, 7, 6, 6][a];
    const s = add(
      i,
      art,
      port
        ? "Порт"
        : ["Хутор", "Деревня", "Мельница", "Посёлок", "Город", "Крупный город"][
            a
          ],
      Math.floor(
        (port ? 4000 : [80, 400, 120, 1100, 5000, 13500][a]) * (0.6 + random()),
      ),
      n,
      year,
    );
    s.lore = log.story(s);
  }
  // Populate fertile country around each capital before the frontier.
  for (const { capital } of realms) {
    for (let a = 0; a < cfg.towns / 9; a++) {
      let best = -Infinity,
        at = -1;
      for (let j = 0; j < 90; j++) {
        const i =
          capital.i +
          Math.floor(random() * 36 - 18) +
          w * Math.floor(random() * 26 - 13);
        if (!(separation[i] > 6 && z[i] > 0.01 && z[i] < 0.58 && !river[i]))
          continue;
        const score =
          random() +
          moist[i] +
          (a === 0 ? shore[i] * 3 : 0) -
          dist(i, capital.i) * 0.035;
        if (score > best) {
          best = score;
          at = i;
        }
      }
      if (at >= 0) town(at);
    }
  }
  for (let a = 0; a < (available.length * cfg.towns) / 23000; a++) {
    const i = available[Math.floor(random() * available.length)];
    if (separation[i] > 8 && z[i] < 0.61) town(i);
  }
  const towns = sites.slice(),
    ports = towns.filter((s) => s.kind === "Порт");
  const came = new Int32Array(z.length),
    queue = new Int32Array(z.length);
  function route(start: number, goal: number, boat: boolean) {
    came.fill(-1);
    came[start] = start;
    queue[0] = start;
    let end = 1;
    for (let j = 0; j < end; j++) {
      const i = queue[j];
      if (i === goal) {
        const path = [i];
        while (path.at(-1) !== start) path.push(came[path.at(-1)!]);
        if (!boat) for (const p of path) road[p] = 1;
        routes.push({ path, boat });
        return true;
      }
      for (const d of boat ? dirs.slice(0, 4) : dirs) {
        const p = i + d;
        if (came[p] !== -1 || Math.abs((i % w) - (p % w)) > 1) continue;
        if (boat ? z[p] > 0 : z[p] <= 0 || z[p] > 0.85) continue;
        came[p] = i;
        queue[end++] = p;
      }
    }
    return false;
  }
  for (const list of [towns, ports]) {
    const boat = list === ports,
      links = new Set<string>();
    const coast = (i: number) => i + dirs.find((d) => z[i + d] <= 0)!;
    for (const s of list) {
      const others = list
        .filter((t) => s !== t && dist(s.i, t.i) < (boat ? 110 : 36))
        .sort((a, b) => dist(s.i, a.i) - dist(s.i, b.i));
      let count = 0;
      for (const t of others.slice(0, 5)) {
        const id = [s.i, t.i].sort().join("/");
        if (
          links.has(id) ||
          route(boat ? coast(s.i) : s.i, boat ? coast(t.i) : t.i, boat)
        ) {
          links.add(id);
          if (++count === (boat ? 1 : 2)) break;
        }
      }
    }
  }
  const arts = Object.keys(wonders).map(Number);
  for (let a = 0; a < (available.length * cfg.ruins) / 17000; a++) {
    const i = available[Math.floor(random() * available.length)];
    if (separation[i] < 5 || road[i]) continue;
    const art = shore[i]
      ? 11
      : near(i, (j) => river[j] > 6, 1)
        ? 62
        : biome[i] === 13
          ? 42
          : biome[i] === 25
            ? 43
            : arts[1 + Math.floor(random() * (arts.length - 2))];
    const s = add(
      i,
      art,
      wonders[art],
      0,
      owner[i],
      1 + Math.floor(random() * log.fall),
    );
    s.lore = log.story(s);
  }
  for (const r of realms)
    r.capital.lore =
      "В " +
      log.fall +
      " году пала империя дома " +
      log.dynasty +
      ". В " +
      r.year +
      " году в городе " +
      r.capital.name +
      " был заключён союз земель " +
      r.name +
      ". " +
      log.story(r.capital);
  return world;
}
