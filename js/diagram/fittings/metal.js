// Metal parts seen from the side. Soft light comes from the left, made of a few plain strips (see cabinet.js for why there is no SVG gradient).
// Every part is drawn around 0,0 with the pipe running down the page.
import { el, line, polygon, rect } from '../svg.js';
import { INK } from '../detail/shapes.js';

/** Half of the height of a row: a part reaches from -HALF to HALF, so it meets the parts above and below it. */
export const HALF = 23;
/** How far a part may reach to the left and right of the pipe. */
export const REACH = 32;
/** Half of the width of a pipe, by its size in inches. */
export const RADIUS = Object.freeze({ '3/4': 4.6, 1: 5.8, '1-1/2': 7.2, 2: 8.6, '2-1/2': 9.4, 3: 10.2 });

const tones = (edge, base, light, shade) => Object.freeze({ edge, base, light, shade });
export const METAL = Object.freeze({
  copper: tones('#8a4a12', INK.copper, '#e6ab74', '#7a3f0d'),
  brass: tones('#c0962f', INK.brass, '#f8eab4', '#a67c20'),
  steel: tones('#b4b9bf', INK.steel, '#ffffff', '#959ba2'),
  dark: tones('#3b4046', '#565c63', '#8b929a', '#2b2f34'),
  tank: tones('#d3d9df', INK.tank, '#ffffff', '#c3cad1'),
  cabinet: tones('#8b939b', '#d5dade', '#f0f2f4', '#aeb5bc'),
  blue: tones('#a9c0d6', INK.expansion, '#ffffff', '#8fabc6'),
});
export const LEVER = Object.freeze({ red: INK.hot, blue: INK.cold, yellow: INK.gas });
const EDGE = { stroke: INK.black, w: 0.9 };
/** From the left edge (-1) to the right edge (1). */
const STRIPS = [[-1, -0.78, 'edge'], [-0.56, -0.14, 'light'], [0.42, 0.74, 'edge'], [0.74, 1, 'shade']];

const strip = (profile, from, to) => [...profile.map(([y, r]) => [r * from, y]), ...profile.map(([y, r]) => [r * to, y]).reverse()];
/** A round part. profile = [[y, half width], ...] from top to bottom. */
export const turned = (metal, profile) => [
  polygon(strip(profile, -1, 1), { fill: METAL[metal].base }), STRIPS.map(([from, to, tone]) => polygon(strip(profile, from, to), { fill: METAL[metal][tone] })),
  polygon(strip(profile, -1, 1), { fill: 'none', ...EDGE }),
];
/** A nut: three flat faces. */
export function hex(metal, top, bottom, half) {
  const { base, light, shade } = METAL[metal];
  const c = Math.min(1.5, (bottom - top) / 4);
  const outline = [[-half, top + c], [-half + 2, top], [half - 2, top], [half, top + c], [half, bottom - c], [half - 2, bottom], [-half + 2, bottom], [-half, bottom - c]];
  const face = (from, to, fill) => rect(from * half, top + 0.4, (to - from) * half, bottom - top - 0.8, { fill, stroke: 'none', w: 0 });
  return [polygon(outline, { fill: base }), face(-0.5, -0.1, light), face(0.5, 0.86, shade), [-0.5, 0.5].map((k) => line([[k * half, top + 0.4], [k * half, bottom - 0.4]], INK.black, 0.6)), polygon(outline, { fill: 'none', ...EDGE })];
}
export const plate = (metal, x, y, w, h, r = 1) => rect(x, y, w, h, { fill: METAL[metal].base, r, ...EDGE });

/** Copper cup with the raised press ring, from its open end at y = `open` to `inner`. */
export function press(open, inner, r, metal = 'copper') {
  const d = Math.sign(inner - open);
  const cup = r + 1.3;
  const rows = [[open, cup], [open + d * 1.2, cup + 2], [open + d * 5, cup + 2], [open + d * 6.2, cup], [inner, cup]];
  return turned(metal, d > 0 ? rows : rows.reverse());
}

export const move = (transform, ...parts) => el('g', { transform }, parts.flat(Infinity).join(''));
/** Turns what points up so it points to the right, with the shadow below. */
export const toRight = (x, y, ...parts) => move(`translate(${x} ${y}) rotate(90)`, ...parts);
export const upsideDown = (...parts) => move('scale(1 -1)', ...parts);

/** Water arrow on a body, pointing down the page. */
export const flowMark = (x, y, fill = INK.black) => polygon([[x - 1.3, y - 7], [x + 1.3, y - 7], [x + 1.3, y], [x + 4.2, y], [x, y + 7], [x - 4.2, y], [x - 1.3, y]], { fill, stroke: INK.white, w: 0.7 });
