// Aquastat 5 beside tank 1, the pump control 16, and the wires to every pump.
import { line } from '../svg.js';
import { PUMP } from './loop-lines.js';
import { INK, labelBox, tag } from './shapes.js';
import { TANK } from './tank-side.js';

const WIRE = 510; // height of the wire along the pumps
const UNDER = 690; // where it passes under a tank
const BOX = { from: 205, half: 22 };

/** A wire, with a thin white edge where it passes over a pipe. */
const wire = (points, color, width) => [line(points, INK.white, width + 4), line(points, color, width, { 'data-line': 'wire' })];
const orange = (points) => wire(points, INK.wire, 2);
const pumpX = (P) => P.coldTee + PUMP.center;
const toPump = (P, dy = 0) => orange([[pumpX(P), WIRE + dy], [pumpX(P), PUMP.y - 20 + dy]]);

/** From one group to the next: level with the pumps, but under any tank between them. */
const between = (a, b, tanks) => {
  const [from, to] = [a.start + 40, b.left - 14];
  const blocked = tanks.some(({ cx }) => cx > from && cx < to);
  return blocked ? [[pumpX(a), WIRE], [from, WIRE], [from, UNDER], [to, UNDER], [to, WIRE], [pumpX(b), WIRE]] : [[pumpX(a), WIRE], [pumpX(b), WIRE]];
};

export function controls(L) {
  const [first] = L.tanks;
  const [row, lower] = L.rows;
  const { side } = first;
  const x = first.cx - BOX.from * side;
  const many = L.rows.flat().length > 1;
  const top = many ? WIRE - 62 : WIRE;
  const toWell = x + 29 * side;
  const out = x - BOX.half * side; // the side of the box that faces the pumps
  const down = out - 10 * side;
  const dy = L.rowPitch;
  return [
    orange([[out, WIRE], [pumpX(row[0]), WIRE]]), row.slice(1).map((P, i) => orange(between(row[i], P, L.tanks))), row.map((P) => toPump(P)),
    lower ? [orange([[down, WIRE], [down, WIRE + dy], [pumpX(lower.at(-1)), WIRE + dy]]), lower.map((P) => toPump(P, dy))] : '',
    many ? line([[x, top + 14], [x, WIRE - 14]], INK.black, 1.5, { 'data-line': 'wire' }) : '',
    wire([[x + BOX.half * side, top], [toWell, top], [toWell, TANK.well], [first.cx - 48 * side, TANK.well]], INK.black, 1.5),
    labelBox('aquastat5', x, top, 44, 28, ['Aquastat'], 8.5), tag(x, top - 25, '5'), many ? [labelBox('control16', x, WIRE, 44, 28, ['Pump', 'control'], 8.5), tag(x, WIRE + 25, '16')] : '',
  ];
}
