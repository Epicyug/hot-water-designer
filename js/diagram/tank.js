// One storage tank with its four water connections, relief valve, well and pan.
import { COLOR, circle, middle, part, pipe, rect, text } from './svg.js';
import { arrow, badge, brass, pill, tee41, valveUpright } from './symbols.js';
import { MAINS, TANK } from './layout.js';

const FRONT_PIPE = -105;
const COLD_PIPE = 128;
const RELIEF_PIPE = 152;
const { hotOut, heatedTop } = MAINS;
const shutoff = (cx, cy) => part('s112', valveUpright(cx, cy, 8, 10));
const stack = (rows) => rows.map((row) => brass(...row));

const body = (cx, dy) => part('tank',
  rect(cx - TANK.width / 2, TANK.top + dy, TANK.width, TANK.height, { fill: COLOR.tank, w: 2, r: 5 }),
  middle(cx, 520.6 + dy, 'Storage', { size: 16, bold: true }), middle(cx, 539.6 + dy, 'tank', { size: 16, bold: true }));

const hotOutLine = (cx, dy) => [
  pipe('hot-out', [[cx, hotOut], [cx, heatedTop - 10], { bump: 10, to: [cx, heatedTop + 10] }, [cx, TANK.top + dy]], COLOR.hot, 6),
  stack([[cx, 303 + dy, 13, 14], [cx, 287 + dy, 18, 16], [cx, 272 + dy, 11, 14], [cx, 257 + dy, 18, 14]]), shutoff(cx, 232 + dy), tee41(cx, hotOut),
];

/** A front port: elbow, adapter, coupling, nipple and the port itself. */
const frontPort = (cx, y) => part('front-port', circle(cx - 8, y, 11, { fill: COLOR.brass, stroke: COLOR.fittingEdge, w: 0.9 }),
  stack([[cx - 30, y, 26, 13], [cx - 52, y, 18, 18], [cx - 69, y, 14, 13]]));

const heatedLine = (cx, dy) => {
  const [x, y] = [cx + FRONT_PIPE, 450 + dy];
  return [pipe('heated', [[cx - 15, y], [x, y], [x, heatedTop]], COLOR.hot, 6), tee41(x, heatedTop), frontPort(cx, y), shutoff(x, 330 + dy),
    arrow(x, 398 + dy, 'down', { fill: COLOR.hot, length: 16, half: 8 })];
};

const toPumpsLine = (cx, dy, main) => {
  const [x, y] = [cx + FRONT_PIPE, 660 + dy];
  return [pipe('from-tanks', [[cx - 15, y], [x, y], [x, main]], COLOR.cold, 6), tee41(x, main), frontPort(cx, y), shutoff(x, 725 + dy)];
};

const coldLine = (cx, dy, crossed, main) => {
  const [x, y] = [cx + COLD_PIPE, 690 + dy];
  return [
    pipe('cold-in', [[cx + 60, y], [x, y], [x, crossed - 10], { bump: 10, to: [x, crossed + 10] }, [x, main]], COLOR.cold, 6), tee41(x, main),
    stack([[cx + 67, y, 14, 13], [cx + 82, y, 16, 18], [cx + 96, y, 12, 11], [cx + 109, y, 14, 18]]), shutoff(x, 735 + dy),
  ];
};

const relief = (cx, dy) => {
  const [x, y] = [cx + RELIEF_PIPE, 365 + dy];
  return [pipe('relief', [[cx + 72, y], [x, y], [x, 757 + dy]], COLOR.relief, 6), brass(cx + 62, y, 22, 12),
    part('relief7', rect(cx + 74, y - 14, 30, 28, { fill: COLOR.steel, w: 1.5, r: 3 })), arrow(x, 769 + dy, 'down', { fill: COLOR.relief, length: 14, half: 7 })];
};

const smallPorts = (cx, dy) => [
  part('cap4', brass(cx - 8, 705 + dy, 20, 20)), part('drain18', brass(cx + 32, 700 + dy, 14, 10)),
  part('well8', circle(cx - 30, 600 + dy, 7, { fill: COLOR.brass, stroke: COLOR.fittingEdge, w: 0.9 })),
  part('pan11', rect(cx - 68, 731 + dy, 136, 7, { fill: COLOR.steel, stroke: COLOR.edge, w: 1.2 })),
];

/** Numbers and words: all of them on the first tank, "spare well" on the others. */
const notes = (cx, dy, first) => (first ? [
  [89, 335.4, '7'], [-30, 578, '8'], [45, 678, '18'], [-32, 705, '4'], [40, 752, '11'],
].map(([dx, y, value]) => badge(cx + dx, y + dy, value, value === '7' || value === '18' ? 11 : 10)).concat(
  pill(cx + 48, 232 + dy, '1-1/2 S'),
  ['Relief', 'drain to', 'floor'].map((value, i) => text(cx + 145, 430.5 + 15 * i + dy, value, { size: 12, anchor: 'end' })),
) : [text(cx - 17, 603.6 + dy, 'spare well', { size: 11 })]);

export const tank = (L, cx, index) => [
  body(cx, L.down), hotOutLine(cx, L.down), heatedLine(cx, L.down), toPumpsLine(cx, L.down, L.fromTanks),
  relief(cx, L.down), coldLine(cx, L.down, L.fromTanks, L.coldIn), smallPorts(cx, L.down), notes(cx, L.down, index === 0),
];
