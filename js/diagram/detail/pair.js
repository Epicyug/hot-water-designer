// One or two heaters on one pump, and everything under them: gas from the top, flex lines, and the 1 in lines that meet in the exact middle.
import { boldText, line, middle, part, text } from '../svg.js';
import { CABINET, cabinet, ventNotes } from './cabinet.js';
import { INK, adapter, arrow, box, copper, flexLine, gasPipes, halo, pill, pipe, tag, tags, tee, valve } from './shapes.js';

export const PAIR = Object.freeze({ pitch: 302, top: 86, gasTop: 45, gasHeader: 271, hot: 341, cold: 383, down: 407 });
const BOTTOM = PAIR.top + CABINET.height;
const FLEX_TOP = 257;
const LINK_Y = 205;
/** Distance from a corner to its shutoff. */
const TO_SHUTOFF = 29;
const { hot, cold } = INK;

/** low: height of the cold line. x of every pipe of a group, from the left side of its first heater. A lone heater keeps the places of a pair. */
export function pairPlaces(left, size = 2, low = PAIR.cold) {
  const at = (dx) => [left + dx, left + PAIR.pitch + dx].slice(0, size);
  const mid = (dx) => left + dx + PAIR.pitch / 2;
  return {
    low, two: size === 2, lefts: at(0), gases: at(CABINET.gas), drains: at(CABINET.drain), colds: at(CABINET.cold), hots: at(CABINET.hot),
    coldTee: mid(CABINET.cold), hotTee: mid(CABINET.hot), gas: left + (PAIR.pitch + CABINET.width) / 2,
  };
}

export const gasLines = ({ gases, gas, two }) => [
  gasPipes([[[[gas, PAIR.gasTop], [gas, PAIR.gasHeader], ...(two ? [] : [[gases[0], PAIR.gasHeader]])], 9], ...(two ? [[[[gases[0], PAIR.gasHeader], [gases[1], PAIR.gasHeader]], 7]] : []), ...gases.map((x) => [[[x, BOTTOM], [x, 293]], 7])]),
  gases.map((x) => [box(x - 5, 292, 10, 5, INK.gas), valve('gas30', x, 247, true), tag(x + 17, 247, '30')]), arrow(gas, 105, 'down', INK.black),
];

export const drain = (x) => [halo([[x, 263], [x, 279]], 10), pipe('condensate', [[x, BOTTOM], [x, 321]], INK.drain, 4), tag(x + 13.5, 309, '39')];

export const flexTo = (x, bottom) => [flexLine(x, FLEX_TOP, bottom), adapter('adapter6', x, bottom + 4, 'down')];

/** Hot line above. The cold flex line of the second heater hangs in front of it. */
const hotLine = ({ hots: [a, b], hotTee: t, two }) => {
  const y = PAIR.hot;
  return [
    copper('loop-hot', [[a, y - 18], [a, y], [t, y]], hot), valve('s1', a + TO_SHUTOFF, y), arrow(t - 54, y, 'right', hot), pill(a + TO_SHUTOFF, y + 18, '1 in S'), tags([[a - 1, y + 18, '28'], two ? [t, y - 18, '54'] : [t + 19, y, '28']]),
    two ? [copper('loop-hot', [[b, y - 18], [b, y], [t, y]], hot), valve('s1', b - TO_SHUTOFF, y), arrow(b - 62, y, 'left', hot), pill(b - TO_SHUTOFF, y + 18, '1 in S'), tag(b + 19, y, '28')] : '',
  ];
};

const coldLine = ({ colds: [a, b], coldTee: t, two, low: y }) => {
  return [
    copper('loop-cold', [[a, y - 20], [a, y], [t, y]], cold), valve('s1', a + TO_SHUTOFF, y), arrow(t - 61, y, 'left', cold), pill(a + TO_SHUTOFF, y + 18, '1 in S'), tags([[a - 19, y, '28'], [t, y - 18, two ? '54' : '28']]),
    two ? [copper('loop-cold', [[b, y - 20], [b, y], [t, y]], cold), valve('s1', b - TO_SHUTOFF, y), arrow(t + 49, y, 'right', cold), pill(b - TO_SHUTOFF, y - 18, '1 in S'), tag(b + 19, y, '28')] : '',
  ];
};

const flexes = ({ colds, hots, low }) => [
  colds.map((x) => [halo([[x, FLEX_TOP], [x, low - 32]]), flexTo(x, low - 30), tags([[x + 19, 305, '23'], [x + 19, low - 22, '6']])]),
  hots.map((x) => [halo([[x, FLEX_TOP], [x, 309]]), flexTo(x, 311), tags([[x + 19, 298, '23'], [x + 19, 321, '6']])]),
];

/** Cable from the right side of one heater to the next one. */
export const link = (left, to, y = LINK_Y) => part('link13', line([[left + CABINET.width, y], [to, y]], INK.black, 1.5, { 'stroke-dasharray': '4 3' }), tag(left + CABINET.width + 19, y, '13'));
/** The other end of a cable that comes from the row above. */
export const linkEnd = (from, to) => line([[from, LINK_Y], [to, LINK_Y]], INK.black, 1.5, { 'stroke-dasharray': '4 3' });

/** Where two heaters meet there is a tee. A lone heater has a plain corner, so its line overlaps the one before it. */
const corner = ({ two }, x, y) => (two ? [[x, y]] : [[x - 12, y], [x, y]]);
const join = ({ two }, x, y) => (two ? tee('tee54', x, y, 'down') : '');

/** From the middle of the hot line down, in front of the cold line. `path` is where it goes below that. */
export const hotDown = (P, path) => [
  P.two ? halo([[P.hotTee, P.low - 10], [P.hotTee, P.low + 10]]) : '', copper('heated', [...corner(P, P.hotTee, PAIR.hot), ...path], hot), join(P, P.hotTee, PAIR.hot),
];
/** From the pump up to the middle of the cold line. */
export const coldUp = (P, path) => [copper('pump', [...path, ...corner(P, P.coldTee, P.low).reverse()], cold), join(P, P.coldTee, P.low)];

/** One tank: the hot line goes there by itself. */
export const hotToTank = (P, end) => {
  const [x, y] = [P.hotTee, PAIR.down];
  return [hotDown(P, [[x, y], [end, y]]), tag(x, y + 18, '28'), arrow((x + end) / 2, y, 'right', hot), middle((x + end) / 2 + 70, y - 11, 'hot water to tank', { size: 9.5, fill: hot })];
};
/** One tank: from the pump line at height y up to the cold line. */
export const coldFromPump = (P, start, y) => {
  const x = P.coldTee;
  return [
    coldUp(P, [[start, y], [x, y]]), tag(x - 19, y, '28'), arrow(x, 475, 'up', cold), text(x + 13, 478, P.two ? 'cooler water to both heaters' : 'cooler water to the heater', { size: 9.5, fill: cold }),
    P.two ? boldText(x + 13, 491, 'same pipe length to each heater', { size: 9.5, fill: cold }) : '',
  ];
};

export const gasLabel = ({ gas }) => middle(gas, 38, 'Gas supply', { size: 10.5, bold: true });

/** Words that are written once, at the first group. adapter: the name of adapter 6, on two lines where a page is crowded. */
export const pairNotes = ({ lefts, gases, drains, hots, colds, gas, two, low }, adapter = ['1 in press x 3/4 male adapter']) => {
  const last = hots.at(-1);
  return [
    ventNotes(lefts[0], PAIR.top),
    ['gas', 'shutoff'].map((value, i) => text(gases[0] - 11, 245 + 9 * i, value, { size: 8.5, anchor: 'end' })),
    ['Condensate', 'drain pipe'].map((value, i) => boldText(drains[0] - 7, 318 + 11 * i, value, { size: 9, fill: INK.drain, anchor: 'end' })),
    boldText(hots[0] + 48, PAIR.hot - 9, '1 in copper', { size: 9, fill: INK.copper }), boldText(colds[0] + 54, low + 21, '1 in copper', { size: 9, fill: INK.copper }),
    boldText(last + 32, 301, '3/4 stainless flex line', { size: 9 }), adapter.map((value, i) => boldText(last + 32, (two ? 324 : 318) + 10 * i, value, { size: 8.5 })),
    two ? boldText(last - 5, 362, '1 in shutoff', { size: 8.5 }) : boldText(colds[0] + 54, low + 32, '1 in shutoff', { size: 8.5 }),
    text(two ? last + 46 : gas + 12, 243, 'IV kit with relief valve', { size: 8.5 }),
  ];
};
export const ivPills = ({ colds, hots }) => [...colds.map((x) => x + 19), ...hots.map((x) => x - 19)].map((x) => pill(x, 244, 'IV'));

export const pair = (P, first) => [
  P.two ? link(P.lefts[0], P.lefts[1]) : '', gasLines(P), hotLine(P), coldLine(P), P.drains.map(drain), flexes(P), P.lefts.map((x, i) => cabinet(x, PAIR.top, first + i)), ivPills(P),
];
