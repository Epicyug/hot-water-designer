// The heater of one unit, and the 1 in lines between it and its own tank: hot above, cold with the pump below.
import { line, middle } from '../../svg.js';
import { CABINET, cabinet, ventNotes } from '../cabinet.js';
import { PAIR, drain, flexTo, gasLines, ivPills } from '../pair.js';
import { INK, arrow, copper, flangedPump, halo, labelBox, valve } from '../shapes.js';
import { TANK } from '../tank-side.js';
import { away, mark, marks, pill, strong, words } from './marks.js';

const { hot, cold } = INK;
const FLEX_TOP = 257;
const [HOT, COLD] = [TANK.middlePort, TANK.lowPort];
const INTO_PORT = 72; // from the middle of the tank to inside its adapter
const PUMP_REACH = 56; // from the middle of the pump to the end of its adapters
const AQUASTAT = { dx: 116, y: 466 };

/** x of the pipes and the pump of a unit. */
function linesOf({ heater, side, reach, cx }) {
  const [coldX, hotX] = [heater + CABINET.cold, heater + CABINET.hot];
  const pump = cx - side * (reach * 0.32 + 72);
  return {
    coldX, hotX, pump, toTank: side > 0 ? 'right' : 'left', toHeater: side > 0 ? 'left' : 'right', check: (coldX + 8 * side + pump - PUMP_REACH * side) / 2,
    stop: side > 0 ? hotX + 36 : coldX + 72 * side,
  };
}

const hotLine = ({ cx, side, first }, { hotX, stop, toTank }) => [
  copper('loop-hot', [[hotX, HOT - 19], [hotX, HOT], [cx - INTO_PORT * side, HOT]], hot), valve('s1', stop, HOT), arrow(cx - 108 * side, HOT, toTank, hot), pill(stop, HOT + 19, '1 in S'), mark(hotX - 20 * side, HOT + 4, '28'),
  first ? strong(cx - 166 * side, HOT - 9, ['1 in copper'], { fill: INK.copper, ...away(side) }) : '',
];

const coldLine = ({ cx, side, first }, { coldX, pump, check, toHeater }) => [
  copper('loop-cold', [[cx - INTO_PORT * side, COLD], [coldX, COLD], [coldX, COLD - 19]], cold), flangedPump(pump, COLD, 20, cold, { pump: 'pump', shutoff: 'fs1', press: 'adapter27', side: toHeater }), labelBox('cv1', check, COLD, 36, 18, ['1 in CV']),
  marks([[pump - 50, COLD + 22, '27'], [pump + 50, COLD + 22, '27'], [coldX - 20 * side, COLD + 4, '28'], [pump - (first ? 66 : 0), COLD + 46, 'P']]),
  pill(pump - side * (first ? 62 : 44), COLD - 39, first ? '1 inch FS (1 pair)' : '1 inch FS'), first ? middle(pump, COLD + 49, 'bronze pump, 1/6 HP', { size: 10, bold: true }) : '',
];

/** The cold flex line hangs in front of the hot line. */
const flexes = ({ side, first }, { coldX, hotX }) => {
  const out = coldX - 20 * side;
  return [
    halo([[hotX, FLEX_TOP], [hotX, HOT - 34]]), flexTo(hotX, HOT - 30), marks([[hotX + 20, 325, '23'], [hotX + 20, HOT - 26, '6']]),
    halo([[coldX, FLEX_TOP], [coldX, COLD - 34]]), flexTo(coldX, COLD - 30), marks([[out, 470, '23'], [out, COLD - 26, '6']]), arrow(coldX, 495, 'up', cold),
    first ? [strong(hotX + 34, 322, ['3/4 stainless', 'flex line']), strong(hotX + 34, HOT - 35, ['1 in press x', '3/4 male']), words(coldX + 14 * side, 494, ['cooler water', 'to heater'], { size: 10.5, fill: cold, ...away(side) })] : '',
  ];
};

/** Black wire to the well of its own tank, orange wire to its own pump. */
const aquastat = ({ cx, side }, { pump }) => {
  const [x, y] = [cx - AQUASTAT.dx * side, AQUASTAT.y];
  return [
    line([[x - 22 * side, y + 7], [pump, y + 7], [pump, COLD - 20]], INK.wire, 2, { 'data-line': 'wire' }), line([[x + 14 * side, y + 14], [x + 14 * side, TANK.well], [cx - 48 * side, TANK.well]], INK.black, 1.5, { 'data-line': 'wire' }),
    labelBox('aquastat5', x, y, 44, 28, ['Aquastat'], 9), mark(x, y - 25, '5'),
  ];
};

const notes = ({ heater }) => [
  ventNotes(heater, PAIR.top), words(heater + 7, 245, ['gas', 'shutoff'], { size: 9.5, step: 10, anchor: 'end' }), strong(heater + CABINET.drain - 7, 319, ['Condensate', 'drain pipe'], { fill: INK.drain, anchor: 'end' }),
];

/** Gas from the top at x = gas, to one heater or split between two. */
export const gasSupply = (units, gas) => [
  gasLines({ gases: units.map(({ heater }) => heater + CABINET.gas), gas, two: units.length === 2 }), units[0].first ? middle(gas, 37, 'Gas supply', { size: 11, bold: true }) : '',
];

export const unitHeater = (unit) => {
  const { heater, index, first, ivNote } = unit;
  const at = linesOf(unit);
  return [
    hotLine(unit, at), coldLine(unit, at), drain(heater + CABINET.drain), flexes(unit, at), cabinet(heater, PAIR.top, index, `Unit ${index + 1}`), ivPills({ colds: [at.coldX], hots: [at.hotX] }), aquastat(unit, at), first ? notes(unit) : '',
    ivNote ? words(heater + CABINET.hot + 38, 251, ['IV kit with', 'relief valve'], { size: 9.5, step: 10 }) : '',
  ];
};
