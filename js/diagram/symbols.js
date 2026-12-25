// The repeated symbols of the two drawings: tees, brass, valves, caps, numbers, pills, boxes, arrows.
import { COLOR, boldWidth, boldText, centered, circle, line, middle, part, polygon, rect } from './svg.js';

const FITTING = { stroke: COLOR.fittingEdge, w: 0.9 };

export const brass = (cx, cy, width, height) => centered(cx, cy, width, height, { ...FITTING, fill: COLOR.brass });
export const copper = (cx, cy, width, height = width) => centered(cx, cy, width, height, { ...FITTING, fill: COLOR.copper });
export const tee41 = (cx, cy) => part('tee41', copper(cx, cy, 20, 18));
export const tee42 = (cx, cy) => part('tee42', copper(cx, cy, 16));

const VALVE = { fill: COLOR.white, stroke: COLOR.black, w: 1.4 };
/** Bow-tie valve on a pipe that runs left to right. */
export const valveAcross = (cx, cy, halfW = 8, halfH = 8) =>
  polygon([[cx - halfW, cy - halfH], [cx - halfW, cy + halfH], [cx + halfW, cy - halfH], [cx + halfW, cy + halfH]], VALVE);
/** Bow-tie valve on a pipe that runs up and down. */
export const valveUpright = (cx, cy, halfW = 8, halfH = 9) =>
  polygon([[cx - halfW, cy - halfH], [cx + halfW, cy - halfH], [cx - halfW, cy + halfH], [cx + halfW, cy + halfH]], VALVE);

const blackBar = (cx, cy, width, height) => centered(cx, cy, width, height, { fill: COLOR.cap, w: 1.2 });
/** Capped end 14: a shutoff and a black bar. side is -1 when the pipe ends on the left, 1 on the right. */
export const cap14 = (x, y, side) => part('cap14', valveAcross(x, y, 9), blackBar(x + side * 14, y, 8, 18));
export const headerCap = (cx, cy) => part('cap52', blackBar(cx, cy, 18, 8));

const TURN = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
/** Solid arrow head. (x, y) is the tip. */
export function arrow(x, y, direction, { fill, length = 18, half = 9 }) {
  const [dx, dy] = TURN[direction];
  const [bx, by] = [x - dx * length, y - dy * length];
  return polygon([[x, y], [bx + dy * half, by + dx * half], [bx - dy * half, by - dx * half]], { fill });
}

/** Black circle with a white part number. */
export const badge = (cx, cy, value, r = 10) =>
  part('badge', circle(cx, cy, r, { fill: COLOR.black, stroke: null }), middle(cx, cy + 4.2, value, { size: 12, bold: true, fill: COLOR.white }));

const PILL_PAD = 12;
export const pillWidth = (value) => boldWidth(value, 12) + PILL_PAD;
export const pill = (cx, cy, value) =>
  part('pill', centered(cx, cy, pillWidth(value), 18, { stroke: COLOR.edge, w: 1.2, r: 9 }), middle(cx, cy + 4.2, value, { size: 12, bold: true, fill: COLOR.pillText }));

/** White rounded box with bold text in the middle. */
export const labelBox = (cx, cy, width, height, value, { size = 12, w = 1.4, r = 3 } = {}) =>
  [centered(cx, cy, width, height, { w, r }), middle(cx, cy + size * 0.36, value, { size, bold: true })];

/** Steel flex line: ribs with a collar at each end. */
export function flexLine(cx, top, height) {
  const ribs = Array.from({ length: Math.ceil(height / 5) - 1 }, (_, i) => top + 5 * (i + 1));
  const collar = (y) => rect(cx - 9, y, 18, 8, { fill: COLOR.steel, stroke: COLOR.edge, w: 0.9 });
  return part('flex23', rect(cx - 7, top, 14, height, { fill: COLOR.flex, stroke: COLOR.edge, w: 0.9 }),
    ribs.map((y) => line([[cx - 7, y], [cx + 7, y]], COLOR.rib, 0.7)), collar(top), collar(top + height - 8));
}

export const pumpWheel = (cx, cy, r, direction, fill) => {
  const [dx, dy] = TURN[direction];
  return [circle(cx, cy, r), arrow(cx + dx * 8, cy + dy * 8, direction, { fill, length: 16, half: 8 })];
};

export const heading = (x, y, value, fill) => boldText(x, y, value, { size: 13, fill });
