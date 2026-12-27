// The heater mains: one loop of four runs under the floor line. Tank water leaves the tanks to the left, turns, passes the
// pumps from left to right, comes out of the heaters, turns at the right end and goes back to the tanks from right to left.
// So the first pump to get water is the last one to give it back, and the same for the tanks: everybody has the same length.
import { boldText, circle, middle, part } from '../svg.js';
import { cappedEnd } from './main-lines.js';
import { coldUp, hotDown } from './pair.js';
import { INK, arrow, copper, flangedPump, halo, labelBox, pill, pipe, tag, tags, tee, valve } from './shapes.js';
import { TANK } from './tank-side.js';

/** Heights of the four runs, in the row of the tanks. */
export const RUN = Object.freeze({ fromTanks: 712, toPumps: 764, fromPumps: 816, toTanks: 868 });
export const PUMP = Object.freeze({ cv: 55, center: 193, y: 572 }); // from the cold tee
export const LOOP_END = 892;
const LEVELS = Object.values(RUN);
/** Bigger pipe is drawn thicker. */
const MAIN_WIDTH = { 2: 8, '2-1/2': 10, 3: 12 };
const TANK_PIPE_WIDTH = { '1-1/2': 12, 2: 14.4 };
const CAP = 50;
const SHORT_CAP = 32;
const CAP_TAG = 72;
const { hot, cold } = INK;

/** A letter where a pipe goes on in the other row. */
const goesOn = (x, y, letter, color) => part('goes-on', circle(x, y, 9, { stroke: color, w: 2 }), middle(x, y + 3.8, letter, { size: 11, bold: true, fill: color }));
/** White gaps where a pipe at x passes in front of the runs above its own. */
const gaps = (x, end, width, others = []) => [...LEVELS, ...others].filter((y) => y < end - 1).map((y) => halo([[x, y - 11], [x, y + 11]], width + 8));
const capEnd = (x, y, side, cap, reach = CAP) => [cappedEnd(x + reach * side, y, side, cap), tag(x + (reach + CAP_TAG - CAP) * side, y, cap)];
export const rowStart = (L) => L.rows[0][0].left - 40;

/** The two runs along the pumps, in one row. */
export function pumpRuns(L, row, r) {
  const { main } = L.numbers;
  const width = MAIN_WIDTH[main.size];
  const [first, last] = [r === 0, r === L.rows.length - 1];
  const from = rowStart(L);
  const [start, end] = [row[0].hotTee, row.at(-1).start];
  const [y1, y2] = [RUN.toPumps, RUN.fromPumps];
  const reach = L.tanks.some(({ hot: x }) => x > end && x < end + 90) ? SHORT_CAP : CAP; // a tank pipe stands close by
  return [
    pipe('from-tanks', [[first ? L.loop.left : from, y1], [last ? end + reach : L.letter, y1]], cold, width), pipe('heated', [[first ? start - CAP : from, y2], [last ? L.loop.right : L.letter, y2]], hot, width),
    first ? capEnd(start, y2, -1, main.cap) : [goesOn(from, y1, 'B', cold), goesOn(from, y2, 'A', hot)], last ? capEnd(end, y1, 1, main.cap, reach) : [goesOn(L.letter, y1, 'B', cold), goesOn(L.letter, y2, 'A', hot)],
    row.map((P) => [arrow(P.start - 32, y1, 'right', cold, width), arrow(P.hotTee + 34, y2, 'right', hot, width)]),
  ];
}

/** The two runs along the tanks, with the two turns that close the loop. Heights are those of the first row. */
export function tankRuns(L) {
  const { main } = L.numbers;
  const width = MAIN_WIDTH[main.size];
  const { left, right } = L.loop;
  const below = L.rowPitch * (L.rows.length - 1);
  const [lastCold, firstHot] = [Math.max(...L.tanks.map((t) => t.cold)), Math.min(...L.tanks.map((t) => t.hot))];
  const [firstGroup] = L.rows[0];
  // The last hot pipe may stand right behind the last cold one: then the capped end goes past it.
  const reach = L.tanks.some(({ hot: x }) => x > lastCold && x < lastCold + 80) ? CAP + 38 : CAP;
  return [
    pipe('from-tanks', [[lastCold + reach, RUN.fromTanks], [left, RUN.fromTanks], [left, RUN.toPumps], [left + 14, RUN.toPumps]], cold, width),
    pipe('heated', [[right - 14, RUN.fromPumps + below], [right, RUN.fromPumps + below], [right, RUN.toTanks], [firstHot - CAP, RUN.toTanks]], hot, width),
    capEnd(lastCold, RUN.fromTanks, 1, main.cap, reach), capEnd(firstHot, RUN.toTanks, -1, main.cap), below ? arrow(right, (RUN.toTanks + RUN.fromPumps + below) / 2, 'up', hot, width) : '',
    tags([[left - 19, RUN.fromTanks, main.elbow], [left - 19, RUN.toPumps, main.elbow], [right + 19, RUN.fromPumps + below, main.elbow], [right + 19, RUN.toTanks, main.elbow]]),
    L.tanks.map((t) => arrow(t.hot + 36, RUN.toTanks, 'left', hot, width)), arrow(left + 26, RUN.fromTanks, 'left', cold, width),
    runWords(L, firstGroup, firstHot, main.size),
  ];
}

/** Each run has its name once, on a piece that nothing crosses. */
function runWords(L, { hotTee, start }, firstHot, size) {
  const beside = L.tanks[0].side > 0; // all tanks stand right of the heaters
  const [cool, warm] = [{ size: 10, fill: cold }, { size: 10, fill: hot }];
  const clear = firstHot + 142;
  const tankWater = beside ? [clear - 60, RUN.fromTanks - 11] : L.tanks.length > 1 ? [hotTee + 14, RUN.fromTanks - 11] : [L.tanks[0].cold + 100, RUN.fromTanks + 4];
  return [
    boldText(...tankWater, `Tank water, ${size} in`, cool),
    beside ? ['Tank water', `to pumps, ${size} in`].map((value, i) => boldText(start - 93, RUN.toPumps - 3 + 12 * i, value, { ...cool, anchor: 'end' })) : boldText(hotTee + 14, RUN.toPumps - 12, `To pumps, ${size} in`, cool),
    boldText(hotTee + 52, RUN.fromPumps - 11, `Heated water, ${size} in`, warm), boldText(clear, RUN.toTanks - 11, `Heated water to tanks, ${size} in`, warm),
    boldText(beside ? firstHot - 96 : clear, RUN.toTanks + 24, 'One loop: same total pipe length for every pump and every tank', { size: 12, anchor: beside ? 'end' : undefined }),
  ];
}

const pumpWords = (c, index) => [
  tag(c - 66, PUMP.y + 47, 'P'), (index === 0 ? ['bronze pump, 1/6 HP', 'one for every 2 heaters'] : [`Pump ${index + 1}`]).map((value, i) => middle(c + 14, PUMP.y + 45 + 10 * i, value, { size: 9, bold: true })),
];

/** One group: heated water down to its run, and tank water up from its run through the pump to the cold line. */
export function pumpBranches(P, { pumpTee }) {
  const [x, start, c, y] = [P.coldTee, P.start, P.coldTee + PUMP.center, PUMP.y];
  const words = P.index === 0;
  return [
    gaps(start, RUN.toPumps, 9), coldUp(P, [[start, RUN.toPumps], [start, y], [x, y]]), gaps(P.hotTee, RUN.fromPumps, 9, [y]), hotDown(P, [[P.hotTee, RUN.fromPumps]]),
    tee(`tee${pumpTee}`, P.hotTee, RUN.fromPumps, 'up', 1.2), tee(`tee${pumpTee}`, start, RUN.toPumps, 'up', 1.2), tags([[P.hotTee, RUN.fromPumps + 20, pumpTee], [start, RUN.toPumps + 20, pumpTee], [start, y - 18, '28'], [x - 19, y, '28']]),
    arrow(P.hotTee, 437, 'down', hot), arrow(x, 540, 'up', cold), arrow(start, 645, 'up', cold), labelBox('cv1', x + PUMP.cv, y, 36, 18, ['1 in CV']), flangedPump(c, y, 20, cold, { pump: 'pump', shutoff: 'fs1', press: 'adapter27' }),
    tags([[c - 40, y + 18, '27'], [c + 50, y + 18, '27']]), pill(c + 42, y - 37, '1 inch FS', 8.5), pumpWords(c, P.index),
    words ? (P.two ? ['cooler water to both heaters', 'same pipe length to each'] : ['cooler water to the heater']).map((value, i) => middle(x - 80, 468 + 13 * i, value, { size: 9.5, fill: cold })) : '',
  ];
}

/** The two pipes between a tank and the loop. */
export function tankBranches({ cx, side, hot: h, cold: c }, { main, tank }) {
  const [hotPort, coldPort] = [TANK.middlePort, TANK.lowPort];
  const width = TANK_PIPE_WIDTH[tank.size];
  const stop = tank.size === '2' ? 's2' : 's112';
  const name = `tee${main.tankTee}`;
  const crossed = (c - h) * side < 0; // the hot pipe goes down between the tank and the cold pipe
  const end = cx - 76 * side;
  return [
    gaps(c, RUN.fromTanks, width), copper('from-tanks', [[end, coldPort], [c, coldPort], [c, RUN.fromTanks]], cold, width), gaps(h, RUN.toTanks, width, crossed ? [coldPort] : []),
    copper('heated', [[h, RUN.toTanks], [h, hotPort], [end, hotPort]], hot, width), tee(name, h, RUN.toTanks, 'up', 1.2), tee(name, c, RUN.fromTanks, 'up', 1.2),
    valve(stop, h, 480, true), pill(h - 34 * side, 480, tank.shutoff), valve(stop, c, 664, true), pill(crossed ? c - 34 * side : c + 34 * side, 664, tank.shutoff),
    arrow(h, 450, 'up', hot), arrow(c, 622, 'down', cold), tags([[h, RUN.toTanks + 20, main.tankTee], [c, RUN.fromTanks + 20, main.tankTee], [h - 20 * side, hotPort, tank.elbow], [c - 20 * side, coldPort, tank.elbow]]),
  ];
}
