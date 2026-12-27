// The shopping list: letter paper on its side, copied from the owner's shopping list page.
import { planTitle } from '../../plan/config.js';
import { boldText, group, page, text } from '../svg.js';
import { grouped } from './groups.js';
import { COLUMNS, PAD, PAINT, SIZE, band, drawRow, layRow, rule } from './row.js';
import { widthOf } from './wrap.js';

/** 100 for each inch of paper. */
const PAPER = Object.freeze({ width: 1100, height: 850 });
const LEFT = COLUMNS[0].left;
const HEADS = { top: 108, height: 22 };
const FIRST = HEADS.top + HEADS.height;
const BOTTOM = 795;
const HEADING = 22;
const WORDS = {
  always: 'Ref = number on the drawing. Green = using. Quantities are the total for the whole job.',
  priced: 'Prices are for one piece. Most SupplyHouse prices are your trade price. Orange = a guess.',
};

const headingItem = (heading, again) => ({ heading, height: HEADING, words: again ? `${heading} (continued)` : heading });
const heightOf = (items) => items.reduce((sum, { height }) => sum + height, 0);

/** Fills page after page. A heading stays with its first row and comes back when its rows go on. */
function split(groups, priced) {
  const rows = groups.flatMap(({ heading, rows: own }) => own.map((row, i) => ({ heading, first: i === 0, laid: layRow(row, priced) })));
  return rows.reduce((pages, { heading, first, laid }) => {
    const current = pages.at(-1);
    const more = [...(first ? [headingItem(heading, false)] : []), laid];
    if (current && FIRST + heightOf([...current, ...more]) <= BOTTOM) return [...pages.slice(0, -1), [...current, ...more]];
    return [...pages, [headingItem(heading, !first), laid]];
  }, []);
}

const drawHeading = ({ heading, words }, y) => group({ 'data-group': heading }, band(y, HEADING, PAINT.group), boldText(LEFT + PAD, y + 15.4, words, { size: SIZE }), rule(y + HEADING, 'heading-line'));

function heads() {
  const place = ({ name, left, right }) => (['Qty', 'Got it'].includes(name) ? (left + right - widthOf({ text: name, bold: true }, SIZE)) / 2 : left + PAD);
  return group({ 'data-part': 'heads' }, band(HEADS.top, HEADS.height, PAINT.head),
    COLUMNS.map((column) => group({ 'data-edge': `${column.left} ${column.right}` })), COLUMNS.map((column) => boldText(place(column), HEADS.top + 15.4, column.name, { size: SIZE })), rule(FIRST, 'head-line'));
}

function drawPage(plan, items, { number, count, priced }) {
  const title = `Shopping Inventory (${number} of ${count})`;
  const tops = items.map((_, i) => FIRST + heightOf(items.slice(0, i)));
  return page(PAPER.width, PAPER.height, `${title}: ${planTitle(plan)}`, [
    boldText(LEFT, 55, title, { size: 27 }), boldText(LEFT, 77, planTitle(plan), { size: 13.4, fill: PAINT.soft }),
    text(LEFT, 96, priced ? `${WORDS.always} ${WORDS.priced}` : WORDS.always, { size: priced ? 11.6 : 13.4, fill: PAINT.soft }),
    heads(), items.map((item, i) => (item.heading ? drawHeading(item, tops[i]) : drawRow(item, tops[i]))),
  ]);
}

/** Does every row have a price, or none? Half a price list would look finished when it is not. */
function hasPrices(rows) {
  const missing = rows.find((row) => !Number.isFinite(row.each));
  if (missing && rows.some((row) => Number.isFinite(row.each))) throw new Error(`The shopping list has no price for row "${missing.key}" (${missing.part})`);
  return !missing;
}

/** rows: from partsList (no prices anywhere) or from withPrices. Gives one SVG text per page. */
export function shoppingPages(plan, rows) {
  if (!rows.length) throw new Error('The shopping list is empty');
  const priced = hasPrices(rows);
  const pages = split(grouped(rows), priced);
  return pages.map((items, i) => drawPage(plan, items, { number: i + 1, count: pages.length, priced }));
}
