import { state } from "./state";
import { rand, clamp } from "./model";
type G = CanvasRenderingContext2D;
export function lighting(g: G, t: number) {
  const { hour, season, weather } = state,
    W = innerWidth,
    H = innerHeight;
  const sun = -Math.cos((hour * Math.PI) / 12),
    night = clamp(0.24 - sun * 1.35, 0, 0.69);
  g.save();
  g.resetTransform();
  function tint(color: string) {
    g.fillStyle = color;
    g.fillRect(0, 0, W, H);
  }
  tint("rgba(255,131,39," + Math.max(0, 0.27 - Math.abs(sun) * 0.65) + ")");
  if (season > 2.45 && season < 3.96)
    tint("rgba(211,233,255," + 0.32 * Math.sin((season - 2.45) * 2.08) + ")");
  if (night) tint("rgba(4,11,54," + night + ")");
  if (weather === 1 || weather === 2 || weather === 3) tint("#23335050");
  if (weather === 5) tint("#ccdbe780");
  for (let i = 0; i < (weather === 1 || weather === 5 ? 9 : 3); i++) {
    const x = ((rand(i) * 2300 + t * 9) % (W + 900)) - 450,
      y = rand(i + 8) * H;
    const grad = g.createRadialGradient(x, y, 0, x, y, 480);
    grad.addColorStop(0, weather === 5 ? "#ffffff66" : "#0a1e3440");
    grad.addColorStop(1, "#13223c00");
    g.fillStyle = grad;
    g.fillRect(x - 480, y - 480, 960, 960);
  }
  if (weather >= 2 && weather <= 4) {
    const snow = weather === 4;
    g.fillStyle = snow ? "#fff9" : "#abdbff88";
    for (let j = 0; j < 800; j++) {
      const x = (rand(j) * W + t * (snow ? 14 : 94)) % W,
        y = (rand(j + 900) * H + t * (snow ? 53 : 670) * (1 + rand(j))) % H;
      g.fillRect(x, y, snow ? 3 : 1, snow ? 3 : 14);
    }
    if (weather === 3 && t % 8 < 0.13) tint("#d4edff99");
  }
  g.restore();
  return night;
}
