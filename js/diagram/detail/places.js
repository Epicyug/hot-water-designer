// Where everything stands on page 1, for any plan. Heaters stand in pairs in the center with the tanks beside them, as
// standingGroups says. Two groups fit in a row. More groups stand in a second row, so the page stays readable on 11 x 17 in paper.
import { standingGroups } from '../../plan/config.js';
import { CABINET } from './cabinet.js';
import { PAIR, pairPlaces } from './pair.js';

const LEFT = 48;
const GROUPS_IN_ROW = 2;
const ROW_PITCH = 902;
const PAIR_WIDTH = PAIR.pitch + CABINET.width;
/** Height of the cold line of a group: more room for the numbers than on the smallest pages. */
const LOW = 416;
/** From the cold tee of a group to its pipe up from the pump run. */
const PUMP_LINE = 277;
/** From the middle of a tank to its cold pipe up. */
const DROP = 205;
const TANK_ALONE = 395; // between tanks that stand side by side
const FIRST_TANK = 320; // room for the cold pipe and the capped end left of tank 1
const TO_HEATER = 255; // from a left tank to its heaters
const TO_TANK = 740; // from the heaters to a right tank
const TO_TANK_ALONE = 765;
const BETWEEN = { drops: 48, afterWords: 150, plain: 70, wide: 200 }; // wide: two rows, so the page stays wider than high
/** From the last cold pipe down: the capped end of the cold main, the pipe that feeds its other end, and city water. */
const COLD_END = { cap: 50, feed: 98, city: 134 };
const CORNER_BEFORE = 55;

/** One pump and one tank: 1 in pipe straight to the tank. */
export function directPlaces({ heaters }) {
  const shift = heaters === 1 ? -110 : 0;
  return Object.freeze({ group: pairPlaces(LEFT, heaters), cx: 810 + shift, drop: 1085 + shift, city: 1135 + shift, mix: 1230 + shift, pump: 655 + shift, width: 1350 + shift });
}

const groupAt = (left, size, index) => { const places = pairPlaces(left, size, LOW); return Object.freeze({ ...places, index, left, start: places.coldTee + PUMP_LINE }); };
const tankAt = (index, cx, side, hot, cold) => Object.freeze({ index, cx, side, first: index === 0, drop: cx + DROP * side, hot: cx - hot * side, cold: cx - cold * side });

/** One or two heaters: heaters left, all tanks right. */
function besideEach({ heaters, tanks }) {
  const first = LEFT + TO_TANK_ALONE;
  return { groups: [groupAt(LEFT, heaters, 0)], tanks: Array.from({ length: tanks }, (_, i) => tankAt(i, first + TANK_ALONE * i, 1, 115, 150)) };
}

/**
 * tank | heaters | tank, tank | heaters | tank. The two pipes of every tank go down in the same order from left to right,
 * hot first, so the loop is equally long for a left and a right tank.
 */
function standing(plan) {
  const row = standingGroups(plan).slice(0, GROUPS_IN_ROW).reduce((done, { left, heaters, right }) => {
    const cx = done.edge + DROP + (done.groups.length ? BETWEEN.drops : FIRST_TANK - DROP);
    const x = left === null ? done.edge + BETWEEN.drops : cx + TO_HEATER;
    const tanks = [...(left === null ? [] : [tankAt(left, cx, -1, 115, 150)]), ...(right === null ? [] : [tankAt(right, x + TO_TANK, 1, 150, 115)])];
    const gap = done.groups.length ? BETWEEN.plain : plan.groups.length > GROUPS_IN_ROW ? BETWEEN.wide : BETWEEN.afterWords;
    return { edge: right === null ? x + PAIR_WIDTH + gap - BETWEEN.drops : tanks.at(-1).drop, groups: [...done.groups, groupAt(x, heaters.length, done.groups.length)], tanks: [...done.tanks, ...tanks] };
  }, { edge: 0, groups: [], tanks: [] });
  const lower = plan.groups.slice(GROUPS_IN_ROW).map((size, i) => groupAt(row.groups[i].left, size, i + GROUPS_IN_ROW));
  return { groups: [...row.groups, ...lower], tanks: row.tanks };
}

/** Every size with main pipes. */
export function loopPlaces(plan) {
  const { groups, tanks } = plan.heaters > 2 ? standing(plan) : besideEach(plan);
  const rows = [groups.slice(0, GROUPS_IN_ROW), groups.slice(GROUPS_IN_ROW)].filter((row) => row.length);
  const twoRows = rows.length > 1;
  const drops = tanks.map(({ drop }) => drop);
  const lastDrop = Math.max(...drops);
  const right = rows[0].at(-1).left + PAIR_WIDTH;
  const many = tanks.length > 1;
  const city = Math.max(lastDrop + (many ? COLD_END.city : 50), right + BETWEEN.plain);
  const mix = city + 95;
  const branches = [...rows[0].map(({ hotTee }) => hotTee), ...tanks.map(({ hot }) => hot)];
  const letter = Math.max(...branches, rows[0].at(-1).start) + 60;
  return Object.freeze({
    rows, tanks, twoRows, rowPitch: ROW_PITCH, city, mix, letter, right,
    // More tanks: cold water enters the cold main at the tank 1 end, so the first tank to get cold is the last one to give hot.
    feed: many ? Object.freeze({ from: city - COLD_END.city + COLD_END.feed, to: Math.min(...drops) - CORNER_BEFORE, cap: lastDrop + COLD_END.cap }) : null,
    coldFrom: Math.min(...drops) - CORNER_BEFORE,
    loop: Object.freeze({ left: Math.min(rows[0][0].start, ...tanks.map(({ cold }) => cold)) - (tanks[0].side > 0 ? 62 : 90), right: twoRows ? Math.max(letter + 45, right + 45) : Math.max(...branches) + 62 }),
    width: Math.max(mix + 120, city + 215),
  });
}
