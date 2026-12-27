// Valves, each with its own body and handle. r is half the width of the pipe.
import { circle, line, polygon, rect } from '../svg.js';
import { INK } from '../detail/shapes.js';
import { HALF, LEVER, flowMark, hex, move, plate, press, toRight, turned } from './metal.js';

/** Steel stem to the right and a lever along the pipe: the valve is open. */
function lever(r, y, color, length = 22) {
  const x = r + 12;
  return [
    toRight(0, y, turned('steel', [[-x, 2], [-r, 2]])),
    polygon([[x - 1, y + 4], [x + 3.6, y + 4], [x + 3.6, y - length + 5], [x + 6.6, y - length], [x + 3.4, y - length], [x - 1, y - length + 8]], { fill: LEVER[color], stroke: INK.black, w: 0.9 }),
    rect(x - 2.6, y - 2.6, 2, 5.2, { fill: INK.steel, w: 0.7 }),
  ];
}
const barrel = (metal, r, from, to, wide) => turned(metal, [[from, r + 1.5], [from + 4, r + wide], [to - 4, r + wide], [to, r + 1.5]]);

/** Ball valve with a copper press end on both sides. */
export const pressValve = (r) => [lever(r, 0, 'red'), press(-HALF, -11, r), press(HALF, 11, r), barrel('brass', r, -13, 13, 5)];
/** Ball valve that screws on: brass all over, a hex at each end. */
export const threadValve = (r) => [lever(r, 0, 'yellow'), barrel('brass', r, -14, 14, 4.4), hex('brass', -HALF, -11, r + 4.4), hex('brass', 11, HALF, r + 4.4)];

/** Heater isolation valve: union nut on top, lever, and a service port with a cap on the left. */
const isolation = (r, color) => [
  toRight(0, 3, turned('brass', [[r, 3.6], [15, 3.6]]), hex('brass', 14, 21, 5.4)), lever(r + 1, 3, color, 25),
  turned('brass', [[-10, r + 2], [-5, r + 4.4], [11, r + 4.4], [15, r + 1.6], [HALF, r + 1.2]]), hex('brass', -HALF, -9, r + 5.4),
];
export const coldIsolation = (r) => isolation(r, 'blue');
/** The hot one has a small relief valve on its side: body, spring cover, test lever and outlet. */
export const hotIsolation = (r) => [
  isolation(r, 'red'),
  move('translate(-20 0)', turned('brass', [[-9, 3.4], [-4, 3.4], [-3, 5.6], [10, 5.6], [11, 3.4], [18, 3.4]])),
  polygon([[-25, -9.5], [-14, -9.5], [-14, -12], [-29, -14.5], [-29, -12]], { fill: LEVER.red, stroke: INK.black, w: 0.8 }),
];

/** Bolted flange with two bolts, y is its pump side. */
const flange = (y, wide, thick = 6) => [
  plate('brass', -wide, y - thick, 2 * wide, thick, 2), [-1, 1].map((k) => [plate('steel', k * (wide - 5) - 3, y - thick - 3.4, 6, 3.4, 0.6)]),
];
/** Shutoff that bolts to the pump. The flange is at the bottom. A slot turns it, not a lever. */
export const flangeValve = (r) => [
  hex('brass', -HALF, -10, r + 4.6), barrel('brass', r, -11, 18, 6), flange(HALF, r + 13),
  circle(0, 2, 4.6, { fill: INK.steel, w: 0.9 }), line([[-3, 5], [3, -1]], INK.black, 1.6),
];
/** The same with a small lever and a capped drain port. */
export const drainFlangeValve = (r) => [
  toRight(0, 1, turned('brass', [[r, 3], [17, 3]]), hex('brass', 16, 22, 4.8)), lever(r, 1, 'yellow', 22), hex('brass', -HALF, -10, r + 4.6), barrel('brass', r, -11, 18, 5), flange(HALF, r + 12),
];

/** Swing check: a hump with a round cap on one side, and the flow arrow. */
export const swingCheck = (r) => [
  toRight(0, -2, turned('brass', [[-r - 11, 8], [-r, 9]]), hex('brass', -r - 16.5, -r - 10, 10)),
  press(-HALF, -12, r), press(HALF, 12, r), turned('brass', [[-13, r + 1.5], [-8, r + 5], [6, r + 5], [13, r + 1.5]]), flowMark(0, 0),
];
/** Spring check: a straight barrel with the flow arrow. */
export const springCheck = (r) => [press(-HALF, -13, r), press(HALF, 13, r), turned('brass', [[-15, r + 2], [-12, r + 5], [12, r + 5], [15, r + 2]]), [-9, 9].map((y) => line([[-r - 5, y], [r + 5, y]], INK.black, 0.6)), flowMark(0, 0)];

/** A shutoff with a round copper cap pressed on its end. */
export const cappedEnd = (r) => [
  lever(r, -6, 'red', 16), press(-HALF, -15, r), barrel('brass', r, -17, 6, 4.6), turned('copper', [[5, r + 1.3], [8, r + 1.3], [9, r + 3.3], [13, r + 3.3], [14, r + 1.3], [18, r + 0.6], [21, r * 0.7], [HALF - 0.5, r * 0.2]]),
];
