// Page 1 for every shared size with main pipes: heaters in the center, tanks beside them, and one loop that joins them.
import { planTitle } from '../../plan/config.js';
import { numbersFor } from '../../plan/pipe-size.js';
import { group, line } from '../svg.js';
import { CABINET } from './cabinet.js';
import { REAR_END, tankBody } from './combo/unit-tank.js';
import { NOTES, finish, moved, titleBox, warningBox, warningHeight } from './frame.js';
import { controls } from './loop-controls.js';
import { LOOP_END, RUN, pumpBranches, pumpRuns, rowStart, tankBranches, tankRuns } from './loop-lines.js';
import { gasLabel, link, linkEnd, pair, pairNotes } from './pair.js';
import { loopPlaces } from './places.js';
import { INK, arrow, halo, labelBox, pill, pipe, tag, tee, valve } from './shapes.js';
import { citySide, mixingValve, outsideMains } from './supply-side.js';
import { TANK } from './tank-side.js';
import { warningsFor } from './warnings.js';

/** The house mains pass over the heaters. */
const HOUSE = Object.freeze({ feed: -104, hotY: -62, coldY: -12 });
const TOP = 178; // room over the first row, with the title
const CABLE = 155; // the heater cable is higher where it passes behind the pipes of a tank
const HEADING_WIDTH = 1500; // a wider page gets a bigger title
const TWO_ROW_TITLE = 1.5;

const cableMark = (x, y) => labelBox('goes-on', x, y, 16, 16, ['C'], 10);

const cableHeight = (L, a, b) => (L.tanks.some(({ cx }) => cx > a.left && cx < b.left) ? CABLE : 205);
/** The cables between the groups. They pass behind every pipe, so they are drawn first. */
const cables = (L, row, r) => {
  const mark = L.city - 24;
  return [
    row.slice(1).map((P, i) => link(row[i].lefts.at(-1), P.lefts[0], cableHeight(L, row[i], P))), r === 0 && L.twoRows ? [link(row.at(-1).lefts.at(-1), mark - 8, CABLE), cableMark(mark, CABLE)] : '',
    r > 0 ? [linkEnd(rowStart(L) + 8, row[0].lefts[0]), cableMark(rowStart(L), 205)] : '',
  ];
};

/** From the rear port of a tank up to the cold main. */
const coldPipe = ({ cx, side, drop }) => [
  pipe('cold-in', [[cx + REAR_END * side, TANK.rearPort], [drop, TANK.rearPort], [drop, HOUSE.coldY]], INK.cold), valve('s112', drop, 480, true), pill(drop - 34 * side, 480, '1-1/2 S'),
  arrow(drop, 380, 'down', INK.cold), tag(drop, TANK.rearPort + 18, '21'), tee('tee41', drop, HOUSE.coldY, 'down', 1.2), tag(drop, HOUSE.coldY - 20, '41'),
];
const floorAt = ({ cx }) => line([[cx - 170, TANK.floor], [cx + 170, TANK.floor]], INK.gray, 1.5, { 'data-part': 'floor' });
const tankWithPipes = (t, L) => [
  floorAt(t), tankBranches(t, L.numbers), halo([[t.cx, HOUSE.coldY - 9], [t.cx, HOUSE.coldY + 9]], 16), tankBody(t, HOUSE.hotY, { port: L.numbers.tank, wellWords: ['aquastat well', 'spare well'][t.index] }), tee('tee41', t.cx, HOUSE.hotY, 'down', 1.2), tag(t.cx, HOUSE.hotY - 20, '41'), coldPipe(t),
];

const heaterRow = (L, row, r) => [cables(L, row, r), pumpRuns(L, row, r)];
const heaters = (L, row, r) => [row.map((P) => [pumpBranches(P, L.numbers.main), pair(P, P.index * 2)]), r === 0 ? [gasLabel(row[0]), pairNotes(row[0], ['1 in press x', '3/4 male'])] : gasLabel(row[0])];

/** plan with main pipes, and its parts list -> SVG text. */
export function loopPage(plan, rows) {
  const L = { ...loopPlaces(plan), numbers: numbersFor(plan) };
  const warnings = warningsFor(plan);
  const big = Math.max(1, L.width / HEADING_WIDTH, L.twoRows ? TWO_ROW_TITLE : 0);
  const heading = Math.max(42, warningHeight(warnings) + 8) * big;
  const top = Math.max(TOP, heading + 44 - (L.feed ? HOUSE.feed : HOUSE.hotY) + 24);
  const [titleX, warningX] = warnings.length ? [L.width * 0.3, L.width * 0.7] : [L.width / 2];
  const lastRow = L.rowPitch * (L.rows.length - 1);
  const end = L.twoRows ? lastRow + RUN.fromPumps + 34 : LOOP_END;
  const { hotY, coldY } = HOUSE;
  const first = L.tanks[0].cx;
  const drawing = [
    L.rows.map((row, r) => moved(L.rowPitch * r, heaterRow(L, row, r))), tankRuns(L),
    outsideMains({ hotY, coldY, hotFrom: first - 50, coldFrom: L.coldFrom, mix: L.mix, hotWords: first + 20, coldWords: L.city + 14, feed: L.feed && { ...L.feed, y: HOUSE.feed } }),
    L.tanks.map((t) => tankWithPipes(t, L)), L.rows.map((row, r) => moved(L.rowPitch * r, heaters(L, row, r))), controls(L), citySide(L.city, TANK.rearPort, { hotY, coldY }), mixingValve(L.mix, hotY),
  ];
  return finish(plan, rows, L.width, top + end + 16 * big, L.twoRows ? [`${NOTES.counts}  ${NOTES.under}`, `${NOTES.rows}  ${NOTES.check}`] : [NOTES.counts, NOTES.under, NOTES.check], moved(top, drawing),
    group({ transform: `scale(${big})` }, titleBox(titleX / big, 10, planTitle(plan)), warningBox(warningX / big, 10, warnings)), heading);
}
