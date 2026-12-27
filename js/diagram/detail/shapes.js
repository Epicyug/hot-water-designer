// The symbols of the reference drawings (diagram style handoff). Sizes are theirs; y runs down here.
import { boldWidth, circle, el, line, middle, part, polygon, rect } from '../svg.js';

export const INK = Object.freeze({
  cold: '#2468b0', hot: '#c43c2c', copper: '#b5651d', brass: '#e0b84c', gas: '#f2c500', gasText: '#8a6d00', drain: '#3f8f9c', wire: '#d97a00',
  gray: '#666666', tank: '#eef1f4', steel: '#dddddd', cap: '#c3c9cf', flex: '#dfe3e7', union: '#c9ced4', expansion: '#d6e4f2', black: '#000000', white: '#ffffff',
});
const HALF_TURN = { left: 180, right: 0, up: -90, down: 90 };

export const box = (x, y, w, h, fill = INK.white, r = 0, stroke = 1) => rect(x, y, w, h, { fill, r, w: stroke });
/** Draws something made around 0,0 at x, y, turned toward a side. */
export const placed = (x, y, turn, ...children) => el('g', { transform: `translate(${x} ${y}) rotate(${HALF_TURN[turn] ?? turn})` }, children.flat(Infinity).join(''));

const round = { 'stroke-linejoin': 'round' };
export const pipe = (name, points, color, width = 6) => line(points, color, width, { 'data-line': name, ...round });
/** Copper pipe: the water color outside, copper inside. */
export const copper = (name, points, color, width = 9) => [pipe(name, points, color, width), line(points, INK.copper, width * 5 / 9, round)];
/** Yellow gas pipe with a black edge. All edges go first, so the joints stay open. */
export const gasPipes = (runs) => [...runs.map(([points, w]) => pipe('gas', points, INK.black, w)), ...runs.map(([points, w]) => line(points, INK.gas, w * 0.68))];
/** A white gap in the pipe behind, where two pipes cross. */
export const halo = (points, width = 17) => line(points, INK.white, width, { 'data-part': 'halo' });

/** pipeWidth: the arrow grows with a thick pipe, so it still shows. */
export const arrow = (x, y, side, fill, pipeWidth = 8) => {
  const k = Math.max(1, pipeWidth / 8);
  return placed(x, y, side, polygon([[9 * k, 0], [-5 * k, 7 * k], [-5 * k, -7 * k]], { fill }));
};
const BOW = [[-9, -6], [-9, 6], [9, -6], [9, 6]];
export const valve = (name, x, y, upright = false) =>
  part(name, polygon(BOW.map(([a, b]) => (upright ? [x + b, y + a] : [x + a, y + b])), { fill: INK.white, stroke: INK.black, w: 1.2 }));

/** Press tee with a ring on each end. The branch points to `side`. */
const TEE = [[-9, -4.8], [9, -4.8], [9, 4.8], [4, 4.8], [4, 10], [-4, 10], [-4, 4.8], [-9, 4.8]];
export const tee = (name, x, y, side, scale = 1) => part(name, el('g', { transform: `translate(${x} ${y}) rotate(${HALF_TURN[side] - 90}) scale(${scale})` }, [
  polygon(TEE, { fill: INK.copper, stroke: INK.black, w: 1 }), box(-10, -6, 3, 12, INK.copper, 0.6, 0.9), box(7, -6, 3, 12, INK.copper, 0.6, 0.9), box(-5.4, 8.5, 10.8, 2.6, INK.copper, 0.6, 0.9),
].join('')));

/** Press adapter: x, y is the middle of the brass end. The copper end points to `side`. */
export const adapter = (name, x, y, side, scale = 1) => part(name, el('g', { transform: `translate(${x} ${y}) rotate(${HALF_TURN[side]}) scale(${scale})` }, [
  box(0, -4.6, 9.3, 9.2, INK.copper, 0, 0.9), box(0, -7, 5.4, 14, INK.brass, 0.8, 1.1), box(9.6, -6.1, 2.4, 12.2, INK.copper, 0.8, 0.9),
].join('')));

export function flexLine(x, top, bottom) {
  const ribs = Array.from({ length: Math.floor((bottom - top - 6) / 3.6) }, (_, i) => top + 4 + 3.6 * i);
  return part('flex23', line([[x, top], [x, bottom]], INK.gray, 11), line([[x, top], [x, bottom]], INK.flex, 8.5),
    ribs.map((y) => line([[x - 5, y], [x + 5, y]], INK.gray, 1)), box(x - 7, top - 3, 14, 6, INK.flex), box(x - 7, bottom - 3, 14, 6, INK.flex));
}

/** Brass nipple 1, coupling 2, nipple 9, union 10 and its press end, outward from a tank port. */
export const dielectricStack = (x, y, side) => placed(x, y, side, part('stack',
  box(0, -6, 18, 12, INK.brass, 1, 1.3), box(18, -9, 16, 18, INK.brass, 1, 1.3), box(34, -6, 12, 12, INK.brass, 1, 1.3),
  box(46, -9, 8, 18, INK.brass, 1, 1.3), box(54, -9, 8, 18, INK.union, 1, 1.3), rect(52.5, -11, 3, 22, { fill: INK.black, w: 0.5 }),
  box(62, -5.5, 5, 11, INK.copper, 0, 0.9), box(66, -7, 2.6, 14, INK.copper, 0.8, 0.9)));

export const frontPort = (name, x, y, r = 10, capped = false) => part(name, circle(x, y, r, { fill: INK.brass, w: 1.3 }), circle(x, y, r * 0.6, { fill: INK.brass, w: 1.3 }),
  capped ? [line([[x - 5, y - 5], [x + 5, y + 5]], INK.black, 1.3), line([[x - 5, y + 5], [x + 5, y - 5]], INK.black, 1.3)] : '');

export const tag = (x, y, value) => part('badge', circle(x, y, 8.5, { fill: INK.black, stroke: null }), middle(x, y + 3.5, value, { size: 10, bold: true, fill: INK.white }));
export const tags = (rows) => rows.map((row) => tag(...row));
export const pillWidth = (value, size = 10) => boldWidth(value, size) + size * 1.1;
export const pill = (x, y, value, size = 8.5) => {
  const [w, h] = [pillWidth(value, size), size * 1.7];
  return part('pill', rect(x - w / 2, y - h / 2, w, h, { stroke: INK.gray, w: 1.2, r: h / 2 }), middle(x, y + size * 0.35, value, { size, bold: true, fill: INK.gray }));
};
export const labelBox = (name, x, y, w, h, rows, size = 9) => part(name, box(x - w / 2, y - h / 2, w, h, INK.white, 2, 1.3),
  rows.map((value, i) => middle(x, y + size * 0.35 + (i - (rows.length - 1) / 2) * size * 1.05, value, { size, bold: true })));

/** side: where the water goes. Pump with its flow arrow, a gray flange and a flange shutoff on each side, and the press adapters. */
export function flangedPump(x, y, r, flow, { pump, shutoff, press, small = false, side = 'left' }) {
  const [reach, thick, tall, scale] = small ? [23.5, 3, 16, 0.8] : [35, 5, 24, 1];
  return [
    part(pump, circle(x, y, r), arrow(side === 'left' ? x - 1 : x + 1, y, side, flow)),
    [-1, 1].map((k) => [box(x + k * (r + thick / 2) - thick / 2, y - tall / 2, thick, tall, INK.steel, 1), valve(shutoff, x + k * reach, y),
      adapter(press, x + k * (reach + 9), y, k < 0 ? 'left' : 'right', scale)]),
  ];
}
