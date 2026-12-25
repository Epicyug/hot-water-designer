// The count list at the bottom of page 1.
import { COLOR, group, text, textThenBold } from './svg.js';

const ROWS = 3;
const NOTES = [
  'Solid black bar = capped end 14, for adding more later.  Bumps = pipes cross, not joined.  Not to scale.',
  'Next page: every fitting, in order. Then the parts list.',
];

/** Read down each column: [data key, words, count]. */
export const legendItems = ({ heaters: h, tanks: t, pumps: p }) => [
  ['heater', 'Rinnai CX199IN', h], ['tank', 'Storage tank TJV-120M', t], ['pump', 'B&G PL-36B pump', p],
  ['bv', 'Balancing valve BV', h], ['relief7', 'Relief valve 1 in, 7', t], ['iv', 'IV kit, relief valve', h],
  ['s112', '1-1/2 S shutoff', 4 * t + 1], ['s1', '1 in S shutoff', 2 * h], ['cv1', '1 in CV, one per pump', p],
  ['cap14', 'Capped end 14', 6], ['tee41', 'Tee 2 x 2 x 1-1/2, 41', 4 * t + 1], ['tee42', 'Tee 2 x 2 x 1, 42', 2 * h + 2 * p],
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function legend(L, plan) {
  const left = L.width < 1425 ? 500 : 540;
  const step = clamp((L.width - 235 - left) / 3, 195, 295);
  const items = legendItems(plan).map(([key, words, count], i) =>
    group({ 'data-legend': key, 'data-count': count }, textThenBold(left + step * Math.floor(i / ROWS), 930 + L.down + 24 * (i % ROWS), words, `(${count})`)));
  return [items, NOTES.map((note, i) => text(left, 1016 + L.down + 20 * i, note, { size: 12, fill: COLOR.note }))];
}
