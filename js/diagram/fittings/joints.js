// Pipe, nipples, couplings, unions, adapters, elbows and tees. r is half the width of the pipe.
import { el, line, polygon } from '../svg.js';
import { INK } from '../detail/shapes.js';
import { HALF, METAL, RADIUS, hex, press, toRight, turned } from './metal.js';

export const tube = (r) => turned('copper', [[-HALF, r], [HALF, r]]);

export const nipple = (r) => turned('brass', [[-HALF, r - 1.4], [-13, r - 0.8], [-12, r + 0.7], [12, r + 0.7], [13, r - 0.8], [HALF, r - 1.4]]);

/** Small end up, the 2 in end down. */
export const coupling = (r) => {
  const [small, big] = [r + 2.4, RADIUS[2] + 3.6];
  return turned('brass', [[-HALF, small + 1], [-19, small + 1], [-18, small], [-7, small], [1, big], [17, big], [18, big + 1], [HALF, big + 1]]);
};

/** Press end up. Copper cup, gray half with its nut, black ring, brass half. */
export const union = (r) => [
  press(-HALF, -8, r), hex('steel', -9, 3, r + 6), turned('brass', [[6, r + 4.5], [11, r + 4.5], [13, r + 2.5], [HALF, r + 2.5]]),
  polygon([[-r - 7, 3], [r + 7, 3], [r + 7, 6.5], [-r - 7, 6.5]], { fill: INK.black }),
];

/** Press end up: copper cup, brass hex, and the narrower end that screws in. */
export const maleAdapter = (r, thread = r) => [press(-HALF, -4, r), turned('brass', [[7, thread + 0.4], [HALF, thread - 0.8]]), hex('brass', -5, 8, r + 4.6)];
/** Press end up. The other end is a wide hex that goes over a nipple. */
export const femaleAdapter = (r) => [press(-HALF, -3, r), hex('brass', -4, HALF, r + 5)];

/** A quarter turn from down to right. */
const bend = (middle, top, radius) => {
  const k = 0.5523 * radius;
  return `M${middle - radius} ${top}C${middle - radius} ${top + k} ${middle - k} ${top + radius} ${middle} ${top + radius}`;
};
const TURN = { radius: 13, top: -9, end: 27 };
const stroke = (d, color, width) => el('path', { d, fill: 'none', stroke: color, 'stroke-width': width });
/** The pipe has turned. A thin line in the water color leads back to the next part of the list. */
export const goesOn = (fromX, fromY, color) => line([[fromX, fromY], [fromX + 3.5, fromY], [fromX + 3.5, 20], [0, 20], [0, HALF]], color, 2.6, { 'stroke-linejoin': 'round' });

/** 90 degree bend with a press ring at each end: in from the top, out to the right. */
export function elbow(r, { color, last }) {
  const { radius, top, end } = TURN;
  const y = top + radius;
  const cup = r + 0.6;
  const arc = (shift, tone, width) => stroke(bend(radius, top, radius + shift), tone, width);
  const { edge, base, light, shade } = METAL.copper;
  return [
    last ? '' : goesOn(end - 0.5, y, color), arc(0, INK.black, 2 * cup + 1.8), arc(0, base, 2 * cup), arc(cup * 0.58, edge, cup * 0.34), arc(cup * 0.86, shade, cup * 0.26), arc(-cup * 0.35, light, cup * 0.4),
    press(-HALF, top, r), toRight(0, y, press(-end, -radius, r)),
  ];
}

/** Short piece of the pipe that goes on to the side. */
const stub = (from, to, y, color, width) => line([[from, y], [to, y]], color, width);
const SIDE = 28;
/** A straight copper piece with a press ring at both ends, in one drawing so no seam shows. */
const straight = (reach, r) => {
  const cup = r + 1.3;
  const ring = [[-reach, cup], [-reach + 1.2, cup + 2], [-reach + 5, cup + 2], [-reach + 6.2, cup]];
  return turned('copper', [...ring, ...ring.map(([y, half]) => [-y, half]).reverse()]);
};
const run = (r) => straight(HALF, r);

/** The line goes straight through, the branch goes right. */
export const sideTee = (r, { color, branch = r }) => [stub(SIDE - 3, SIDE + 3, 0, color, 2 * branch), toRight(0, 0, press(-SIDE, -r * 0.6, branch)), run(r)];
/** The branch is a brass hex with an inside thread. */
export const threadTee = (r, { color, branch }) => [stub(SIDE - 3, SIDE + 3, 0, color, 2 * branch), toRight(0, 0, turned('brass', [[-18, branch + 2.4], [-r * 0.6, branch + 2.4]]), hex('brass', -SIDE, -16, branch + 5)), run(r)];

/** The line comes from above into the branch of a tee. `main` is the bigger pipe, or the same size. */
function endTee(branchPart, main, color) {
  const y = HALF - main - 3.8;
  return [
    stub(-SIDE - 3, SIDE + 3, y, color, 2 * main), branchPart(y - main),
    toRight(0, y, straight(SIDE, main)),
  ];
}
export const intoTee = (r, { color, main = r }) => endTee((y) => press(-HALF, y + 1, r), main, color);
export const intoThreadTee = (r, { color, main }) => endTee((y) => [turned('brass', [[-12, r + 2.4], [y + 1, r + 2.4]]), hex('brass', -HALF, -11, r + 5)], main, color);
