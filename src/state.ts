import { defaults, presets, type Settings } from "./model";
export const state = {
  hour: 11,
  season: 1,
  weather: 0,
  volume: 0,
  paused: false,
  animate: true,
  debug: false,
  speed: 1,
};
export function save(cfg: Settings) {
  localStorage.setItem(
    "eldoria.v1",
    JSON.stringify({
      cfg,
      hour: state.hour,
      season: state.season,
      weather: state.weather,
      paused: state.paused,
    }),
  );
}
export function restore() {
  const data = JSON.parse(localStorage.getItem("eldoria.v1") || "null");
  if (!data) return;
  Object.assign(state, {
    hour: data.hour,
    season: data.season,
    weather: data.weather,
    paused: data.paused ?? false,
  });
  return data.cfg as Settings;
}
export const params: Partial<Record<keyof Settings, [string, number, number]>> =
  {
    sea: ["Уровень моря", 10, 90],
    mountains: ["Гористость", 0, 100],
    temp: ["Температура", 0, 100],
    wet: ["Влажность", 0, 100],
    forest: ["Плотность лесов", 0, 100],
    rivers: ["Количество рек", 0, 100],
    magic: ["Магия", 0, 100],
    states: ["Государства", 2, 16],
    towns: ["Плотность поселений", 0, 100],
    ruins: ["Древние руины", 0, 100],
    age: ["Возраст мира", 200, 5000],
  };
export const fresh = (preset: string) => ({ ...defaults, ...presets[preset] });
