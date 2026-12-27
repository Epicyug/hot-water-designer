// Hot out and cold in: the pipes the units share, and the cold line of each unit.
import { boldText } from '../../svg.js';
import { cappedEnd } from '../main-lines.js';
import { INK, arrow, halo, labelBox, pipe, tee, valve } from '../shapes.js';
import { recirculation } from '../supply-side.js';
import { TANK } from '../tank-side.js';
import { mark, marks, pill, scaled, strong } from './marks.js';
import { REAR_END, TEE_45 } from './unit-tank.js';

const { hot, cold } = INK;
const SHARED = 7; // 1-1/2 in
const MAIN = 9; // 2 in
const FLOOR_LINE = TANK.rearPort;
const RECIRC = 1.15;

const rearStart = ({ cx, side }) => [cx + REAR_END * side, FLOOR_LINE];
const tee45 = ({ cx, side }) => [tee('tee45', cx + TEE_45 * side, FLOOR_LINE, 'up'), mark(cx + TEE_45 * side, FLOOR_LINE + 23, '45')];

/** One unit alone: everything on one level line at the rear port. */
export function oneSupply(unit) {
  const at = (dx) => unit.cx + dx;
  const y = FLOOR_LINE;
  return [
    scaled(at(275), y, RECIRC, recirculation(0, 0)), pipe('cold-in', [rearStart(unit), [at(436), y]], cold, SHARED), tee45(unit), tee('tee46', at(275), y, 'up'), mark(at(275), y + 23, '46'),
    labelBox('cv112', at(330), y, 34, 25, ['1-1/2', 'CV'], 9.5), valve('s112', at(386), y), pill(at(386), y + 21, '1-1/2 S'), arrow(at(440), y, 'left', cold, 11), strong(at(345), y + 46, ['Cold water in'], { size: 14, fill: cold }),
    arrow(unit.cx, 122, 'up', hot, 11), strong(unit.cx + 20, 128, ['Hot water out'], { size: 14, fill: hot }),
  ];
}

/** Main cold water from the top down to the tee at `main`: shutoff, check valve, tee 46 with the recirculating line. */
const mainCold = (x, main) => [
  scaled(x + 14 * RECIRC, main - 92, RECIRC, recirculation(0, 170, true)), pipe('city', [[x, main - 236], [x, main]], cold, SHARED), arrow(x, main - 236, 'down', cold, 13), strong(x + 18, main - 235, ['Cold water in'], { size: 15, fill: cold }),
  valve('s112', x, main - 198, true), pill(x - 38, main - 198, '1-1/2 S'), labelBox('cv112', x, main - 158, 34, 25, ['1-1/2', 'CV'], 9.5), tee('tee46', x, main - 92, 'right'), mark(x - 22, main - 92, '46'),
];

/** The cold pipe of one unit: from the rear port to its pipe up, elbow 21, and up to `main`. */
const coldRiser = (unit, x, main) => [pipe('cold-in', [rearStart(unit), [x, FLOOR_LINE], [x, main]], cold, SHARED), tee45(unit), mark(x - 21 * unit.side, FLOOR_LINE + 20, '21')];

export const TWO = Object.freeze({ hot: -9, cold: -53 });
/** Two units join at one tee in the exact middle of the hot line, and one in the exact middle of the cold line. */
export function twoSupply({ units, risers, hotTee, coldTee }) {
  const { hot: h, cold: c } = TWO;
  const corners = [[1, 0], [-1, 1]];
  return [
    units.map((unit, i) => [
      pipe('cold-in', [rearStart(unit), [risers[i], FLOOR_LINE], [risers[i], c], [coldTee, c]], cold, SHARED), tee45(unit), valve('s112', unit.cx + 262 * unit.side, FLOOR_LINE), pill(unit.cx + 262 * unit.side, FLOOR_LINE - 20, '1-1/2 S'),
      arrow(risers[i], 330, 'down', cold, 11), marks([[risers[i] + 21 * unit.side * -1, c + 20, '21'], [risers[i] - 21 * unit.side, FLOOR_LINE + 20, '21']]),
    ]),
    halo([[hotTee, c - 10], [hotTee, c + 10]]),
    corners.map(([toward, i]) => [pipe('hot-out', [[units[i].cx, 40], [units[i].cx, h], [hotTee, h]], hot, SHARED), arrow(units[i].cx + 300 * toward, h, toward > 0 ? 'right' : 'left', hot, 11), mark(units[i].cx + 21 * toward, h + 20, '21')]),
    [[-1, 'left'], [1, 'right']].map(([k, way]) => arrow(coldTee + 330 * k, c, way, cold, 11)),
    pipe('hot-out', [[hotTee, h], [hotTee, c - 86]], hot, SHARED), tee('tee69', hotTee, h, 'up', 1.2), mark(hotTee, h + 20, '69'), arrow(hotTee, c - 92, 'up', hot, 13),
    strong(hotTee - 18, c - 82, ['Hot water out'], { size: 15, fill: hot, anchor: 'end' }), strong(hotTee - 18, c - 65, ['same pipe length from each unit'], { size: 11, fill: hot, anchor: 'end' }),
    mainCold(coldTee, c), tee('tee69', coldTee, c, 'up', 1.2), mark(coldTee, c + 20, '69'), boldText(coldTee + 250, c - 13, 'same pipe length to each unit', { size: 11, fill: cold }),
  ];
}

export const ROW = Object.freeze({ hot: -8, cold: -62 });
/** Three or four units on two 2 in mains. Cold comes in at the left end and hot leaves at the right end: first in, last out. */
export function rowSupply({ units, risers, city, coldCaps, hotCap, out }) {
  const { hot: h, cold: c } = ROW;
  return [
    pipe('hot-out', [[hotCap, h], [out, h]], hot, MAIN), pipe('cold-in', [[coldCaps[0], c], [coldCaps[1], c]], cold, MAIN), cappedEnd(hotCap, h, -1), cappedEnd(coldCaps[0], c, -1), cappedEnd(coldCaps[1], c, 1),
    marks([[hotCap - 24, h, '14'], [coldCaps[0] - 24, c, '14'], [coldCaps[1] + 24, c, '14']]), arrow(out + 6, h, 'right', hot, 14), strong(out + 40, h + 26, ['Hot water out'], { size: 15, fill: hot, anchor: 'end' }),
    units.map((unit, i) => [
      halo([[risers[i], h - 10], [risers[i], h + 10]]), coldRiser(unit, risers[i], c), valve('s112', risers[i], 400, true), pill(risers[i] - 36 * unit.side, 400, '1-1/2 S'), arrow(risers[i], 200, 'down', cold, 11),
      tee('tee41', risers[i], c, 'down', 1.2), tee('tee41', unit.cx, h, 'down', 1.2), marks([[risers[i], c - 22, '41'], [unit.cx, h - 22, '41']]), arrow(unit.cx + 150, h, 'right', hot, 11), unit.cx + 40 < coldCaps[1] ? arrow(unit.cx + 40, c, 'right', cold, 11) : '',
    ]),
    mainCold(city, c), tee('tee41', city, c, 'up', 1.2), mark(city, c + 22, '41'),
    strong(units[0].cx + 22, h - 13, ['Hot out main, 2 in'], { size: 12, fill: hot }), strong(units[0].cx + 22, c - 13, ['Cold in main, 2 in'], { size: 12, fill: cold }),
    strong((risers[0] + risers[1]) / 2 + 60, c - 30, ['hot and cold together: same pipe length for every unit'], { size: 15, anchor: 'middle' }),
  ];
}
