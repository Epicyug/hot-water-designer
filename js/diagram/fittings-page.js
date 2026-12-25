// Page 2: every fitting, in order. All of it is drawn from fittings-data.js.
import { COLOR, boldText, centered, group, middle, page, pipe, text } from './svg.js';
import { badge, brass, copper, flexLine, pill, pillWidth, pumpWheel, valveUpright } from './symbols.js';
import { FOOTNOTE, LISTS, RUNS } from './fittings-data.js';

const TITLE = 'Every fitting, in order';
const SIZE = { width: 1700, height: 1100 };
const COLUMN = { first: 40, pitch: 410 };
const ROW = 30;
const LINE = 16;
const LABEL = 37.5;
const PER = { heaters: 'Per heater', tanks: 'Per tank', pumps: 'Per pump' };

const SYMBOLS = {
  port: (x, y) => centered(x, y, 30, 24, { fill: COLOR.tank, w: 1.6, r: 4 }),
  valve: (x, y) => valveUpright(x, y),
  brass: (x, y) => brass(x, y, 18, 16),
  copper: (x, y) => copper(x, y, 18, 16),
  flex: (x, y) => flexLine(x, y - 13, 26),
  box: (x, y) => centered(x, y, 26, 16, { w: 1.2, r: 3 }),
  pump: (x, y) => pumpWheel(x, y, 12, 'down', COLOR.cold),
  pipe: () => '',
};

const words = (x, y, value) => text(x, y + 4.4, value);
const badgeAt = (x, y, number, value) => [badge(x, y, number, 11), words(x + 20, y, value)];

function label(left, y, mark, value) {
  if (mark === null) return words(left + 44, y, value);
  if (typeof mark === 'number') return badgeAt(left + 48, y, mark, value);
  const width = pillWidth(mark);
  return [pill(left + LABEL + width / 2, y, mark), words(left + LABEL + width + 6, y, value)];
}

const leftOf = (column) => COLUMN.first + COLUMN.pitch * column;
const howMany = (per, plan) => (per ? `${PER[per]} (${plan[per]})` : 'Once');

function run({ column, y, title, color, per, rows }, plan) {
  const left = leftOf(column);
  const at = (i) => y + ROW * i;
  const bottom = at(rows.length - 1) + 12;
  return group({ 'data-run': title },
    boldText(left, y - 40, title, { size: 16, fill: color }), text(left, y - 23, howMany(per, plan), { size: 12, fill: COLOR.edge }),
    pipe('run', [[left + LINE, y - 4], [left + LINE, bottom]], color, 5),
    rows.map(([symbol, mark, value], i) => group({ 'data-row': symbol }, SYMBOLS[symbol](left + LINE, at(i)), label(left, at(i), mark, value))));
}

function list({ column, y, step, title, color, per, titleGap = 41, indent, rows }, plan) {
  const left = leftOf(column);
  return group({ 'data-run': title },
    boldText(left, y - titleGap, title, { size: 16, fill: color }), per ? text(left, y - 24, howMany(per, plan), { size: 12, fill: COLOR.edge }) : '',
    rows.map(([number, value], i) => badgeAt(left + indent, y + step * i, number, value)));
}

/** plan (from makePlan) -> SVG text. */
export function fittingsPage(plan) {
  return page(SIZE.width, SIZE.height, TITLE, [
    middle(SIZE.width / 2, 46, TITLE, { size: 24, bold: true }),
    RUNS.map((item) => run(item, plan)), LISTS.map((item) => list(item, plan)),
    text(COLUMN.first, 1050, FOOTNOTE, { fill: COLOR.note }),
  ]);
}
