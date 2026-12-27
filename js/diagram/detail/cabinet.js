// The big heater cabinet of the reference drawing, with its vents, IV kit and display.
import { boldText, circle, line, middle, part, rect } from '../svg.js';
import { INK, arrow, box, pipe, valve } from './shapes.js';

export const CABINET = Object.freeze({ width: 224, height: 136, gas: 18, drain: 52, cold: 87, hot: 180, relief: 208 });
const EDGE = ['#c9cfd5', '#fbfcfd', '#eef1f4', '#b9c0c7'];
const STOPS = [0, 0.12, 0.8, 1];
const STRIPS = 32;
const channel = (hex, i) => Number.parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
const mix = (a, b, t) => `#${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
const shade = (t) => {
  const i = Math.max(1, STOPS.findIndex((stop) => stop >= t));
  return mix(EDGE[i - 1], EDGE[i], (t - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1]));
};

/** Narrow strips instead of an SVG gradient: a gradient needs an id, and ids clash when many pages share one document. */
function shading(x, y) {
  const [left, wide] = [x + 6, CABINET.width - 12];
  const step = wide / STRIPS;
  return Array.from({ length: STRIPS }, (_, i) => rect(left + step * i, y + 1, step + 0.6, 115, { fill: shade((6 + step * (i + 0.5)) / CABINET.width), stroke: 'none', w: 0 }));
}

const screw = (x, y) => [circle(x, y, 1.9, { fill: '#aeb5bc', stroke: '#8b939b', w: 0.6 }), line([[x - 1.2, y - 1.2], [x + 1.2, y + 1.2]], '#8b939b', 0.6)];
const FLAME = 'M0 -5.5C1 -2.5 4 -1.5 3 1.2C2.4 3.6 -2.4 3.6 -3 1.2C-3.4 -0.6 -1.4 -1.6 -1.4 -3C-0.6 -3.6 -0.2 -4.6 0 -5.5Z';
const display = (x, y) => [
  rect(x - 32, y - 8, 64, 16, { fill: '#23282d', stroke: 'none', w: 0, r: 3.5 }), rect(x - 15, y - 5.5, 30, 11, { fill: '#0f3b2a', stroke: 'none', w: 0, r: 1.5 }),
  `<path d="${FLAME}" fill="#ff9a2e" transform="translate(${x} ${y})"/>`, [-26.5, -20.3, 20.3, 26.5].map((dx) => circle(x + dx, y, 2, { fill: '#d5dade', stroke: null })),
];

function body(x, y, name) {
  const { width: w, height: h } = CABINET;
  const c = x + w / 2;
  return part('heater',
    rect(x, y, w, h, { fill: '#d5dade', w: 2, r: 7 }), shading(x, y), line([[x + 1, y + 116], [x + w - 1, y + 116]], '#8b939b', 1),
    rect(x + 8, y + 6, w - 16, 105, { fill: 'none', stroke: '#8b939b', w: 0.8, r: 4 }), [[13, 11], [w - 13, 11], [13, 106], [w - 13, 106]].map(([dx, dy]) => screw(x + dx, y + dy)),
    middle(c, y + 33, 'Rinnai', { size: 15, bold: true }), middle(c, y + 50, 'CX199IN', { size: 15, bold: true }), display(c, y + 83), middle(c, y + 106, name, { size: 13, bold: true, fill: INK.cold }),
    [[CABINET.gas, 'GAS', INK.gasText], [CABINET.cold, 'IN', INK.cold], [CABINET.hot, 'OUT', INK.hot]].map(([dx, name, fill]) => middle(x + dx, y + 129, name, { size: 9, bold: true, fill })),
    rect(x, y, w, h, { fill: 'none', w: 2, r: 7 }));
}

const vents = (x, y) => [[42, 'down', INK.cold], [158, 'up', '#555555']].map(([dx, side, fill]) => part('vent',
  box(x + dx - 5, y - 31, 10, 31, '#f4f4f4'), rect(x + dx - 6, y - 32, 12, 2, { fill: INK.white, stroke: 'none', w: 0 }), box(x + dx - 10, y - 4, 20, 5, INK.cap, 1.2), arrow(x + dx, y - 19, side, fill)));

const nuts = (x, y) => [[CABINET.gas, 12], [CABINET.drain, 9], [CABINET.cold, 13], [CABINET.hot, 13], [CABINET.relief, 10]].map(([dx, w]) => box(x + dx - w / 2, y, w, 4.5, INK.cap, 0.8, 0.9));

/** Both IV shutoffs with their side ports, and the relief valve that comes in the kit. */
function ivKit(x, y) {
  const r = x + CABINET.relief;
  return part('iv',
    pipe('port', [[r, y + 17], [r, y + 26]], INK.gray, 3.4), box(r - 2.5, y + 1, 5, 9, INK.brass, 0, 0.9), box(r - 5, y + 8, 10, 10, INK.brass, 1.2), box(r + 5, y + 10.5, 4, 5, INK.brass, 0.6, 0.9),
    line([[r + 10, y + 17], [r + 12, y + 7]], '#b8321f', 2),
    [[CABINET.cold, 1, INK.cold], [CABINET.hot, -1, INK.hot]].map(([dx, k, color]) => [
      pipe('port', [[x + dx, y], [x + dx, y + 36]], color, 6), line([[x + dx + 3 * k, y + 7], [x + dx + 13 * k, y + 7]], INK.gray, 3), box(x + dx + 15 * k - 2, y + 3, 4, 8, INK.steel), valve('iv-valve', x + dx, y + 22, true)]));
}

/** x, y is the top left corner. name: the words under the display. */
export const cabinet = (x, y, index, name = `Heater ${index + 1}`) => [vents(x, y), body(x, y, name), ivKit(x, y + CABINET.height), nuts(x, y + CABINET.height)];

/** Words that are written once, at the first heater. */
export const ventNotes = (x, y) => [[54, 'air intake'], [170, 'exhaust']].map(([dx, what]) => [boldText(x + dx, y - 22, '2 in PVC', { size: 9 }), boldText(x + dx, y - 12, what, { size: 9 })]);
