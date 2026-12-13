import { terrain } from "./terrain";
import { generate } from "./geography";
import { settle } from "./civilization";
self.onmessage = (e) => {
  try {
    const world = settle(generate(e.data));
    self.postMessage({ world, map: terrain(world, 0, 7) });
  } catch (err) {
    self.postMessage({ error: String(err) });
  }
};
