// One part of the shopping list: what is in each cell, how high it is, and how it is drawn.
import { centered, el, group, line, rect, text } from '../svg.js';
import { STORES, dollars, otherStores } from './stores.js';
import { widthOf, wrap } from './wrap.js';

export const PAINT = Object.freeze({ head: '#d5dde6', group: '#eef1f4', using: '#dcefdc', rule: '#bbbbbb', link: '#1a5fb4', gray: '#666666', soft: '#444444', guess: '#b45309', black: '#000000' });
const EDGES = [55, 116, 366, 452, 500, 628, 750, 878, 1001, 1045];
const HEADS = ['Ref', 'Item and where it goes', 'Size', 'Qty', ...STORES, 'Got it'];
/** The columns, left to right: {name, left, right}. */
export const COLUMNS = Object.freeze(HEADS.map((name, i) => Object.freeze({ name, left: EDGES[i], right: EDGES[i + 1] })));
const ITEM = HEADS[1];
export const PAD = 5.5;
export const SIZE = 12.2;
const LINE = 14.2;
const ABOVE = 4;
const LINK = /^https:\/\/[^\s"<>]+$/;

/** The name of the store the part is bought at. It is a link only when the parts list has one. */
function storeName({ link, store, key }) {
  if (link && !LINK.test(link)) throw new Error(`The link of row "${key}" must start with https://`);
  return link ? { text: store || 'Store page', href: link, fill: PAINT.link } : { text: store || 'Any store' };
}
const priceOf = (row, priced) => (priced && !row.guess ? [{ text: dollars(row.each), bold: true }] : []);

/** Lines under the item name. A guess is never put beside a store, because no store gave that price. */
const itemLines = (row, { priced, rest, width }) => [
  ...wrap([{ text: row.part }], width, SIZE), ...wrap([{ text: row.where, fill: PAINT.gray }], width, SIZE),
  ...(STORES.includes(row.store) ? [] : wrap([storeName(row), ...priceOf(row, priced)].map((piece) => ({ ...piece, using: true })), width, SIZE)),
  ...(priced && row.guess ? wrap([{ text: `guess ${dollars(row.each)}`, fill: PAINT.guess, bold: true, whole: true }], width, SIZE) : []),
  ...wrap(rest.map((words) => ({ text: words, fill: PAINT.gray })), width, SIZE),
];

function storeLines(row, store, { priced, columns, width }) {
  const own = row.store === store ? wrap([storeName(row), ...priceOf(row, priced)], width, SIZE) : [];
  const others = (columns[store] ?? []).flatMap((words) => wrap([{ text: words }], width, SIZE));
  return own.length + others.length ? [...own, ...others] : [[{ text: '-', x: 0 }]];
}

/** row -> {row, cells: {column: lines}, height}. priced: the rows come from withPrices. */
export function layRow(row, priced) {
  const { columns, rest } = otherStores(priced ? row.other : '');
  const linesFor = ({ name, left, right }) => {
    const width = right - left - 2 * PAD;
    if (name === ITEM) return itemLines(row, { priced, rest, width });
    if (STORES.includes(name)) return storeLines(row, name, { priced, columns, width });
    return wrap([{ text: { Ref: row.no, Size: row.size || '-', Qty: String(row.qty), 'Got it': '' }[name] }], width, SIZE);
  };
  const cells = Object.fromEntries(COLUMNS.map((column) => [column.name, linesFor(column)]));
  return { row, cells, height: LINE * Math.max(2, ...Object.values(cells).map((lines) => lines.length)) + 2 * ABOVE };
}

function drawPiece(piece, x, y) {
  const word = text(x, y, piece.text, { size: SIZE, bold: piece.bold, fill: piece.fill });
  if (!piece.href) return word;
  return [el('a', { href: piece.href, target: '_blank', rel: 'noopener noreferrer' }, word), line([[x, y + 1.6], [x + widthOf(piece, SIZE), y + 1.6]], piece.fill, 0.8)];
}

function drawCell({ name, left, right }, { row, cells, height }, y) {
  if (name === 'Got it') return group({ 'data-cell': name }, centered((left + right) / 2, y + height / 2, 14, 14, { w: 1.6 }));
  const lines = cells[name];
  const top = y + (height - LINE * lines.length) / 2;
  const across = name === 'Qty' ? (right - left - widthOf(lines[0][0], SIZE)) / 2 : PAD;
  const green = (yTop, h) => rect(left, yTop, right - left, h, { fill: PAINT.using, stroke: 'none', w: 0 });
  const using = lines.filter(([piece]) => piece.using).length;
  return group({ 'data-cell': name },
    name === row.store ? group({ 'data-part': 'using' }, green(y + 0.5, height - 1)) : '',
    using ? group({ 'data-part': 'using' }, green(top + LINE * lines.findIndex(([piece]) => piece.using), LINE * using)) : '',
    lines.map((pieces, i) => pieces.map((piece) => drawPiece(piece, left + across + piece.x, top + LINE * i + 11))));
}

const [START, END] = [EDGES[0], EDGES.at(-1)];
export const rule = (y, name) => line([[START, y], [END, y]], PAINT.rule, 1, { 'data-part': name });
/** A colored strip. It leaves the thin lines above and below it free. */
export const band = (y, height, fill) => rect(START, y + 0.5, END - START, height - 1, { fill, stroke: 'none', w: 0 });

/** laid (from layRow) with its top at y. */
export const drawRow = (laid, y) => group({ 'data-key': laid.row.key }, COLUMNS.map((column) => drawCell(column, laid, y)), rule(y + laid.height, 'row-line'));
