import assert from "node:assert/strict";
import { generate } from "../src/geography.ts";
import { settle } from "../src/civilization.ts";
import { defaults, presets } from "../src/model.ts";
const create = (cfg) => settle(generate(cfg));
const a = create(defaults);
assert.deepEqual(a, create(defaults));
assert.notDeepEqual(
  a.height,
  create({ ...defaults, seed: "Другая долина" }).height,
);
for (const [title, overrides] of Object.entries(presets)) {
  const w = create({ ...defaults, ...overrides, seed: title });
  assert.equal(w.realms.length, w.cfg.states);
  assert.ok(w.sites.length > w.realms.length);
  assert.equal(new Set(w.sites.map((s) => s.name)).size, w.sites.length);
  for (const s of w.sites) {
    assert.ok(w.height[s.i] > 0);
    assert.ok(w.realms[s.nation]);
    if (s.pop)
      assert.ok(s.year >= w.realms[s.nation].year && s.year <= w.cfg.age);
  }
  for (const { path, boat } of w.routes) {
    for (const i of path) assert.equal(w.height[i] <= 0, boat);
  }
  for (let i = 0; i < w.river.length; i++)
    if (w.river[i]) {
      let j = i,
        steps = 0;
      while (w.height[j] > 0) {
        const next = w.down[j];
        assert.ok(next >= 0 && ++steps < w.height.length);
        if (w.height[next] > 0) assert.ok(w.river[j] <= w.river[next]);
        j = next;
      }
    }
  console.log(title, w.sites.length, "мест,", w.routes.length, "маршрутов");
}
const max = create({
  ...defaults,
  size: 416,
  shape: 0,
  sea: 10,
  towns: 100,
  states: 16,
  ruins: 100,
});
assert.equal(new Set(max.sites.map((s) => s.name)).size, max.sites.length);
console.log("Плотное заселение", max.sites.length);
