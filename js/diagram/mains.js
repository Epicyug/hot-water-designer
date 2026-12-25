// The five main pipes, their capped ends, flow arrows and names, and the mixing valve.
import { COLOR, boldText, middle, part, pipe, rect } from './svg.js';
import { arrow, badge, cap14, heading, headerCap } from './symbols.js';
import { MAINS } from './layout.js';

const WIDTH = 8;
const { hotOut, heatedTop, heated, toHeaters, riser, left } = MAINS;

function mainPipes(L) {
  return [
    ['hot-out', [[L.right, hotOut], [riser, hotOut]], COLOR.hot],
    ['heated', [[left, heated], [L.heatedRiser, heated], [L.heatedRiser, heatedTop], [L.right, heatedTop]], COLOR.hot],
    ['to-heaters', [[left, toHeaters], [L.leftHeader, toHeaters], [L.leftHeader, L.fromTanks]], COLOR.cold],
    ['from-tanks', [[L.rightHeader, 612], [L.rightHeader, L.fromTanks], [L.right, L.fromTanks]], COLOR.cold],
    ['cold-in', [[riser, 115], [riser, L.coldIn], [L.right, L.coldIn]], COLOR.cold],
  ].map(([name, points, color]) => pipe(name, points, color, WIDTH));
}

const cappedEnds = (L) => [
  [left, heated, -1], [left, toHeaters, -1], [L.right, hotOut, 1], [L.right, heatedTop, 1], [L.right, L.fromTanks, 1], [L.right, L.coldIn, 1],
].map(([x, y, side]) => cap14(x, y, side));

const flowArrows = (L) => [
  [689 + L.wider, heated, 'right', COLOR.hot], [166, toHeaters, 'left', COLOR.cold], [529 + L.wider, L.coldIn, 'right', COLOR.cold],
  [406 + L.wider / 2, hotOut, 'left', COLOR.hot], [riser, 691, 'up', COLOR.cold],
].map(([x, y, direction, fill]) => arrow(x, y, direction, { fill }));

const names = (L) => [
  [600 + L.wider, 83, 'Hot out main, 2 in', COLOR.hot],
  [492 + L.wider, 518, 'Heated water to tanks', COLOR.hot],
  [Math.min(320, L.leftHeader - 165), 614, 'Tank water to heaters', COLOR.cold],
  [L.rightHeader + 15, L.fromTanks + 22, 'From tanks', COLOR.cold],
  [453 + L.wider, L.coldIn - 12, 'Cold in main, 2 in', COLOR.cold],
].map(([x, y, value, fill]) => heading(x, y, value, fill));

const mixingValve = () => [
  part('mixing15', rect(62, 73, 66, 44, { w: 1.6, r: 5 }), middle(95, 92, 'Mixing', { size: 12, bold: true }), middle(95, 107, 'valve', { size: 12, bold: true })),
  badge(140, 121.3, '15', 11),
  pipe('hot-out', [[62, hotOut], [30, hotOut]], COLOR.hot, WIDTH),
  arrow(13, hotOut, 'left', { fill: COLOR.hot }),
  boldText(14, 67, 'Hot water', { fill: COLOR.hot }),
  boldText(14, 127.5, 'to rooms', { fill: COLOR.hot }),
];

export const mains = (L) => [
  mainPipes(L), cappedEnds(L), headerCap(L.leftHeader, L.fromTanks), headerCap(L.rightHeader, 612), flowArrows(L), names(L), mixingValve(),
];
