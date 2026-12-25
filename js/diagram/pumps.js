// The pumps between the two headers, the aquastat and the pump control.
import { COLOR, boldText, line, part, pipe, text } from './svg.js';
import { badge, brass, labelBox, pumpWheel, tee42, valveAcross } from './symbols.js';

const pumpRow = (L, y, runs) => {
  const { leftHeader: a, rightHeader: b, pumpCenter: c } = L;
  return [
    pipe('pump', [[a, y], [b, y]], COLOR.cold, 6), tee42(a, y), tee42(b, y),
    part('fs1', valveAcross(c - 32, y, 9)), part('fs1', valveAcross(c + 32, y, 9)), brass(c - 46, y, 9, 13), brass(c + 46, y, 9, 13),
    part('pump', pumpWheel(c, y, 19, 'left', COLOR.cold)), part('cv1', labelBox(a + 58, y, 34, 20, 'CV')),
    boldText(b - 12, y - 10, runs ? 'Runs' : 'Spare', { size: 12, anchor: 'end' }),
  ];
};

const wire = (points) => line(points, COLOR.black, 1.6, { 'data-line': 'wire' });

const aquastat = (L) => {
  const x = L.rightHeader;
  return [wire([[L.tankCenters[0] - 30, 600 + L.down], [x + 22, 600 + L.down], [x + 22, 552]]),
    part('aquastat5', labelBox(x + 24, 534, 72, 36, 'Aquastat', { size: 13, w: 1.5, r: 4 })), badge(x + 24.5, 502, '5', 11)];
};

/** Two pumps or more: the aquastat tells the pump control, and that runs the pumps. */
const viaControl = (L) => [
  wire([[L.rightHeader - 2, 552], [L.rightHeader - 2, 575], [L.leftHeader + 174, 575]]),
  line([[L.pumpCenter - 16, 594], [L.pumpCenter - 16, 612]], COLOR.power, 2, { 'data-line': 'wire' }),
  part('control16', labelBox(L.leftHeader + 122, 575, 104, 38, 'Pump control', { size: 13, w: 1.5, r: 4 })), badge(L.leftHeader + 54, 570, '16', 11),
  text(L.pumpCenter - 8, 611.5, 'to pumps', { size: 11, fill: COLOR.power }),
];

/** One pump: the aquastat wire goes straight to it. */
const straightToPump = (L) => [
  wire([[L.rightHeader - 2, 552], [L.rightHeader - 2, 575], [L.pumpCenter, 575], [L.pumpCenter, 621]]),
  text(L.pumpCenter - 8, 600, 'to pump', { size: 11, fill: COLOR.power, anchor: 'end' }),
];

export const pumps = (L, plan) => [
  L.pumpRows.map((y, i) => pumpRow(L, y, i < plan.running)), aquastat(L), plan.pumps > 1 ? viaControl(L) : straightToPump(L),
];
