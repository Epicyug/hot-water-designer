// What every shared page has around the drawing: title, warnings, key and notes.
import { planTitle } from '../../plan/config.js';
import { group, middle, page, rect, text } from '../svg.js';
import { keyHeight, partsKey } from './parts-key.js';
import { PRINT, paperScale, printLabels } from './print-labels.js';
import { INK } from './shapes.js';

const WARNING_ROW = 15;
const WARNING_CHAR = 5.6;
const RED = '#b00020';
const KEY_COLUMN = 215;
const KEY_TEXT = 9.4;
const SHAPE = 1.6; // width of a page for each unit of drawing height
export const MARGIN = 40;
export const NOTES = Object.freeze({
  counts: '13, 28, 44 and 47: the total also counts pieces that are not drawn here.  Black bar = capped end, for adding more later.  Not to scale.',
  under: 'The main pipes drawn under the floor line run above the floor in the room.',
  rows: 'A, B and C: the pipe or cable goes on at the same letter in the other row. It is one piece, with nothing added there.',
  check: 'A licensed plumber and gas fitter must check this design.',
});

export const titleBox = (x, y, title) => [rect(x - 240, y, 480, 32, { w: 1.6, r: 6 }), middle(x, y + 22, title, { size: 18, bold: true })];
export const warningHeight = (rows) => (rows.length ? WARNING_ROW * rows.length + 18 : 0);
export const warningBox = (x, y, rows) => {
  const width = Math.max(0, ...rows.map((row) => row.length)) * WARNING_CHAR + 24;
  return rows.length ? [rect(x - width / 2, y, width, WARNING_ROW * rows.length + 9, { stroke: RED, w: 2, r: 4 }), rows.map((row, i) => middle(x, y + 16 + WARNING_ROW * i, row, { size: 10.5, bold: true, fill: RED }))] : [];
};
export const moved = (dy, ...children) => group({ transform: `translate(0 ${dy})` }, children);

/** The key, the notes and the size of a page under a drawing that ends at height y, with a key of the given scale. */
const under = (rows, count, width, y, scale) => {
  const inner = (width - 2 * MARGIN) / scale;
  const columns = Math.max(1, Math.floor(inner / KEY_COLUMN));
  const end = y + keyHeight(rows, columns) * scale;
  return { scale, inner, columns, end, height: end + (12 + 13 * count) * scale };
};
/** A bigger key makes a higher page, and a higher page needs a bigger key: a few rounds are enough. */
const keyRoom = (...page) => Array.from({ length: 6 }).reduce((last) => under(...page, Math.max(1, PRINT.key / KEY_TEXT / paperScale(page[2], last.height))), under(...page, 1));

/** Key, notes and page size, under a drawing that ends at height y. heading: title and warnings. */
export function finish(plan, rows, inside, y, notes, drawing, heading = null, top = 0) {
  const width = heading ? Math.max(inside, y * SHAPE) : inside; // a high page gets wider, so the key takes fewer rows
  const room = heading ? keyRoom(rows, notes.length, width, y) : under(rows, notes.length, width, y, 1);
  const aside = (width - inside) / 2;
  const { scale, inner, columns, end, height } = room;
  const key = partsKey(rows, scale === 1 ? { x: MARGIN, y, width: inner, columns } : { x: 0, y: 0, width: inner, columns });
  const shifted = (...nodes) => group({ transform: `translate(${aside} 0)` }, nodes);
  const readable = heading ? [shifted(heading), printLabels([shifted(drawing)].flat(Infinity).join(''), paperScale(width, height), [4, top, width - 4, y - 8 * scale])] : drawing;
  return page(width, height, planTitle(plan), [
    readable, scale === 1 ? key : group({ transform: `translate(${MARGIN} ${y}) scale(${scale})` }, key), notes.map((note, i) => text(MARGIN, end + (10 + 13 * i) * scale, note, { size: 9 * scale, fill: INK.gray })),
  ]);
}
