// The pictures of page 2 by name, and its number circles and pills. The pictures themselves are in fittings/.
import { el, part } from './svg.js';
import { pill as smallPill, pillWidth as smallPillWidth, tag } from './detail/shapes.js';
import * as E from './fittings/equipment.js';
import * as J from './fittings/joints.js';
import { RADIUS, upsideDown } from './fittings/metal.js';
import * as V from './fittings/valves.js';

/** Page 2 has more units to the inch than page 1, so the circles are drawn this much bigger. */
const SCALE = 1.4;
const PILL_TEXT = 11.8;

/** Black circle with a white part number. */
export const badge = (x, y, value) => el('g', { transform: `translate(${x} ${y}) scale(${SCALE})` }, tag(0, 0, value));
export const pill = (x, y, value) => smallPill(x, y, value, PILL_TEXT);
export const pillWidth = (value) => smallPillWidth(value, PILL_TEXT);

const male = (r) => J.maleAdapter(r);
const reducing = (r) => J.maleAdapter(r, small);
/** The recirculating line meets the 1-1/2 in city pipe. Everything else meets a 2 in or bigger main. */
const intoMain = (r, options) => J.intoTee(r, { ...options, main: r === small ? city : main });
const flipped = (draw) => (...values) => upsideDown(draw(...values));
const [small, city, main] = [RADIUS['3/4'], RADIUS['1-1/2'], RADIUS[2]];
/** Each one: (half the width of the pipe, {color, last}) -> SVG around 0,0. up and down say where the press end, the small end, the flange or the branch points. */
const PICTURES = {
  pipe: J.tube, nipple: J.nipple, 'coupling-up': J.coupling, 'coupling-down': flipped(J.coupling), 'union-up': J.union,
  'press-up': male, 'press-down': flipped(male), 'reduce-up': reducing, 'reduce-down': flipped(reducing),
  'female-up': J.femaleAdapter, 'female-down': flipped(J.femaleAdapter), elbow: J.elbow,
  tee: J.sideTee, 'tee-small': (r, o) => J.sideTee(r, { ...o, branch: small }), 'tee-thread': (r, o) => J.threadTee(r, { ...o, branch: small }),
  'tee-up': J.intoTee, 'tee-down': flipped(J.intoTee), 'main-up': intoMain, 'main-down': flipped(intoMain),
  'thread-down': flipped((r, o) => J.intoThreadTee(r, { ...o, main: city })),
  valve: V.pressValve, 'valve-thread': V.threadValve, 'iv-cold': V.coldIsolation, 'iv-hot': V.hotIsolation, 'iv-cold-down': flipped(V.coldIsolation),
  'flange-down': V.flangeValve, 'flange-up': flipped(V.flangeValve), 'drain-down': V.drainFlangeValve, 'check-swing': V.swingCheck, 'check-spring': V.springCheck, capped: V.cappedEnd,
  pump: E.circulator, 'pump-small': E.smallCirculator, relief: E.reliefValve, flex: E.flexHose, vessel: E.vessel,
  tank: E.tankPort, 'tank-down': flipped(E.tankPort), heater: E.heaterPort, 'heater-down': flipped(E.heaterPort), out: E.wayOut,
};
export const KINDS = Object.freeze(Object.keys(PICTURES));

/** (x, y) is the middle of the row, on the pipe. size: of the pipe, in inches. scale: 1 in a line, smaller in a list. */
export function picture(kind, x, y, { size, color, last = false, scale = 1 }) {
  const draw = PICTURES[kind];
  if (!draw) throw new Error(`Page 2 has no picture called "${kind}"`);
  return el('g', { transform: `translate(${x} ${y}) scale(${scale})` }, part(kind, draw(RADIUS[size], { color, last })));
}
