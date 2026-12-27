// The storage tank with its ports, the pump line and the aquastat.
import { boldText, circle, el, line, middle, part, polygon, rect, text } from '../svg.js';
import { INK, adapter, arrow, box, copper, dielectricStack, flangedPump, frontPort, halo, labelBox, pill, pipe, tag, tags, tee, valve } from './shapes.js';

const HALF = 86.7;
export const TANK = Object.freeze({ half: HALF, top: 271, floor: 637, middlePort: 407, lowPort: 572, rearPort: 613, reliefPort: 317, well: 548.5, intoPort: -72 });
const { hot, cold } = INK;

/** unit: a second name under "Storage tank", for Individual Combo. */
export const body = (cx, unit) => part('tank', rect(cx - HALF, TANK.top, 2 * HALF, TANK.floor - TANK.top, { fill: INK.tank, w: 2 }),
  [TANK.top + 6, TANK.floor - 6].map((y) => line([[cx - HALF, y], [cx + HALF, y]], INK.black, 1)), middle(cx, 483, 'Storage tank', { size: 15, bold: true }), unit ? middle(cx, 502, unit, { size: 14, bold: true, fill: INK.cold }) : '');

const DIRECT_PORT = { press: '27', coupling: '3', size: '1' };
/** Adapter, coupling and nipple in front of the tank. A 2 in pipe needs no coupling: its adapter screws onto the nipple. The pipe ends inside the adapter. */
const loopPort = (cx, y, { press, coupling, size }, words) => {
  const half = size === '1' ? 10 : 11;
  const brass = coupling ? [box(cx - 52, y - 8, 45, 16, INK.brass, 0, 1.3), box(cx - 64, y - half, 12, 2 * half, INK.brass, 0, 1.3)] : box(cx - 64, y - 8, 57, 16, INK.brass, 0, 1.3);
  return [
    part('front-port', brass), adapter(`adapter${press}`, cx - 64, y, 'left', size === '1' ? 1 : 1.2), frontPort('port-end', cx, y),
    tags([[cx + 21, y, '1'], ...(coupling ? [[cx + 40, y, coupling]] : [])]), (words ? ['2 x 4 nipple', ...(coupling ? [`2 x ${size} coupling`] : [])] : []).map((value, i) => text(cx - 64, y + 19.5 + 8.7 * i, value, { size: 8 })),
  ];
};

export const drainValve = (x, y) => part('drain18', polygon([[x - 3.9, y], [x - 2.9, y + 7], [x + 2.9, y + 7], [x + 3.9, y]], { fill: INK.brass, stroke: INK.black, w: 0.8 }),
  box(x - 3.9, y + 7, 7.8, 5, INK.brass, 0.4, 0.8), line([[x - 3.9, y + 9.5], [x + 3.9, y + 9.5]], INK.black, 0.5), circle(x, y, 4.9, { fill: INK.brass, w: 0.8 }), rect(x - 3, y - 0.7, 6, 1.4, { fill: INK.black, w: 0 }));

const smallPorts = (cx, words) => [
  frontPort('cap4', cx, TANK.rearPort, 10, true), tags([[cx + 21, TANK.rearPort, '1'], [cx + 40, TANK.rearPort, '4']]),
  drainValve(cx - 42, TANK.rearPort), tag(cx - 60, TANK.rearPort + 4, '18'),
  frontPort('well8', cx - 42, TANK.well, 6.5), tag(cx - 42, TANK.well - 17, '8'), text(cx - 31, TANK.well + 3, words ? 'aquastat well' : 'spare well', { size: 8.5 }),
  part('knob', box(cx + 41, TANK.top - 7, 12, 7, INK.steel, 1)), part('pan11', rect(cx - HALF - 6, TANK.floor, 2 * HALF + 12, 5, { fill: INK.steel, w: 1 })), tag(cx, TANK.floor + 16, '11'),
];

/** Top of the tank up to the hot out main at height `main`. */
const hotOut = (cx, main, words) => [
  halo([[cx, main + 8], [cx, 169]], 15), pipe('hot-out', [[cx, TANK.top], [cx, main]], hot), copper('hot-copper', [[cx, 206], [cx, 188]], hot), dielectricStack(cx, TANK.top, 'up'), valve('s112', cx, 178, true),
  tee('tee41', cx, main, 'down', 1.2), tags([[cx - 24, 261, '1'], [cx - 24, 242, '2'], [cx - 24, 223, '9'], [cx - 24, 204, '10'], [cx, main - 20, '41']]), pill(cx - 32, 178, '1-1/2 S'),
  words ? [text(cx + 15, 181, '1-1/2 shutoff', { size: 8.5 }), boldText(cx + 15, 198, '1-1/2 copper', { size: 9, fill: INK.copper }), text(cx + 15, 215, 'dielectric union', { size: 8.5 }), text(cx + 15, 233, '1-1/2 x 3 nipple', { size: 8.5 })] : '',
];

/** btu: what the valve must cover, written at a single tank. */
const relief = (cx, { btu, words }) => {
  const [x, y] = [cx + 60, TANK.reliefPort];
  const down = x + (btu ? 80 : 76);
  return [pipe('relief', [[x + 40, y], [down, y], [down, 553]], INK.gray, 5), box(x, y - 6, 32, 12, INK.brass, 1, 1.3), frontPort('relief-port', x, y, 9.5),
    part('relief7', box(x + 32, y - 13, 26, 26, INK.steel, 2, 1.3)), adapter('adapter27', x + 58, y, 'right'), tag(x + 45, y - 23, '7'),
    btu ? [text(x + 57, y - 27, '1 in relief valve, must be', { size: 8.5 }), text(x + 57, y - 17, `rated ${btu} BTU or more`, { size: 8.5 }), tags([[x + 97, y + 5, '27'], [x + 116, y + 5, '28']]), boldText(x + 89, y + 29, 'relief drain pipe', { size: 9 })]
      : [tags([[down + 17, y - 6, '27'], [down + 17, y + 13, '28']]), words ? [text(x + 57, y - 20, '1 in relief valve', { size: 8.5 }), ['relief', 'drain', 'pipe'].map((value, i) => boldText(down + 9, y + 38 + 10 * i, value, { size: 9 }))] : '']];
};

const rearPort = (cx, words) => {
  const [x, y] = [cx + HALF, TANK.rearPort];
  return [dielectricStack(x, y, 'right'), tags([[x + 12, y - 20, '1'], [x + 31, y - 20, '2'], [x + 50, y - 20, '9'], [x + 69, y - 20, '10']]),
    words ? [text(x + 3, y - 43, '2 x 1-1/2 coupling', { size: 8 }), text(x + 3, y - 33, 'dielectric union', { size: 8 }), text(x + 11, y + 19, 'rear port', { size: 8.5, fill: INK.gray })] : ''];
};

/** Rear port of the tank up to the cold main at height `main`. */
export const coldIn = (cx, drop, main) => [
  halo([[drop, main + 8], [drop, 169]], 15), pipe('cold-in', [[cx + HALF + 62, TANK.rearPort], [drop, TANK.rearPort], [drop, main]], cold), valve('s112', drop, 540, true), pill(drop - 30, 540, '1-1/2 S'),
  arrow(drop, 400, 'down', cold), tag(drop, TANK.rearPort + 17, '21'), tee('tee41', drop, main, 'down', 1.2), tag(drop, main - 20, '41'),
];

/** port: the numbers and size of the tank pipes, when the tank is on the mains. words: true for the first tank only. btu: only for a single tank with its own 1 in lines. main: height of the hot out main. */
export const tank = (cx, { port = DIRECT_PORT, words, btu, main }) => [
  body(cx), loopPort(cx, TANK.middlePort, port, words), loopPort(cx, TANK.lowPort, port, words),
  tags([[cx - 74, TANK.middlePort - 19, port.press], [cx - 75, TANK.lowPort + 18, port.press]]), smallPorts(cx, words), hotOut(cx, main, words), relief(cx, { btu, words }), rearPort(cx, words),
];

export const pump = (x, y, two) => [
  flangedPump(x, y, 20, cold, { pump: 'pump', shutoff: 'fs1', press: 'adapter27' }), labelBox('cv1', x - 131, y, 36, 18, ['1 in CV']), arrow(x - 225, y, 'left', cold),
  tags([[x - 50, y + 18, '27'], [x + 50, y + 18, '27'], [x - 86, y + 47, 'P']]), pill(x - 61, y - 40, '1 inch FS (1 pair)', 10),
  ['bronze pump, 1/6 HP', ...(two ? ['one pump for both heaters'] : [])].map((value, i) => middle(x - 11, y + 45 + 10 * i, value, { size: 9, bold: true })),
];

/** Box beside tank 1: a black wire to the well, an orange one to the pump. */
export function aquastat(cx, pumpX) {
  const [x, y] = [cx - 116, 452];
  return [
    line([[x - 22, y + 7], [pumpX, y + 7], [pumpX, TANK.lowPort - 20]], INK.wire, 2, { 'data-line': 'wire' }), line([[x + 14, y + 14], [x + 14, TANK.well], [cx - 48, TANK.well]], INK.black, 1.5, { 'data-line': 'wire' }),
    labelBox('aquastat5', x, y, 44, 28, ['Aquastat'], 8.5), tag(x, y - 25, '5'),
  ];
}

export const floor = (from, to) => [el('path', { d: `M${from} ${TANK.floor}L${to} ${TANK.floor}`, stroke: INK.gray, 'stroke-width': 1.5, 'data-part': 'floor' }), text(to, TANK.floor + 13, 'Floor / drain', { size: 9, fill: INK.gray, anchor: 'end' })];
