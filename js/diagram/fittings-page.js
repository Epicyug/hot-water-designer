// Page 2: every fitting, in order. All of it is drawn from fittings-data.js, with the pictures of symbols.js.
import { planTitle } from '../plan/config.js';
import { boldText, group, middle, page, rect, text } from './svg.js';
import { INK, pipe } from './detail/shapes.js';
import { HALF, RADIUS } from './fittings/metal.js';
import { badge, picture, pill, pillWidth } from './symbols.js';
import { FOOTNOTE, listsFor, runsFor } from './fittings-data.js';
import { textWidth } from '../pdf/font-widths.js';

const titleOf = (plan) => `${planTitle(plan)}: every fitting, in order`;
/** The page grew from 1700 to 1820 wide for bigger pictures, so its words grew too and print as large as before. */
const SIZE = { width: 1820, height: 1164 };
const TITLE = { y: 60, size: 26, height: 46, pad: 24 };
const COLUMN = { first: 44, pitch: 352, top: 100 };
const ROW = 2 * HALF;
/** From the left side of a column to the pipe, and to the numbers. */
const LINE = 32;
const LABEL = 70;
const WORDS = 14;
const LINES_APART = 15.5;
const HEAD = { title: 14, per: 31, height: 40 };
const GAP = 20;
const LIST = { row: 30, picture: 0.58, height: 22 };
const PER = { heaters: 'Per heater', tanks: 'Per tank', pumps: 'Per pump', units: 'Per unit' };

/** One or two lines, their middle at height y. */
const words = (x, y, value, { size = WORDS, fill } = {}) => {
  const lines = value.split('\n');
  return lines.map((part, i) => text(x, y + size * 0.35 + (i - (lines.length - 1) / 2) * (size + LINES_APART - WORDS), part, { size, fill }));
};

function label(left, y, mark, value) {
  if (mark === null) return words(left + LABEL, y, value);
  if (/^(\d+|[A-Z])$/.test(mark)) return [badge(left + LABEL + 12, y, mark), words(left + LABEL + 30, y, value)];
  const width = pillWidth(mark);
  return [pill(left + LABEL + width / 2, y, mark), words(left + LABEL + width + 7, y, value)];
}

const howMany = (per, plan) => (per ? `${PER[per]} (${per === 'units' ? plan.tanks : plan[per]})` : 'Once');

/** Copper pipe has the water color along both sides. All other parts meet each other, so nothing is behind them. */
const water = (kind, x, y, { size = '1', color }) => (kind === 'pipe' ? pipe('run', [[x, y - HALF], [x, y + HALF]], color, 2 * RADIUS[size] + 5) : '');

function run(item, plan, left, top) {
  const { title, color, per, rows, size = '1' } = item;
  const x = left + LINE;
  const at = (i) => top + HEAD.height + HALF + ROW * i;
  return group({ 'data-run': title },
    boldText(left, top + HEAD.title, title, { size: 17, fill: color }), text(left, top + HEAD.per, howMany(per, plan), { size: 13, fill: INK.gray }),
    rows.map(([kind, mark, value, own], i) => group({ 'data-row': kind }, water(kind, x, at(i), item), picture(kind, x, at(i), { size: own ?? size, color, last: i === rows.length - 1 }), label(left, at(i), mark, value))));
}

function list({ title, color, rows, note }, left, top) {
  const at = (i) => top + LIST.height + LIST.row * (i + 0.5);
  return group({ 'data-run': title },
    boldText(left, top + HEAD.title, title, { size: 17, fill: color }),
    rows.map(([kind, mark, value, size = '1'], i) => [picture(kind, left + LINE / 2 + 4, at(i), { size, last: true, color: INK.gray, scale: LIST.picture }), badge(left + LINE + 20, at(i), mark), words(left + LINE + 38, at(i), value)]),
    note ? words(left, at(rows.length) + 4, note, { size: 12.4, fill: INK.gray }) : '');
}

const heightOf = ({ rows }) => HEAD.height + ROW * rows.length;
/** Stacks what is in each column, from the top. */
function columns(plan) {
  const [runs, lists] = [runsFor(plan), listsFor(plan)];
  const inColumn = (items, item) => items.filter(({ column }) => column === item.column);
  const heightAbove = (items) => items.reduce((sum, item) => sum + heightOf(item) + GAP, 0);
  const left = ({ column }) => COLUMN.first + COLUMN.pitch * column;
  return [
    runs.map((item) => run(item, plan, left(item), COLUMN.top + heightAbove(inColumn(runs, item).slice(0, inColumn(runs, item).indexOf(item))))),
    lists.map((item) => list(item, left(item), COLUMN.top + heightAbove(inColumn(runs, item)))),
  ];
}

function titleBox(title) {
  const width = textWidth(title, TITLE.size, true) + 2 * TITLE.pad;
  return [rect((SIZE.width - width) / 2, TITLE.y - 32, width, TITLE.height, { w: 2, r: 8 }), middle(SIZE.width / 2, TITLE.y, title, { size: TITLE.size, bold: true })];
}

/** plan (from makePlan) -> SVG text. */
export function fittingsPage(plan) {
  return page(SIZE.width, SIZE.height, titleOf(plan), [titleBox(titleOf(plan)), columns(plan), text(COLUMN.first, SIZE.height - 26, FOOTNOTE, { size: WORDS, fill: INK.gray })]);
}
