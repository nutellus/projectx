const paths: Record<string, string> = {
  layers: "M2 8 12 3 22 8 12 13Z M2 12 12 17 22 12 M2 16 12 21 22 16",
  book: "M12 6 Q7 3 2 5 V19 Q7 17 12 20 Q17 17 22 19 V5 Q17 3 12 6V20 M6 8H8 M16 8H18",
  search: "M17 10 A7 7 0 1 1 3 10 A7 7 0 1 1 17 10 M15 15 22 22",
  map: "M2 6 9 3 15 6 22 3V18L15 21 9 18 2 21Z M9 3V18 M15 6V21",
  gear: "M10 2H14L15 5 18 6 20 5 22 9 20 11V14L22 16 20 19 17 18 15 19 14 22H10L9 19 6 18 4 19 2 16 4 14V10L2 8 4 5 7 6 9 5Z M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12",
  sun: "M18 12 A6 6 0 1 1 6 12 A6 6 0 1 1 18 12 M12 1V3M12 21V23M1 12H3M21 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4",
  moon: "M20 17 A9 9 0 0 1 10 3 A10 10 0 1 0 20 17Z",
  pause: "M9 5V19M15 5V19",
  play: "M7 4L19 12 7 20Z",
  save: "M4 3H17L21 7V21H3V3Z M7 3V10H16V3M7 21V14H17V21",
};
export const icon = (name: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
export const compass = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="41" fill="#071c24ec" stroke="#fdc667" stroke-width="2"/><circle cx="50" cy="50" r="36" fill="none" stroke="#c08539" stroke-width="3" stroke-dasharray="1 4.65"/>${Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45} 50 50)"><path fill="#f3b444" stroke="#723916" d="M42 50L50 ${i % 2 ? 21 : 1}L58 50Z"/><path fill="#ffe5a0" d="M42 50L50 ${i % 2 ? 21 : 1}V50Z"/></g>`).join("")}<circle cx="50" cy="50" r="7" stroke="#fff1ba" fill="#b9681c"/><circle cx="50" cy="50" r="4" fill="#ffd675"/></svg>`;
export const crest = `<svg viewBox="0 0 60 64"><path fill="#092630" stroke="#ecad49" stroke-width="2" d="M3 5L30 2 57 5V37Q54 51 30 62Q6 51 3 37Z"/><path fill="#ffc554" d="M30 7L33 13 30 17 27 13ZM29 23L24 15 18 16 23 19 24 24 5 10 8 19 21 28 8 23 12 30 22 33 12 34 17 39 25 36 19 44 24 43 29 54 34 43 41 45 35 36 43 39 48 34 38 33 48 30 52 23 39 28 52 19 55 10 35 24 37 19 42 16 35 15Z"/><path fill="#8a481c" d="M30 26L34 31 30 39 26 31Z"/></svg>`;
