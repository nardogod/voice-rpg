/**
 * The one palette of the game: 64 colours. Artists may write any colour; `onPalette` moves it to the
 * closest of these when the sprite is painted, so creatures, people, scenery, gear and icons belong
 * together. The ground stays out: its soft shades are what tells water from mud.
 */
export const PALETTE = [
  "#140b14", "#868187", "#9198a6", "#b8b7b5", "#fff4e4", "#301c1e", "#48161f", "#7d282c",
  "#664e4d", "#b83f3a", "#ff5252", "#51321f", "#6a432c", "#805333", "#976f4e", "#d1723a",
  "#af8a5d", "#d3936f", "#c9a668", "#fc893d", "#dda93d", "#fbb141", "#f0bd95", "#7a9a3b",
  "#8da27a", "#85c55c", "#ddc774", "#d0caac", "#bfee68", "#ffd84a", "#e8e3d1", "#fce495",
  "#1c321a", "#214738", "#2e5b3b", "#4b703f", "#49904d", "#50ae63", "#6fddb8", "#102725",
  "#3b7d73", "#2e5162", "#344e87", "#4571b0", "#638bae", "#48a2e3", "#87b3df", "#b5dced",
  "#1b1424", "#251c56", "#292a48", "#474062", "#3932af", "#5b3f88", "#636175", "#764cc7",
  "#886db3", "#a773ee", "#dac9ed", "#4b333c", "#6b2457", "#b62b79", "#af7b8c", "#f969a2",
];

type Triple = [number, number, number];

/** OKLab, where distance is close to what the eye sees. Hue weighs more than light. */
function seen(hex: string): Triple {
  const value = parseInt(hex.slice(1, 7), 16);
  const [r, g, b] = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((n) => (n <= 10 ? n / 3294.6 : ((n / 255 + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b);
  const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
  const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.6 * (1.978 * l - 2.4286 * m + 0.4506 * s), 1.6 * (0.0259 * l + 0.7828 * m - 0.8087 * s)];
}

const known = PALETTE.map(seen);
const closest = new Map<string, string>();

export function onPalette(color: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  let match = closest.get(color);
  if (!match) {
    const [l, a, b] = seen(color);
    let best = Infinity;
    match = color;
    known.forEach(([pl, pa, pb], i) => {
      const far = (pl - l) ** 2 + (pa - a) ** 2 + (pb - b) ** 2;
      if (far < best) [best, match] = [far, PALETTE[i]];
    });
    closest.set(color, match);
  }
  return match;
}
