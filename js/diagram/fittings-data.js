// Page 2 as data. A row is [symbol, label, words].
//   symbol: port, valve, brass, copper, flex, box, pump, or pipe (nothing on the line)
//   label:  a number is a black circle, words are a pill, null is no label (ports)
import { COLOR } from './svg.js';

const { cold, hot, relief } = COLOR;
const HEATER_TOP = [
  ['brass', 26, 'nipple 3/4 x 2'], ['brass', 25, 'coupling 1 x 3/4'], ['brass', 24, 'nipple 1 x 2'],
  ['flex', 23, 'flex line 1 in'], ['brass', 22, 'nipple 1 x 3'], ['valve', '1 in S', 'shutoff'],
];
const DIELECTRIC_TO_TANK = [
  ['brass', 10, 'dielectric union'], ['brass', 9, 'nipple 1-1/2 x 3'], ['brass', 2, 'coupling 2 x 1-1/2'], ['brass', 1, 'nipple 2 x 4'],
];

/** Each run: column 0-3, y of its first row, per = heaters | tanks | pumps, or missing for "Once". */
export const RUNS = [
  { column: 0, y: 140, title: 'Heater, cold side', color: cold, per: 'heaters', rows: [
    ['port', null, 'Heater IN'], ['valve', 'IV', 'shutoff'], ...HEATER_TOP,
    ['brass', 27, 'press adapter 1 in'], ['pipe', 19, 'copper 1 in'], ['copper', 42, 'tee, to-heaters main']] },
  { column: 0, y: 580, title: 'Pump', color: cold, per: 'pumps', rows: [
    ['copper', 42, 'tee, from-tanks header'], ['brass', 27, 'press adapter 1 in'], ['valve', '1 inch FS', 'flange shutoff'], ['pump', 'P', 'PL-36B'],
    ['valve', '1 inch FS', 'flange shutoff'], ['brass', 27, 'press adapter 1 in'], ['box', '1 in CV', 'check, arrow to heater'], ['copper', 42, 'tee, to-heaters header']] },
  { column: 1, y: 140, title: 'Heater, hot side', color: hot, per: 'heaters', rows: [
    ['port', null, 'Heater OUT'], ['valve', 'IV', 'shutoff + relief valve'], ...HEATER_TOP,
    ['brass', 22, 'nipple 1 x 3'], ['box', 12, 'balancing valve 1 in'], ['brass', 27, 'press adapter 1 in'], ['pipe', 19, 'copper 1 in'], ['copper', 42, 'tee, heated main']] },
  { column: 1, y: 620, title: 'City water in', color: cold, rows: [
    ['valve', '1-1/2 S', 'shutoff'], ['box', '1-1/2 CV', 'check valve'], ['copper', 45, 'tee to expansion tank'],
    ['copper', 46, 'tee from recirculating line'], ['copper', 21, 'elbow 1-1/2'], ['copper', 41, 'tee, cold in main']] },
  { column: 1, y: 870, title: 'Expansion tank', color: cold, rows: [
    ['copper', 45, 'tee, 3/4 thread branch'], ['brass', 26, 'nipple 3/4 x 2'], ['valve', '3/4 S', 'shutoff'], ['port', 'E', 'tank, stands on floor']] },
  { column: 2, y: 140, title: 'Tank, hot out', color: hot, per: 'tanks', rows: [
    ['copper', 41, 'tee, hot out main'], ['pipe', 20, 'copper 1-1/2'], ['valve', '1-1/2 S', 'shutoff'], ...DIELECTRIC_TO_TANK, ['port', null, 'Tank top port']] },
  { column: 2, y: 440, title: 'Tank, cold in', color: cold, per: 'tanks', rows: [
    ['copper', 41, 'tee, cold in main'], ['valve', '1-1/2 S', 'shutoff'], ['copper', 21, 'elbow 1-1/2'], ...DIELECTRIC_TO_TANK, ['port', null, 'Tank rear bottom port']] },
  { column: 2, y: 740, title: 'Recirculating line', color: hot, rows: [
    ['brass', 47, 'press adapter 3/4'], ['valve', '3/4 FS', 'flange with drain'], ['pump', 'R', 'pump'], ['valve', '3/4 FS', 'flange shutoff'],
    ['brass', 47, 'press adapter 3/4'], ['box', '3/4 CV', 'check valve'], ['copper', 48, 'elbow 3/4'], ['copper', 46, 'tee, city water line']] },
  { column: 3, y: 140, title: 'Tank, heated water in', color: hot, per: 'tanks', rows: [
    ['copper', 41, 'tee, heated main'], ['valve', '1-1/2 S', 'shutoff'], ['copper', 21, 'elbow 1-1/2'], ['brass', 17, 'press adapter 1-1/2'],
    ['brass', 2, 'coupling 2 x 1-1/2'], ['brass', 1, 'nipple 2 x 4'], ['port', null, 'Tank middle front port']] },
  { column: 3, y: 440, title: 'Tank, water to pumps', color: cold, per: 'tanks', rows: [
    ['port', null, 'Tank low front port'], ['brass', 1, 'nipple 2 x 4'], ['brass', 2, 'coupling 2 x 1-1/2'], ['brass', 17, 'press adapter 1-1/2'],
    ['copper', 21, 'elbow 1-1/2'], ['valve', '1-1/2 S', 'shutoff'], ['copper', 41, 'tee, from-tanks main']] },
  { column: 3, y: 740, title: 'Relief valve, tank', color: relief, per: 'tanks', rows: [
    ['port', null, 'Tank 1 in port, upper front'], ['box', 7, 'relief valve 1 in, no shutoff'], ['brass', 27, 'press adapter 1 in'],
    ['copper', 28, 'elbow 1 in'], ['pipe', 19, 'copper, open end at floor']] },
];

/** Short lists without a pipe beside them. */
export const LISTS = [
  { column: 3, y: 946, step: 26, title: 'Relief valve, heater', color: relief, per: 'heaters', indent: 48, rows: [[47, 'adapter 3/4, then'], [29, 'copper, open end at floor']] },
  { column: 0, y: 884, step: 28, title: 'Main pipe corners and ends', color: COLOR.black, titleGap: 25, indent: 12, rows: [
    [44, 'elbow 2 in (5)'], [52, 'cap 2 in, pump headers (2)'], [14, 'capped end with shutoff (6)'], [53, 'adapter 2 in, mixing valve (3)']] },
];

export const FOOTNOTE = 'The relief valve sits in the tank port with nothing between them. Use thread sealant on every threaded joint. Exact port heights: see the A. O. Smith drawing.';
