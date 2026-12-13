export const defaults = {
  name: "Эльдория",
  seed: "Лесной край",
  size: 320,
  shape: 1,
  sea: 50,
  mountains: 50,
  temp: 50,
  wet: 50,
  forest: 55,
  rivers: 55,
  magic: 40,
  states: 9,
  towns: 55,
  ruins: 50,
  age: 1248,
};
export type Settings = typeof defaults;
export const presets: Record<string, Partial<Settings>> = {
  "Классическое фэнтези": {},
  "Эпоха древних королевств": { age: 3400, ruins: 90, towns: 85, states: 14 },
  "Мир тысячи островов": { shape: 2, sea: 62, size: 416 },
  "Земли вечной зимы": { temp: 5, mountains: 70 },
  "Мир после катастрофы": {
    ruins: 95,
    towns: 15,
    wet: 15,
    magic: 85,
    states: 4,
  },
  "Эпоха магии": { magic: 100, forest: 80, age: 2350 },
};
export const peoples = ["Люди", "Гномы", "Эльфы", "Орки", "Южане", "Северяне"];
export const colors = [
  "ecaa47",
  "bc7561",
  "6dc68e",
  "bd4d65",
  "e6d07a",
  "87b7e6",
  "bf91ed",
  "4ec2be",
  "ef895c",
  "a1bf69",
  "dc90ba",
  "9c9aec",
  "beba88",
  "54aaea",
  "ec726d",
  "698bb3",
];
export const biomes = [
  "Океан",
  "Луга",
  "Дубрава",
  "Сосновый бор",
  "Берёзовая роща",
  "Смешанный лес",
  "Степь",
  "Саванна",
  "Джунгли",
  "Пустыня",
  "Болото",
  "Тундра",
  "Снежная равнина",
  "Высокогорье",
  "Альпийские луга",
  "Зачарованный лес",
  "Серебряный лес",
  "Грибная роща",
  "Долина кристаллов",
  "Проклятые земли",
  "Вулканические пустоши",
  "Светящиеся топи",
  "Каменный лес",
  "Роща исполинов",
  "Вечная зима",
  "Парящие острова",
];
export const palette =
  "064668 aabd47 739738 36614a 92ba68 517d36 c9b859 dbaa46 297141 e6bc72 607e52 99a594 e1edf4 868184 93ad55 9457af aabbd3 b97050 5cacc4 725572 5e4545 329289 967f73 427848 c1e5fa 75b59d".split(
    " ",
  );
export const modes = [
  "Физическая",
  "Политическая",
  "Биомы",
  "Народы",
  "Высоты",
  "Температура",
  "Влажность",
];
export type Site = {
  i: number;
  name: string;
  kind: string;
  art: number;
  nation: number;
  pop: number;
  year: number;
  lore: string;
};
export type Realm = {
  name: string;
  race: number;
  ruler: string;
  capital: Site;
  year: number;
};
export type Route = { path: number[]; boat: boolean };
export function fields(n: number) {
  const f = () => new Float32Array(n);
  return {
    height: f(),
    heat: f(),
    moist: f(),
    river: f(),
    down: new Int32Array(n).fill(-1),
    biome: new Uint8Array(n),
    owner: new Uint8Array(n),
    road: new Uint8Array(n),
    shore: new Uint8Array(n),
  };
}
export type World = ReturnType<typeof fields> & {
  cfg: Settings;
  w: number;
  h: number;
  sites: Site[];
  realms: Realm[];
  routes: Route[];
  key: number;
};
export const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export function hash(s: string) {
  let x = 1779033703;
  for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 3432918353);
  return x;
}
export function rand(i: number) {
  i = Math.imul(i ^ (i >>> 16), 0x7feb352d);
  i = Math.imul(i ^ (i >>> 15), 0x846ca68b);
  return ((i ^ (i >>> 16)) >>> 0) / 4294967296;
}
export function noise(x: number, y: number, k: number) {
  const i = Math.floor(x) + Math.floor(y) * 65537 + k;
  x -= Math.floor(x);
  y -= Math.floor(y);
  x *= x * (3 - 2 * x);
  y *= y * (3 - 2 * y);
  return (
    (rand(i) * (1 - x) + rand(i + 1) * x) * (1 - y) +
    (rand(i + 65537) * (1 - x) + rand(i + 65538) * x) * y
  );
}
export function coords(i: number, w: number) {
  return { x: (i % w) * 32 + 16, y: Math.floor(i / w) * 24 + 12 };
}
export const index = (x: number, y: number, w: number) =>
  Math.floor(x / 32) + Math.floor(y / 24) * w;
