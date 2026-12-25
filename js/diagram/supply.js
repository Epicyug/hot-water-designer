// Bottom left: city water with the expansion tank, and the recirculating line. The same for every plan.
import { COLOR, boldText, centered, middle, part, pipe, text } from './svg.js';
import { arrow, brass, copper, heading, labelBox, pill, pumpWheel, tee41, valveAcross, valveUpright } from './symbols.js';
import { MAINS } from './layout.js';

const cityWater = (y, main) => [
  pipe('city', [[20, y], [MAINS.cityJoin, y], [MAINS.cityJoin, main]], COLOR.cold, 6), tee41(MAINS.cityJoin, main),
  arrow(33, y, 'right', { fill: COLOR.cold }), part('s112', valveAcross(75, y, 11)), pill(75, y + 22, '1-1/2 S'),
  part('cv112', labelBox(150, y, 62, 20, '1-1/2 CV')), heading(14, y - 16, 'City water in, 1-1/2 in', COLOR.cold),
];

const expansionTank = (y) => [
  part('tee45', copper(265, y, 20, 18)), brass(265, y - 14, 9, 10), part('s34', valveUpright(265, y - 25, 8, 7)),
  part('expansion', centered(265, y - 50, 36, 34, { fill: COLOR.expansion, w: 1.6, r: 10 }), middle(265, y - 45, 'E', { size: 14, bold: true })),
  pill(306, y - 25, '3/4 S'),
];

const recirculation = (y, city) => [
  pipe('recirc', [[20, y], [380, y], [380, city]], COLOR.hot, 5), part('tee46', copper(380, city, 18)), arrow(31, y, 'right', { fill: COLOR.hot, length: 14, half: 7 }),
  part('fs34', valveAcross(185, y)), part('fs34', valveAcross(245, y)), brass(171, y, 8, 11), brass(259, y, 8, 11),
  part('recirc-pump', pumpWheel(215, y, 16, 'right', COLOR.hot)), part('cv34', labelBox(320, y, 50, 20, '3/4 CV')),
  heading(14, y + 24, 'Back from rooms, 3/4 in', COLOR.hot), boldText(210, y + 33, 'R', { size: 14 }), text(232, y + 33, 'recirculating pump', { size: 12 }),
];

export const supply = (L) => {
  const city = MAINS.city + L.down;
  return [recirculation(MAINS.recirc + L.down, city), cityWater(city, L.coldIn), expansionTank(city)];
};
