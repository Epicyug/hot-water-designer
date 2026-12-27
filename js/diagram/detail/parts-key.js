// The key along the bottom: number, name, and the total for the whole job. The counts come from the parts list itself.
import { group, textThenBold } from '../svg.js';
import { pill, pillWidth, tag } from './shapes.js';

/** Short names for the numbers on the drawing. Pipe, vents and small supplies are only in the parts list. */
export const KEY_NAMES = Object.freeze({
  1: 'nipple 2 x 4', 2: 'coupling 2 x 1-1/2', 3: 'coupling 2 x 1', 4: 'cap 2 in', 5: 'aquastat', 6: 'press adapter 1 x 3/4', 7: 'tank relief valve 1 in', 8: 'aquastat well', 9: 'nipple 1-1/2 x 3', 10: 'dielectric union 1-1/2',
  11: 'drain pan', 13: 'heater link cable', 14: 'capped end 2 in', 15: 'mixing valve', 16: 'pump control', 17: 'press adapter 1-1/2', 18: 'tank drain valve', 21: '90 elbow 1-1/2 press', 23: 'stainless flex line 3/4', 26: 'nipple 3/4 x 2',
  27: 'press adapter 1 in', 28: '90 elbow 1 in press', 30: 'gas shutoff 3/4', 39: 'condensate drain pipe', 41: 'tee 2 x 2 x 1-1/2', 42: 'tee 2 x 2 x 1', 44: '90 elbow 2 in press', 45: 'tee 1-1/2 x 3/4, threaded', 46: 'tee 1-1/2 x 3/4 press',
  47: 'press adapter 3/4', 48: '90 elbow 3/4 press', 53: 'press adapter 2 in', 54: 'tee 1 in press', 55: 'press adapter 2 in, female', 56: 'tee 2 x 2 x 2',
  58: '90 elbow 2-1/2 in press', 59: 'capped end 2-1/2 in', 60: 'tee 2-1/2 x 2-1/2 x 1', 61: 'tee 2-1/2 x 2-1/2 x 1-1/2', 62: 'tee 2-1/2 x 2-1/2 x 2',
  64: '90 elbow 3 in press', 65: 'capped end 3 in', 66: 'tee 3 x 3 x 1', 67: 'tee 3 x 3 x 1-1/2', 68: 'tee 3 x 3 x 2', 69: 'tee 1-1/2 press', P: 'bronze pump, 1/6 HP', R: 'recirculating pump', E: 'expansion tank', IV: 'IV kit with relief valve',
  '1 in S': 'shutoff 1 in', '1-1/2 S': 'shutoff 1-1/2', '2 in S': 'shutoff 2 in', '3/4 S': 'shutoff 3/4', '1 in CV': 'check valve 1 in', '1-1/2 CV': 'check valve 1-1/2', '3/4 CV': 'check valve 3/4', '1 inch FS': 'pump flange shutoffs', '3/4 FS': 'flange shutoffs, drain',
});
const PAIRS = new Set(['1 inch FS', '3/4 FS']);
const ROW = 14.6;

const quantity = ({ no, qty }) => (PAIRS.has(no) ? `(${qty} ${qty === 1 ? 'pair' : 'pairs'})` : `(${qty})`);

function item(row, x, y) {
  const wide = row.no.length > 2;
  const mark = wide ? pill(x + pillWidth(row.no, 7.5) / 2, y, row.no, 7.5) : group({ transform: `translate(${x + 7} ${y}) scale(0.78)` }, tag(0, 0, row.no));
  const left = x + (wide ? pillWidth(row.no, 7.5) + 5 : 18);
  return group({ 'data-key': row.no, 'data-count': row.qty }, mark, textThenBold(left, y + 3.3, KEY_NAMES[row.no], quantity(row), { size: 9.4 }));
}

/** Reads down each column, numbers first. */
export function partsKey(rows, { x, y, width, columns }) {
  const shown = rows.filter(({ no }) => Object.hasOwn(KEY_NAMES, no));
  const perColumn = Math.ceil(shown.length / columns);
  return shown.map((row, i) => item(row, x + (width / columns) * Math.floor(i / perColumn), y + ROW * (i % perColumn)));
}
export const keyHeight = (rows, columns) => ROW * Math.ceil(rows.filter(({ no }) => Object.hasOwn(KEY_NAMES, no)).length / columns);
