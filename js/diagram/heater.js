// One tankless heater with its gas, vents, drain and the two water lines down to the mains.
import { COLOR, boldText, centered, line, middle, part, pipe, polygon, rect, text } from './svg.js';
import { badge, brass, flexLine, labelBox, pill, tee42, valveAcross, valveUpright } from './symbols.js';
import { HEATER, MAINS } from './layout.js';

const BOTTOM = HEATER.top + HEATER.height;
const DRAIN_END = 495;
// Brass between the IV kit and the flex line: [center y, width, height]
const UPPER_BRASS = [[271, 8, 10], [281, 14, 10], [291, 10, 10]];

const vents = (x) => [
  [32, 1, COLOR.cold], [92, -1, COLOR.note],
].map(([dx, turn, fill]) => part('vent',
  rect(x + dx - 8, 128, 16, 42, { stroke: COLOR.vent, w: 1.2 }),
  polygon([[x + dx, 146.3 + 7 * turn], [x + dx - 7, 146.3 - 7 * turn], [x + dx + 7, 146.3 - 7 * turn]], { fill })));

const body = (x) => part('heater',
  rect(x, HEATER.top, HEATER.width, HEATER.height, { fill: COLOR.heater, w: 2, r: 6 }),
  middle(x + 62, 199.8, 'Rinnai', { size: 15, bold: true }), middle(x + 62, 217, 'CX199IN', { size: 14, bold: true }),
  [[14, 'GAS', COLOR.gasText], [64, 'IN', COLOR.cold], [100, 'OUT', COLOR.hot]].map(([dx, name, fill]) => middle(x + dx, 238, name, { size: 10, bold: true, fill })));

const gas = (x) => part('gas',
  pipe('gas', [[x + 14, BOTTOM], [x + 14, 322]], COLOR.gas, 6), rect(x + 9, 320, 10, 6, { fill: COLOR.gas, w: 1.2 }),
  pipe('gas', [[x + 14, 295], [x - 30, 295]], COLOR.gas, 6), valveAcross(x - 10, 295));

/** The pieces both water lines share, heater to 1 in shutoff. */
const waterLineTop = (cx) => [
  UPPER_BRASS.map(([y, w, h]) => brass(cx, y, w, h)), flexLine(cx, 297, 75), brass(cx, 378, 10, 12), part('s1', valveUpright(cx, 394)),
];

const coldLine = (cx) => {
  const { heated, toHeaters } = MAINS;
  return [
    waterLineTop(cx), brass(cx, 409, 12, 10),
    pipe('to-heaters', [[cx, 414], [cx, heated - 10], { bump: 10, to: [cx, heated + 10] }, [cx, toHeaters]], COLOR.cold, 6),
    tee42(cx, toHeaters),
  ];
};

const hotLine = (cx) => [
  waterLineTop(cx), brass(cx, 410, 10, 12), part('bv', labelBox(cx, 429, 22, 24, 'BV', { size: 11 })), brass(cx, 447, 12, 10),
  pipe('heated', [[cx, 452], [cx, MAINS.heated]], COLOR.hot, 6), tee42(cx, MAINS.heated),
];

/** IV kit: both shutoffs and the heater's own relief valve with its drain. */
const ivKit = (x) => [
  pipe('relief', [[x + 117, 270], [x + 117, DRAIN_END]], COLOR.relief, 4),
  part('iv', line([[x + 102, 264], [x + 110, 264]], COLOR.brass, 4), centered(x + 117, 264, 14, 12, { fill: COLOR.brass, stroke: COLOR.fittingEdge, w: 1.2 }),
    valveUpright(x + 64, 256), valveUpright(x + 100, 256)),
];

const power = (x) => [
  line([[x + HEATER.width, 208], [x + 138, 208]], COLOR.power, 2), part('power', labelBox(x + 151, 208, 26, 20, '120V', { size: 9, r: 4 })),
];

export const heater = (x) => [
  vents(x), body(x), gas(x), pipe('condensate', [[x + 38, BOTTOM], [x + 38, DRAIN_END]], COLOR.drain, 4),
  coldLine(x + 64), hotLine(x + 100), ivKit(x), power(x),
];

/** Cable between two heaters that stand side by side. */
export const heaterLink = (x) => part('link13',
  line([[x + HEATER.width, 183], [x + 180, 183]], COLOR.black, 1.6, { 'stroke-dasharray': '4 3' }), badge(x + 152, 183, '13', 9));

/** Words that are written once, next to the first heater. */
export const heaterNotes = (x) => [
  text(x - 42, 142.5, 'Air in', { size: 12 }), text(x + 108, 142.5, 'Exhaust', { size: 12 }),
  boldText(x - 60, 284.5, 'Gas', { size: 12, fill: COLOR.gasText }), pill(x + 2, 394, '1 in S'),
  ['Drains, open', 'over floor drain'].map((value, i) => text(x + 30, 474.5 + 14 * i, value, { size: 11, fill: COLOR.drain, anchor: 'end' })),
];
