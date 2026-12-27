// Pumps, relief valve, flex line, expansion tank, and the places where the pipes meet a tank or a heater.
import { circle, line, polygon, rect } from '../svg.js';
import { INK } from '../detail/shapes.js';
import { HALF, METAL, flowMark, hex, move, plate, toRight, turned } from './metal.js';
import { goesOn } from './joints.js';

/** Seen from the side: a flange above and below, the round pump house on the pipe, the motor to the left. */
const pump = ({ metal, house, motor, wide }, color) => [
  toRight(0, 0, turned('dark', [[6, motor.neck], [11, motor.neck], [12, motor.half], [motor.end - 3, motor.half], [motor.end, motor.half - 3]])),
  motor.fins.map((x) => line([[-x, -motor.half + 1.5], [-x, motor.half - 1.5]], METAL.dark.shade, 1.1)), plate('steel', -motor.end + 5, -motor.half - 3.5, 9, 4.5, 0.8),
  turned(metal, [[-19, 7], [19, 7]]), turned(metal, [[-house, 6.5], [-house + 3.5, 10.5], [house - 3.5, 10.5], [house, 6.5]]),
  [-1, 1].map((k) => plate(metal, -wide, k * 20.25 - 2.75, 2 * wide, 5.5, 1.5)), flowMark(0, 0, color),
];
const BRONZE = { metal: 'brass', house: 16, wide: 19, motor: { neck: 8, half: 13, end: 31, fins: [16, 20, 24] } };
const STAINLESS = { metal: 'steel', house: 13, wide: 16, motor: { neck: 6, half: 10, end: 26, fins: [16, 20] } };
export const circulator = (r, { color }) => pump(BRONZE, color);
export const smallCirculator = (r, { color }) => pump(STAINLESS, color);

/** Screws into the tank port above it. The outlet is on the side, the spring cover and the test lever are at the far end. */
export const reliefValve = (r, { color }) => [
  goesOn(25.5, -6, color), toRight(0, -6, turned('brass', [[-18, 5.5], [-6, 5.5]]), hex('brass', -26, -17, 8.5)),
  turned('brass', [[-HALF, r - 0.8], [-17, r]]), turned('steel', [[4, 5], [14, 4]]), turned('brass', [[-10, 9.5], [1, 9.5], [6, 7]]), hex('brass', -18, -9, 10.5),
  polygon([[-4, 13], [4, 13], [4, 16], [-24, 11], [-24, 8]], { fill: METAL.steel.base, stroke: INK.black, w: 0.9 }),
];

/** Ribbed stainless hose with a nut at each end. */
export function flexHose(r) {
  const ribs = Array.from({ length: 9 }, (_, i) => -13 + 3 * i);
  return [turned('steel', ribs.flatMap((y) => [[y - 1.2, r + 0.2], [y, r + 1.9], [y + 1.2, r + 0.2]])), ribs.map((y) => line([[-r - 1.4, y], [r + 1.4, y]], INK.gray, 0.6)), hex('steel', -HALF, -13, r + 4), hex('steel', 13, HALF, r + 4)];
}

/** Tall vessel on its base. The pipe comes down beside it and goes in at the bottom. */
export const vessel = (r, { color }) => [
  line([[0, -HALF], [0, 18], [-14, 18]], color, 5, { 'stroke-linejoin': 'round' }),
  move('translate(-18 0)',
    turned('dark', [[15, 9], [HALF - 0.5, 9.5]]), turned('steel', [[-22.5, 2], [-19, 2]]),
    turned('blue', [[-20, 3], [-19, 7], [-17, 10], [-14, 12], [-11, 12.7], [9, 12.7], [12, 12], [15, 10], [17, 7]]), line([[-12.7, 1], [12.7, 1]], INK.black, 0.7),
  ),
];

/** A torn-off piece of something bigger: straight on the pipe side (y = 4), broken on the other. */
const TORN = [[29, 19], [20, 22], [11, 18], [2, 22], [-7, 18], [-16, 22], [-24, 18], [-29, 20]];
const piece = (fill) => [polygon([[-29, 4], [29, 4], ...TORN], { fill, stroke: 'none', w: 0 }), line([[-29, 20], [-29, 4], [29, 4], [29, 19]], INK.black, 1.5), line(TORN, INK.gray, 0.8)];

/** A piece of the tank wall with a port in it, close to the part that screws in above it. */
const UP = -16;
export const tankPort = (r) => move(`translate(0 ${UP})`, piece(INK.tank), rect(-28, 5, 56, 2.6, { fill: METAL.tank.light, stroke: 'none', w: 0 }), turned('dark', [[-3, r + 5], [4, r + 5]]), turned('steel', [[-7, r + 2.4], [-3, r + 2.4]]));
/** The bottom of the heater cabinet with its pipe end. */
export const heaterPort = (r) => [
  piece(METAL.cabinet.base), line([[-29, 9], [29, 9]], METAL.cabinet.edge, 0.8), [-21, 21].map((x) => [circle(x, 13.5, 2, { fill: METAL.cabinet.shade, stroke: METAL.cabinet.edge, w: 0.6 }), line([[x - 1.2, 12.3], [x + 1.2, 14.7]], METAL.cabinet.edge, 0.6)]),
  turned('brass', [[-HALF, r - 0.8], [-3, r]]), hex('steel', -4, 4, r + 5),
];

export const wayOut = (r, { color }) => [line([[0, HALF], [0, 0]], color, 2 * r), polygon([[0, -HALF + 2], [-15, 4], [15, 4]], { fill: color, stroke: INK.black, w: 0.9 })];
