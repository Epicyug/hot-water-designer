// The 2 in hot out and cold in mains over the tanks, the mixing valve, city water, the expansion tank and the recirculating line.
import { boldText, line, middle, part, rect, text } from '../svg.js';
import { cappedEnd } from './main-lines.js';
import { INK, adapter, arrow, box, flangedPump, halo, labelBox, pill, pipe, tag, tags, tee, valve } from './shapes.js';

const MAIN = 8;
const { hot, cold } = INK;
const words = (x, y, rows, style) => rows.map((value, i) => boldText(x, y + 13 * i, value, { size: 10.5, ...style }));

/** The cold main with its water coming in at the Tank 1 end: over the hot main on its own level, back down, and past every tank to the capped end. */
const coldFeed = ({ from, to, cap, y }, { mix, hotY, coldY }) => [
  [from, to].map((x) => halo([[x, hotY - 10], [x, hotY + 10]], 15)), pipe('cold-in', [[cap, coldY], [to, coldY], [to, y], [from, y], [from, coldY], [mix, coldY], [mix, hotY]], cold, MAIN),
  cappedEnd(cap, coldY, 1), tag(cap - 8, coldY + 18, '14'), tags([[to, coldY + 19, '44'], [to, y - 19, '44'], [from, y - 19, '44'], [from, coldY + 19, '44']]),
  arrow((from + to) / 2 + 40, y, 'left', cold), arrow(to + 130, coldY, 'right', cold),
];

/** Both mains, from their capped ends to the mixing valve, then to the rooms. Drawn before the tanks. */
export const outsideMains = ({ hotFrom, coldFrom, mix, hotY, coldY, hotWords, coldWords, coldBelow = 19, feed }) => [
  pipe('hot-out', [[hotFrom, hotY], [mix, hotY]], hot, MAIN), cappedEnd(hotFrom, hotY, -1), tag(hotFrom + 8, hotY - 18, '14'), arrow(hotWords + 130, hotY, 'right', hot), boldText(hotWords, hotY - 11, 'Hot out main, 2 in', { size: 10.5, fill: hot }),
  pipe('hot-out', [[mix, hotY], [mix + 72, hotY]], hot, MAIN), arrow(mix + 78, hotY, 'right', hot), words(mix + 45, hotY + 27, ['Hot water', 'to rooms'], { fill: hot }),
  feed ? coldFeed(feed, { mix, hotY, coldY }) : [pipe('cold-in', [[coldFrom, coldY], [mix, coldY], [mix, hotY]], cold, MAIN), cappedEnd(coldFrom, coldY, -1), tag(coldFrom + 8, coldY + 18, '14')],
  tag(mix + 18, coldY + 6, '44'), boldText(coldWords, coldY + coldBelow, 'Cold in main, 2 in', { size: 9.5, fill: cold }),
];

export const mixingValve = (x, y) => [
  adapter('adapter53', x - 33, y, 'left', 1.2), adapter('adapter53', x + 33, y, 'right', 1.2), adapter('adapter53', x, y + 22, 'down', 1.2),
  labelBox('mixing15', x, y, 66, 44, ['Mixing', 'valve'], 11), tags([[x, y - 33, '15'], [x - 41, y - 19, '53'], [x + 41, y - 19, '53'], [x + 20, y + 32, '53']]),
];

/** City water at height y, up or down to the cold main. Going down it passes in front of the hot main. */
const cityWater = (x, y, { coldY, hotY }) => {
  const down = coldY > y;
  return [down && coldY > hotY ? halo([[x, hotY - 10], [x, hotY + 10]], 15) : '', pipe('city', [[x + 180, y], [x, y], [x, coldY]], cold), tee('tee41', x, coldY, down ? 'up' : 'down', 1.2), tag(x, coldY + (down ? 20 : -19), '41'),
    arrow(x + 182, y, 'left', cold), arrow(x, (y + coldY) / 2, down ? 'down' : 'up', cold), labelBox('cv112', x + 123, y, 26, 21, ['1-1/2', 'CV'], 8), valve('s112', x + 155, y),
    tee('tee46', x + 35, y, 'up', 0.75), tee('tee45', x + 75, y, 'up', 0.75), tags([down ? [x - 18, y, '21'] : [x, y + 18, '21'], [x + 35, y + 18, '46'], [x + 75, y + 18, '45']]), pill(x + 155, y + 17, '1-1/2 S'),
    boldText(x + 200, y + 38, 'City water in, 1-1/2 in', { size: 10.5, fill: cold, anchor: 'end' })];
};

const VESSEL = 'M-16 17L-16 -17C-16 -30 16 -30 16 -17L16 17C16 32 -16 32 -16 17Z';
/** words: the name beside it. side: 1 when its numbers stand on the right, -1 on the left. */
export const expansionTank = (x, base, { words: named = true, side = 1 } = {}) => [
  pipe('expansion-line', [[x, base - 6], [x, base - 58]], cold, 4), valve('s34', x, base - 22, true), part('nipple26', box(x - 4, base - 47, 8, 10, INK.brass, 0.8)),
  part('expansion', box(x - 2, base - 115, 4, 6, '#999999'), rect(x - 16, base - 107, 32, 55, { fill: 'none', stroke: 'none', w: 0 }), `<path d="${VESSEL}" transform="translate(${x} ${base - 82})" fill="${INK.expansion}" stroke="#000000" stroke-width="1.4"/>`,
    [72, 69].map((dy) => line([[x - 16, base - dy], [x + 16, base - dy]], INK.black, 1))), tag(x, base - 89, 'E'),
  named ? [boldText(x + 21, base - 91, 'Expansion tank', { size: 8.5 }), text(x + 21, base - 80, 'stands on the floor', { size: 8.5 })] : '', tag(x + 17 * side, base - 42, '26'), pill(x + 24 * side, base - 22, '3/4 S', 8),
];

/** straight: the line goes level into the side of a pipe, with no corner. */
export const recirculation = (x, base, straight = false) => {
  const y = base - 170;
  const c = x + 90;
  return [pipe('recirc', straight ? [[x + 142, y], [x - 14, y]] : [[x + 142, y], [x, y], [x, base - 6]], hot, 4.5), labelBox('cv34', x + 23.5, y, 37, 18, ['3/4 CV']),
    line([[c + 23.5, y + 1], [c + 23.5, y + 11]], INK.gray, 3), box(c + 19.5, y + 10, 8, 4, INK.steel), flangedPump(c, y, 12, hot, { pump: 'recirc-pump', shutoff: 'fs34', press: 'adapter47', small: true }),
    arrow(x + 146, y, 'left', hot), straight ? '' : arrow(x, y + 37, 'down', hot), tags([...(straight ? [] : [[x - 14, y - 9, '48']]), [x + 50, y + 19, '47'], [x + 132, y + 19, '47'], [x + 38, y + 41, 'R']]), pill(c, y - 23, '3/4 FS with drain (1 pair)', 9),
    ['recirculating', 'pump'].map((value, i) => middle(c, y + 39 + 11 * i, value, { size: 9, bold: true })), text(x + 125, y + 39, 'drain', { size: 8 }),
    boldText(x + 154, y - 40, 'Back from rooms, 3/4 in', { size: 10.5, fill: hot, anchor: 'end' })];
};

/** x: the city water pipe. y: height of the city water line. */
export const citySide = (x, y, heights) => [recirculation(x + 35, y), expansionTank(x + 75, y), cityWater(x, y, heights)];
