// The parts list as a CSV file that opens safely in Excel.

const NEW_LINE = '\r\n';
const FORMULA_START = /^\s*[=+\-@]|^[\t\r]/;
// Text made only of numbers joined by - or /, such as "1-1/2" or "3/4", which Excel would turn into a date.
const DATE_LIKE = /^\s*\d+(?:\s*[-/]\s*\d+)+\s*$/;

/** A leading apostrophe makes a spreadsheet keep the cell as plain text. */
const safeText = (text) => (FORMULA_START.test(text) || DATE_LIKE.test(text) ? `'${text}` : text);
const cell = (value) => `"${(typeof value === 'number' ? String(value) : safeText(String(value ?? ''))).replaceAll('"', '""')}"`;
const line = (values) => values.map(cell).join(',');
const money = (dollars) => `"${dollars.toFixed(2)}"`;

const BASE_HEAD = ['No.', 'Part', 'Size', 'Qty', 'Where it goes', 'Buy at', 'Store page'];
const PRICE_HEAD = ['Each', 'Total', 'Price is a guess', 'Other stores'];

const baseLine = (row) => line([row.no, row.part, row.size, row.qty, row.where, row.store, row.link]);
const priceLine = (row) => [baseLine(row), money(row.each), money(row.total), cell(row.guess ? 'guess' : ''), cell(row.other)].join(',');

function totalLine(rows) {
  const cents = rows.reduce((sum, row) => sum + Math.round(row.total * 100), 0);
  return [line(['', 'Rough total', '', '', '', '', '', '']), money(cents / 100), line(['', ''])].join(',');
}

/** With prices, rows must come from withPrices. Without, no price column is written even if the rows have prices. */
export function partsCsv(rows, { prices = false } = {}) {
  if (prices && rows.some((row) => !Number.isFinite(row.each) || !Number.isFinite(row.total))) {
    throw new Error('A CSV with prices needs rows from withPrices');
  }
  const lines = prices
    ? [line([...BASE_HEAD, ...PRICE_HEAD]), ...rows.map(priceLine), totalLine(rows)]
    : [line(BASE_HEAD), ...rows.map(baseLine)];
  return lines.join(NEW_LINE) + NEW_LINE;
}
