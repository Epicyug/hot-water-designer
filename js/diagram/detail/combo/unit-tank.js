// The tank of one unit with its ports, relief valve and the pipes that leave it. `side` mirrors the piping; words are never mirrored.
import { line, part, rect } from '../../svg.js';
import { INK, adapter, box, copper, dielectricStack, frontPort, pipe, valve } from '../shapes.js';
import { expansionTank } from '../supply-side.js';
import { TANK, body, drainValve } from '../tank-side.js';
import { away, mark, marks, pill, scaled, strong, words } from './marks.js';

export const TEE_45 = 190;
/** Where the 1-1/2 in copper starts, outward from the middle of the tank and up from its top. */
export const REAR_END = TANK.half + 62;
export const TOP = Object.freeze({ copper: 206, shutoff: 178 });
const { hot, brass } = INK;

const sideBox = (cx, side, from, width, y, height, style) => box(side > 0 ? cx + from : cx - from - width, y, width, height, ...style);

/** The pieces at the two front ports of a unit's own tank. The shared tanks have bigger ones: see numbersFor. */
const UNIT_PORT = Object.freeze({ press: '27', coupling: '3', size: '1' });
/** Nipple 1, a coupling and a press adapter in front of the tank, toward the heater. A 2 in pipe needs no coupling. */
const loopPort = ({ cx, side }, y, { press, coupling, size }) => {
  const half = size === '1' ? 10 : 11;
  return [
    part(`coupling${coupling ?? ''}`, coupling ? [sideBox(cx, side, -52, 45, y - 8, 16, [brass, 0, 1.3]), sideBox(cx, side, -64, 12, y - half, 2 * half, [brass, 0, 1.3])] : sideBox(cx, side, -64, 57, y - 8, 16, [brass, 0, 1.3])),
    adapter(`adapter${press}`, cx - 64 * side, y, side > 0 ? 'left' : 'right', size === '1' ? 1 : 1.2), frontPort('port-end', cx, y), marks([[cx + 23 * side, y, '1'], ...(coupling ? [[cx + 45 * side, y, coupling]] : [])]),
  ];
};

const smallPorts = ({ cx, side }, wellWords) => {
  const [low, well] = [TANK.rearPort, TANK.well];
  return [
    frontPort('cap4', cx, low, 10, true), marks([[cx + 23 * side, low, '1'], [cx + 45 * side, low, '4'], [cx - 63 * side, low + 6, '18'], [cx - 42 * side, well - 18, '8']]),
    drainValve(cx - 42 * side, low), frontPort('well8', cx - 42 * side, well, 6.5), wellWords ? words(cx - 31 * side, well + 3, [wellWords], { size: 9.5, ...away(side) }) : '',
    part('knob', sideBox(cx, side, 41, 12, TANK.top - 7, 7, [INK.steel, 1])), part('pan11', rect(cx - TANK.half - 6, TANK.floor, 2 * TANK.half + 12, 5, { fill: INK.steel, w: 1 })), mark(cx, TANK.floor + 18, '11'),
  ];
};

/** The top of the tank: 1, 2, 9, 10, 1-1/2 in copper and the hot shutoff. The pipe goes up to `end`. */
const hotOut = ({ cx, side, first }, end) => {
  const [inner, outer] = [cx - 28 * side, cx + 18 * side];
  return [
    pipe('hot-out', [[cx, TANK.top], [cx, end]], hot, 7), copper('hot-copper', [[cx, TOP.copper], [cx, 188]], hot), dielectricStack(cx, TANK.top, 'up'), valve('s112', cx, TOP.shutoff, true),
    marks([[inner, 260, '1'], [inner, 239, '2'], [inner, 218, '9'], [inner, 197, '10']]), pill(cx - 38 * side, 174, '1-1/2 S'),
    first ? [words(outer, 181, ['1-1/2 shutoff'], away(side)), strong(outer, 199, ['1-1/2 copper'], { fill: INK.copper, ...away(side) }), words(outer, 217, ['dielectric union', '1-1/2 x 3 nipple', '2 x 1-1/2 coupling'], { step: 16, ...away(side) })] : '',
  ];
};

const relief = ({ cx, side, first }) => {
  const y = TANK.reliefPort;
  const at = (dx) => cx + dx * side;
  return [
    pipe('relief', [[at(100), y], [at(140), y], [at(140), 553]], INK.gray, 5), sideBox(cx, side, 60, 32, y - 6, 12, [brass, 1, 1.3]), frontPort('relief-port', at(60), y, 9.5),
    part('relief7', sideBox(cx, side, 92, 26, y - 13, 26, [INK.steel, 2, 1.3])), adapter('adapter27', at(118), y, side > 0 ? 'right' : 'left'),
    marks([[at(105), y - 25, '7'], [at(122), y + 27, '27'], [at(157), y, '28']]),
    first ? [words(at(119), y - 23, ['1 in relief valve'], away(side)), strong(at(149), y + 38, ['relief', 'drain', 'pipe'], away(side))] : '',
  ];
};

const rearPort = ({ cx, side, first }) => {
  const y = TANK.rearPort;
  const at = (dx) => cx + (TANK.half + dx) * side;
  return [
    dielectricStack(cx + TANK.half * side, y, side > 0 ? 'right' : 'left'), marks([[at(11), y - 22, '1'], [at(32), y - 22, '2'], [at(53), y - 22, '9'], [at(74), y - 22, '10']]),
    first ? words(at(12), y + 19, ['rear port'], { size: 9.5, fill: INK.gray, ...away(side) }) : '',
  ];
};

const expansion = ({ cx, side, first }) => {
  const x = cx + TEE_45 * side;
  return [scaled(x, TANK.rearPort, 1.15, expansionTank(0, 0, { words: false, side })), first ? [strong(x, 456, ['Expansion tank'], { anchor: 'middle' }), words(x, 468, ['stands on the floor'], { anchor: 'middle' })] : ''];
};

/** The tank with everything but its expansion tank. end: how far up the hot pipe goes. name: "Unit 1", or nothing. */
export const tankBody = (unit, end, { name, port = UNIT_PORT, wellWords }) => {
  const { cx, side, first } = unit;
  return [
    hotOut(unit, end), body(cx, name), loopPort(unit, TANK.middlePort, port), loopPort(unit, TANK.lowPort, port), marks([[cx - 74 * side, TANK.middlePort - 22, port.press], [cx - 74 * side, TANK.lowPort + 21, port.press]]),
    first ? words(cx - 62 * side, TANK.middlePort + 20, ['2 x 4 nipple', ...(port.coupling ? [`2 x ${port.size} coupling`] : [])], { size: 9.5, ...away(side) }) : '',
    smallPorts(unit, wellWords), relief(unit), rearPort(unit),
  ];
};
export const unitTank = (unit, end) => [tankBody(unit, end, { name: `Unit ${unit.index + 1}`, wellWords: unit.first ? 'aquastat well' : null }), expansion(unit)];

/** Floor line from under the heater to just past the drain pipe. */
export const unitFloor = ({ cx, side, first }) => [
  line([[cx - 330 * side, TANK.floor], [cx + 162 * side, TANK.floor]], INK.gray, 1.5, { 'data-part': 'floor' }), first ? words(cx - 330 * side, TANK.floor + 14, ['Floor / drain'], { fill: INK.gray, ...away(side) }) : '',
];
